/**
 * Router-level tests of AI tools connecting to an app: the document a tool is known by, the page
 * that asks, the tokens it gets and renews, and everything that ends the connection.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Issuer } from "@sdxc/auth/issuer";
import { ResourceServer } from "@sdxc/auth/resource-server";
import { Base64Url, sha256 } from "@sdxc/crypto";
import { unwrap } from "@sdxc/result";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { postForm } from "~/app/test/passkeys";
import { ORIGIN, PASSWORD, seed, signIn, submitSignIn } from "~/app/test/seed";
import { requireTwoStep } from "~/app/test/two-step";
import { AGENT_CONNECTION_TTL, AGENT_REQUEST_TTL } from "~/config/agents";
import routes from "~/routes/web";

const AGENT_ID = "https://tool.sergiodxa.com/client.json";
const AGENT_REDIRECT = "https://tool.sergiodxa.com/callback";
const RESOURCE = "https://uptime.sergiodxa.com/mcp";
const VERIFIER = "a-verifier-long-enough-for-the-forty-three-characters-it-needs";
const ACTION = routes.agentAnswer.href();

/** Reads of the tool's document, which tell whether a kept copy answered. */
let documentReads = 0;

/** What the tool publishes, replaced by a test that needs it different. */
let published: Record<string, unknown>;
let publishedHeaders: Record<string, string>;

const SERVER = setupServer(
	http.get("https://cloudflare-dns.com/dns-query", ({ request }) => {
		let { searchParams } = new URL(request.url);
		let address = { name: searchParams.get("name"), type: 1, TTL: 60, data: "93.184.216.34" };
		let Answer = searchParams.get("type") === "AAAA" ? [] : [address];
		return HttpResponse.json({ Status: 0, Answer });
	}),
	http.get(AGENT_ID, () => {
		documentReads += 1;
		return HttpResponse.json(published, { headers: publishedHeaders });
	}),
);

let app: TestApp;
let fixtures: Fixtures;

beforeAll(() => SERVER.listen({ onUnhandledRequest: "error" }));
afterAll(() => SERVER.close());

beforeEach(async () => {
	documentReads = 0;
	publishedHeaders = {};
	published = {
		client_id: AGENT_ID,
		client_name: "Claude",
		redirect_uris: [AGENT_REDIRECT, "http://localhost/callback"],
		grant_types: ["authorization_code", "refresh_token"],
		token_endpoint_auth_method: "none",
	};
	app = await createTestApp();
	fixtures = await seed(app);
	await app.models.clients.edit(fixtures.clientId, { name: "Uptime", resource_uri: RESOURCE });
});

afterEach(() => {
	vi.useRealTimers();
	SERVER.resetHandlers();
});

async function askUrl(extra: Record<string, string | null> = {}): Promise<string> {
	let url = new URL(routes.authorize.href(), ORIGIN);
	let params: Record<string, string | null> = {
		response_type: "code",
		client_id: AGENT_ID,
		redirect_uri: AGENT_REDIRECT,
		state: "state-123",
		resource: RESOURCE,
		code_challenge: Base64Url.encode(unwrap(await sha256(VERIFIER))),
		code_challenge_method: "S256",
		...extra,
	};
	for (let [key, value] of Object.entries(params)) {
		if (value !== null) url.searchParams.set(key, value);
	}
	return url.toString();
}

async function open(url: string): Promise<Response> {
	return await app.fetch(new Request(new URL(url, ORIGIN), { redirect: "manual" }));
}

async function ask(extra: Record<string, string | null> = {}): Promise<string> {
	return await (await open(await askUrl(extra))).text();
}

function requestIn(html: string): string {
	return html.match(/name="request" value="([^"]+)"/)![1]!;
}

async function answer(html: string, fields: Record<string, string>): Promise<URL> {
	let response = await postForm(app, ACTION, { request: requestIn(html), ...fields });
	return new URL(response.headers.get("location")!);
}

async function token(body: Record<string, string>): Promise<Response> {
	return await app.fetch(
		new Request(`${ORIGIN}${routes.oauth.token.href()}`, {
			method: "POST",
			headers: { "content-type": "application/x-www-form-urlencoded" },
			body: new URLSearchParams({ client_id: AGENT_ID, ...body }),
		}),
	);
}

async function redeem(code: string, extra: Record<string, string> = {}): Promise<Response> {
	return await token({
		grant_type: "authorization_code",
		code,
		redirect_uri: AGENT_REDIRECT,
		code_verifier: VERIFIER,
		resource: RESOURCE,
		...extra,
	});
}

interface Tokens {
	access_token: string;
	refresh_token?: string;
	expires_in: number;
	scope: string;
	error?: string;
}

/** Allows a tool and redeems its code. */
async function connect(
	extra: Record<string, string | null> = {},
	fields: Record<string, string> = {},
): Promise<Tokens> {
	let location = await answer(await ask(extra), { intent: "allow", ...fields });
	let response = await redeem(location.searchParams.get("code")!);
	expect(response.status).toBe(200);
	return (await response.json()) as Tokens;
}

async function renew(refreshToken: string, extra: Record<string, string> = {}): Promise<Response> {
	return await token({ grant_type: "refresh_token", refresh_token: refreshToken, ...extra });
}

function claimsOf(accessToken: string): Record<string, unknown> {
	let payload = new TextDecoder().decode(unwrap(Base64Url.decode(accessToken.split(".")[1]!)));
	return JSON.parse(payload) as Record<string, unknown>;
}

async function connections() {
	return await app.models.agentConnections.findBySubjectId(fixtures.subjectId);
}

describe("a tool asks to use an app", () => {
	beforeEach(async () => void (await signIn(app, fixtures)));

	test("names the tool, where it is from, the app and the account", async () => {
		let response = await open(await askUrl());
		let html = await response.text();

		expect(response.status).toBe(200);
		expect(response.headers.get("cache-control")).toContain("no-store");
		expect(html).toContain("Let Claude use Uptime?");
		expect(html).toContain("Claude is an AI tool from tool.sergiodxa.com.");
		expect(html).toContain("jane@example.com");
		expect(html).toContain("You will go to tool.sergiodxa.com.");
		expect(html).toContain("See everything you can see in Uptime");
		expect(html).not.toContain('name="scope"');
		expect(html).not.toContain("on this computer");
	});

	test("gives a token only the chosen app accepts", async () => {
		let html = await ask();
		let location = await answer(html, { intent: "allow" });

		expect(location.origin + location.pathname).toBe(AGENT_REDIRECT);
		expect(location.searchParams.get("state")).toBe("state-123");
		expect(location.searchParams.get("iss")).toBe("https://auth.sergiodxa.com");

		let response = await redeem(location.searchParams.get("code")!);
		let tokens = (await response.json()) as Tokens;

		expect(response.headers.get("cache-control")).toContain("no-store");
		expect(tokens).toMatchObject({ scope: "view", expires_in: 900 });
		expect(tokens.refresh_token).toBeTruthy();
		expect(claimsOf(tokens.access_token)).toMatchObject({
			iss: "https://auth.sergiodxa.com",
			aud: RESOURCE,
			sub: fixtures.subjectId,
			client_id: AGENT_ID,
			scope: "view",
		});
		expect(await connections()).toMatchObject([{ agent_name: "Claude", scope: "view" }]);
		expect(await app.models.grants.hasConsented(fixtures.subjectId, fixtures.clientId)).toBe(true);
	});

	test("gives a token the app verifies with the metadata and keys published here", async () => {
		SERVER.use(
			http.get("https://auth.sergiodxa.com/.well-known/:document", async ({ request }) => {
				let { pathname } = new URL(request.url);
				let served = await app.fetch(new Request(ORIGIN + pathname));
				return HttpResponse.json((await served.json()) as Record<string, unknown>);
			}),
		);
		let { access_token: accessToken } = await connect();
		let issuer = new Issuer("https://auth.sergiodxa.com", { discovery: "oauth" });

		let verified = await new ResourceServer(issuer, { resource: RESOURCE }).verifyAccessToken(
			accessToken,
		);
		expect(verified.subject).toBe(fixtures.subjectId);

		let other = new ResourceServer(issuer, { resource: "https://blog.sergiodxa.com/mcp" });
		await expect(other.verifyAccessToken(accessToken)).rejects.toThrow();
	});

	test("mails the person what they connected", async () => {
		await connect();

		expect(app.mail.messages.at(-1)).toMatchObject({
			subject: "Claude can now use Uptime as you",
		});
	});

	test("is refused by this server's own endpoints", async () => {
		let { access_token: accessToken } = await connect();

		let response = await app.fetch(
			new Request(`${ORIGIN}${routes.userinfo.href()}`, {
				headers: { authorization: `Bearer ${accessToken}` },
			}),
		);

		expect(response.status).toBe(401);
	});

	test("makes changes only when asked for and ticked", async () => {
		let asked = { scope: "view change" };
		expect(await ask(asked)).toContain('name="scope"');
		expect((await connect(asked)).scope).toBe("view");
		expect((await connect(asked, { scope: "change" })).scope).toBe("view change");
		expect((await connect({}, { scope: "change" })).scope).toBe("view");
	});

	test("tells the tool the person said no", async () => {
		let location = await answer(await ask(), { intent: "deny" });

		expect(location.searchParams.get("error")).toBe("access_denied");
		expect(location.searchParams.get("state")).toBe("state-123");
		expect(location.searchParams.get("code")).toBeNull();
	});

	test("asks again the next time", async () => {
		await connect();

		expect(await ask()).toContain("Let Claude use Uptime?");
	});

	test("answers a page once, for the request it showed and while it is recent", async () => {
		let first = await ask();
		let second = await ask();
		let stale = await postForm(app, ACTION, { request: requestIn(first), intent: "allow" });
		expect(stale.headers.get("location")).toBeNull();

		let gone = await postForm(app, ACTION, { request: requestIn(second), intent: "allow" });
		expect(gone.headers.get("location")).toBeNull();

		let late = await ask();
		vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + AGENT_REQUEST_TTL + 1000 });
		let expired = await postForm(app, ACTION, { request: requestIn(late), intent: "allow" });
		expect(expired.headers.get("location")).toBeNull();
	});

	test("warns when the answer goes to a program on this computer, at any port", async () => {
		let html = await ask({ redirect_uri: "http://localhost:53121/callback" });

		expect(html).toContain("The answer goes to a program on this computer.");
		expect(html).not.toContain("You will go to");
	});

	test("shows a name on one line, cut to length, or the host when it gives none", async () => {
		published.client_name = `Uptime‮\n  ${"x".repeat(100)}`;
		let html = await ask();
		expect(html).toContain(`Let Uptime ${"x".repeat(53)} use Uptime?`);

		published.client_name = "​";
		app = await createTestApp();
		fixtures = await seed(app);
		await app.models.clients.edit(fixtures.clientId, { resource_uri: RESOURCE });
		await signIn(app, fixtures);
		expect(await ask()).toContain("Let tool.sergiodxa.com use");
	});
});

describe("an app that lists its own permissions", () => {
	beforeEach(async () => {
		await signIn(app, fixtures);
		await list("monitors:read", "See your monitors", "false");
		await list("monitors:write", "Add and delete monitors", "true");
		await list("billing:read", "See your plan", "false");
	});

	async function list(name: string, label: string, changes: "true" | "false") {
		return unwrap(
			await app.models.clientScopes.create({
				client_id: fixtures.clientId,
				name,
				label,
				description: null,
				makes_changes: changes,
			}),
		);
	}

	test("asks only about the ones the tool named, in the app's words", async () => {
		let html = await ask({ scope: "monitors:read monitors:write view unknown" });

		expect(html).toContain("See your monitors");
		expect(html).toContain("Add and delete monitors");
		expect(html).toContain('value="monitors:write"');
		expect(html).not.toContain("See your plan");
		expect(html).not.toContain("everything you can see");
	});

	test("gives what changes nothing to a tool that named none of them", async () => {
		expect((await connect()).scope).toBe("monitors:read billing:read");
	});

	test("gives one that makes changes only when ticked, and never one that was not shown", async () => {
		let asked = { scope: "monitors:read monitors:write" };

		expect((await connect(asked)).scope).toBe("monitors:read");
		expect((await connect(asked, { scope: "monitors:write" })).scope).toBe(
			"monitors:read monitors:write",
		);
		expect((await connect(asked, { scope: "billing:read" })).scope).toBe("monitors:read");
	});

	test("tells the tool when nothing was given", async () => {
		let location = await answer(await ask({ scope: "monitors:write" }), { intent: "allow" });

		expect(location.searchParams.get("error")).toBe("access_denied");
		expect(location.searchParams.get("code")).toBeNull();
	});

	test("takes a removed permission away at the next renewal", async () => {
		let tokens = await connect();
		let [first] = await app.models.clientScopes.listByClient(fixtures.clientId);
		await app.models.clientScopes.remove(fixtures.clientId, first!.id);

		let renewed = (await (await renew(tokens.refresh_token!)).json()) as Tokens;
		expect(renewed.scope).toBe("billing:read");
		expect(claimsOf(renewed.access_token)).toMatchObject({ scope: "billing:read" });
	});

	test("shows them in the email and in the account", async () => {
		await connect();

		expect(app.mail.messages.at(-1)!.html).toContain("See your monitors");
		let html = await (await open(routes.account.grants.index.href())).text();
		expect(html).toContain("See your monitors");
		expect(html).not.toContain("Add and delete monitors");
	});
});

describe("a request this server does not accept", () => {
	beforeEach(async () => void (await signIn(app, fixtures)));

	test.each([
		["a return address the document does not list", { redirect_uri: "https://evil.com/callback" }],
		["a path the document does not list", { redirect_uri: `${AGENT_REDIRECT}/../other` }],
		["a loopback path the document does not list", { redirect_uri: "http://localhost:1/other" }],
		["no return address", { redirect_uri: null }],
		["an address that is not a document's", { client_id: "https://tool.sergiodxa.com" }],
		["this server's own address", { client_id: "https://auth.sergiodxa.com/client.json" }],
		["an address inside a network", { client_id: "https://127.0.0.1/client.json" }],
	])("stays here for %s", async (_, extra) => {
		let response = await open(await askUrl(extra));

		expect(response.headers.get("location")).toBeNull();
		expect(await response.text()).not.toContain("Let Claude use");
	});

	test.each([
		["another tool's document", { client_id: "https://other.sergiodxa.com/client.json" }],
		["a document with keys to check", { token_endpoint_auth_method: "private_key_jwt" }],
	])("stays here for %s", async (_, change) => {
		Object.assign(published, change);
		let response = await open(await askUrl());

		expect(response.headers.get("location")).toBeNull();
	});

	test.each([
		["no resource", { resource: null }, "invalid_target"],
		["an unknown resource", { resource: "https://other.sergiodxa.com/mcp" }, "invalid_target"],
		["no challenge", { code_challenge: null }, "invalid_request"],
		["a plain challenge", { code_challenge_method: "plain" }, "invalid_request"],
		["a silent request", { prompt: "none" }, "interaction_required"],
	])("tells the tool about %s", async (_, extra, error) => {
		let response = await open(await askUrl(extra));
		let location = new URL(response.headers.get("location")!);

		expect(location.origin + location.pathname).toBe(AGENT_REDIRECT);
		expect(location.searchParams.get("error")).toBe(error);
		expect(location.searchParams.get("state")).toBe("state-123");
	});
});

describe("the tool's document", () => {
	beforeEach(async () => void (await signIn(app, fixtures)));

	test("is read once while a copy is kept", async () => {
		await ask();
		await ask();

		expect(documentReads).toBe(1);
	});

	test("is read every time when the tool asks for that", async () => {
		publishedHeaders = { "Cache-Control": "no-store" };
		await ask();
		await ask();

		expect(documentReads).toBe(2);
	});

	test("is refused when its address redirects", async () => {
		SERVER.use(
			http.get(AGENT_ID, () => HttpResponse.redirect("https://tool.sergiodxa.com/other.json", 302)),
		);

		expect((await open(await askUrl())).headers.get("location")).toBeNull();
	});

	test("is refused when it is longer than one needs", async () => {
		published.client_uri = `https://tool.sergiodxa.com/${"x".repeat(6000)}`;

		expect(await ask()).not.toContain("Let Claude use");
	});
});

describe("signing in first", () => {
	test("comes back to the question after a sign-in", async () => {
		let sent = await open(await askUrl({ prompt: "login" }));
		expect(sent.headers.get("location")).toMatch(/^\/authorize\?max_age=0/);

		let location = sent.headers.get("location")!;
		for (let step = 0; step < 3; step++) {
			let next = (await open(location)).headers.get("location");
			if (!next) break;
			location = next;
		}

		let response = await submitSignIn(app);
		for (let step = 0; step < 6 && response.headers.get("location"); step++) {
			response = await open(response.headers.get("location")!);
		}

		expect(await response.text()).toContain("Let Claude use Uptime?");
	});

	test("asks for a second step when the app requires one", async () => {
		await signIn(app, fixtures);
		await requireTwoStep(app, fixtures);

		let location = (await open(await askUrl())).headers.get("location")!;

		expect(new URL(location, ORIGIN).pathname).toBe("/authorize");
		expect(new URL(location, ORIGIN).searchParams.get("acr_values")).toBeTruthy();
	});

	test("asks for a recent sign-in when the app limits its age", async () => {
		await app.models.clients.edit(fixtures.clientId, { sign_in_max_age: 86_400 });
		await signIn(app, fixtures);
		expect(await ask()).toContain("Let Claude use Uptime?");

		vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 2 * 86_400_000 });
		let location = (await open(await askUrl())).headers.get("location");
		expect(location).toContain("max_age=86400");
	});
});

describe("redeeming a code", () => {
	let code: string;

	beforeEach(async () => {
		await signIn(app, fixtures);
		code = (await answer(await ask(), { intent: "allow" })).searchParams.get("code")!;
	});

	test.each([
		["another verifier", { code_verifier: "x".repeat(50) }, "invalid_grant"],
		["another return address", { redirect_uri: "http://localhost/callback" }, "invalid_grant"],
		["another tool", { client_id: "https://other.sergiodxa.com/client.json" }, "invalid_grant"],
		["another app", { resource: "https://other.sergiodxa.com/mcp" }, "invalid_target"],
	])("refuses %s, and the code is spent", async (_, extra, error) => {
		let response = await redeem(code, extra);

		expect(response.status).toBe(400);
		expect(await response.json()).toMatchObject({ error });
		expect((await redeem(code)).status).toBe(400);
		expect(await connections()).toEqual([]);
	});

	test("works once", async () => {
		expect((await redeem(code)).status).toBe(200);
		expect((await redeem(code)).status).toBe(400);
	});

	test("is refused once the app no longer takes tools", async () => {
		await app.models.clients.edit(fixtures.clientId, { resource_uri: null });

		expect((await redeem(code)).status).toBe(400);
	});

	test("is not a code an app can redeem", async () => {
		let response = await redeem(code, {
			client_id: fixtures.clientId,
			client_secret: fixtures.clientSecret,
		});

		expect(response.status).toBe(400);
	});
});

describe("renewing access", () => {
	let refreshToken: string;

	beforeEach(async () => {
		await signIn(app, fixtures);
		refreshToken = (await connect()).refresh_token!;
	});

	test("replaces the refresh token each time", async () => {
		let first = (await (await renew(refreshToken)).json()) as Tokens;
		let second = await renew(first.refresh_token!);

		expect(first.refresh_token).not.toBe(refreshToken);
		expect(claimsOf(first.access_token)).toMatchObject({ aud: RESOURCE, scope: "view" });
		expect(second.status).toBe(200);
	});

	test("ends the connection when a replaced token comes back later", async () => {
		let next = (await (await renew(refreshToken)).json()) as Tokens;
		expect((await renew(refreshToken)).status).toBe(400);
		expect(await connections()).toHaveLength(1);

		vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 120_000 });
		expect((await renew(refreshToken)).status).toBe(400);
		expect(await connections()).toEqual([]);
		expect((await renew(next.refresh_token!)).status).toBe(400);
	});

	test("refuses another tool, and leaves the connection alone", async () => {
		let response = await renew(refreshToken, {
			client_id: "https://other.sergiodxa.com/client.json",
		});

		expect(response.status).toBe(400);
		expect((await renew(refreshToken)).status).toBe(200);
	});

	test("stops after 30 days without use", async () => {
		vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + AGENT_CONNECTION_TTL + 1000 });

		expect((await renew(refreshToken)).status).toBe(400);
	});

	test("ends when the tool gives its token up", async () => {
		let response = await app.fetch(
			new Request(`${ORIGIN}${routes.oauth.revoke.href()}`, {
				method: "POST",
				headers: { "content-type": "application/x-www-form-urlencoded" },
				body: new URLSearchParams({ client_id: AGENT_ID, token: refreshToken }),
			}),
		);

		expect(response.status).toBe(200);
		expect(await connections()).toEqual([]);
	});

	test("is left out for a tool that did not ask for it", async () => {
		published.grant_types = ["authorization_code"];
		for (let { name } of (await app.kv.list({ prefix: "agent-document:" })).keys) {
			await app.kv.delete(name);
		}

		expect(await connect()).not.toHaveProperty("refresh_token");
		expect(await connect({ scope: "view offline_access" })).toHaveProperty("refresh_token");
	});
});

describe("ending a connection from the account", () => {
	let refreshToken: string;

	beforeEach(async () => {
		await signIn(app, fixtures);
		refreshToken = (await connect()).refresh_token!;
	});

	test("lists the tool with what it may do, and disconnects it", async () => {
		let page = routes.account.grants.index.href();
		let html = await (await open(page)).text();
		expect(html).toContain("AI tools");
		expect(html).toContain("tool.sergiodxa.com · Uses Uptime");

		let [connection] = await connections();
		await postForm(app, page, { intent: "disconnect-agent", connectionId: connection!.id });

		expect(await connections()).toEqual([]);
		expect((await renew(refreshToken)).status).toBe(400);
		expect(await (await open(page)).text()).not.toContain("AI tools");
	});

	test("leaves someone else's connection alone", async () => {
		let [connection] = await connections();
		let ended = await app.models.agentConnections.deleteBySubjectAndId("other", connection!.id);

		expect(ended).toBe(0);
	});

	test("goes with the app's access", async () => {
		await postForm(app, routes.account.grants.action.href(), {
			intent: "revoke",
			clientId: fixtures.clientId,
		});

		expect(await connections()).toEqual([]);
	});

	test("goes with a password change", async () => {
		await postForm(app, routes.account.password.action.href(), {
			currentPassword: PASSWORD,
			password: "a-brand-new-password-9",
			confirmPassword: "a-brand-new-password-9",
		});

		expect(await connections()).toEqual([]);
	});
});
