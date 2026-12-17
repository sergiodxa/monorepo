/**
 * A support visit from start to end through the real router, session and reader's object: the
 * provider's link, the sign-in it opens, the pages it shows, what it is refused, and each way
 * it ends. The provider is answered by MSW with tokens it really signed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Route } from "remix/routes";

import {
	createD1Database,
	createDurableObjectNamespace,
	createKVNamespace,
} from "@sdxc/cloudflare-mocks";
import { generateUUID } from "@sdxc/uuid/v4";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from "vitest";

import { permissionsIn } from "~/app/policies/permissions";
import { ROUTE_REACH, visitReaches } from "~/app/services/support/reach";
import {
	createTestProvider,
	epoch,
	PROVIDER_ISSUER,
	PROVIDER_ORIGIN,
	TEST_CLIENT_ID,
} from "~/app/test/provider";
import { createReaderObjects } from "~/app/test/reader-objects";
import feedsSql from "~/database/catalog-migrations/0001-feeds.sql?raw";
import billingSql from "~/database/catalog-migrations/0002-billing.sql?raw";
import visitsSql from "~/database/catalog-migrations/0003-support-visits.sql?raw";
import routes from "~/routes/web";

/** The bindings every module reads off `cloudflare:workers`, filled in below. */
let bindings = vi.hoisted((): Record<string, unknown> => ({}));

vi.mock("cloudflare:workers", async (importOriginal) => ({
	...(await importOriginal<typeof import("cloudflare:workers")>()),
	env: new Proxy(bindings, {
		get: (target, property: string) => (property in target ? target[property] : `test-${property}`),
	}),
	waitUntil: (promise: Promise<unknown>) => promise,
}));

let kv = createKVNamespace();
let catalog = createD1Database();
for (let schema of [feedsSql, billingSql, visitsSql]) await catalog.exec(schema);

let readers = createReaderObjects();

Object.assign(bindings, {
	CLIENT_ID: TEST_CLIENT_ID,
	KV: kv,
	PLATFORM_DB: catalog,
	USER: readers.namespace,
	FEED: createDurableObjectNamespace(() => ({ health: async () => null })),
	MCP_RATE_LIMITER: undefined,
});

let { createWebRouter } = await import("~/app/initializers/router");
let router = createWebRouter({ kv, cookieSecret: "test", secure: false });

/** The person being visited, somebody else, and the member of the support staff. */
const PERSON = "person-1";
const STRANGER = "person-2";
const ACTOR = { sub: "staff-1", name: "Grace" };

/** What the person allowed in most of these tests: looking at everything, changing nothing. */
const LOOKING = "posts:read feeds:read filters:read";

/** The end of a visit as the provider announces it to an app. */
const LOGOUT_EVENT = { "http://schemas.openid.net/event/backchannel-logout": {} };

const ORIGIN = "https://reader.sergiodxa.com";

let provider = await createTestProvider();
let nonce = "";
let visitClaims: Record<string, unknown> = {};

let server = setupServer(
	...provider.handlers,
	http.post(`${PROVIDER_ORIGIN}/oauth/token`, async () =>
		HttpResponse.json({
			access_token: await provider.sign({
				iss: PROVIDER_ISSUER,
				aud: TEST_CLIENT_ID,
				sub: PERSON,
				exp: epoch(3600),
			}),
			id_token: await provider.sign({
				iss: PROVIDER_ISSUER,
				aud: TEST_CLIENT_ID,
				sub: PERSON,
				name: "Ada",
				email: "ada@example.com",
				exp: epoch(3600),
				nonce,
				...visitClaims,
			}),
			token_type: "Bearer",
			expires_in: 3600,
		}),
	),
);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
	visitClaims = { act: ACTOR, sid: `visit-${generateUUID()}`, support_scope: LOOKING };
	for (let level of ["log", "info", "warn"] as const) {
		vi.spyOn(console, level).mockImplementation(() => undefined);
	}
});
afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
	server.resetHandlers();
});
afterAll(() => server.close());

/** Gives a reader one feed holding one post, as a first follow leaves them. */
async function seed(subject: string, title: string): Promise<void> {
	let { state, user } = readers.of(subject);
	await state.blockConcurrencyWhile(async () => undefined);
	await user.ensureUser(subject, `${subject}@example.com`);
	state.storage.sql.exec("UPDATE settings SET tier = 'paid', tier_source = 'billing'");
	state.storage.sql.exec(
		`INSERT INTO feeds (id, feed_id, feed_url, title, cursor, created_at, updated_at)
		 VALUES ('feed-1', 'canonical-1', 'https://news.example.com/feed.xml', ?, 0, 0, 0)`,
		title,
	);
	state.storage.sql.exec(
		`INSERT INTO feed_items
			(id, feed_id, guid, title, url, summary, author, published_at, read_at, saved_at,
			 created_at, updated_at)
		 VALUES ('post-1', 'feed-1', 'post-1', ?, 'https://news.example.com/1', 'About it', NULL, 1800000000000, NULL, NULL,
			 0, 0)`,
		`${title} post`,
	);
}

await seed(PERSON, "Morning News");
await seed(STRANGER, "Somebody else's feed");

/** One browser: it keeps the cookies every answer sets. */
class Browser {
	#cookies = new Map<string, string>();

	async fetch(path: string, init: RequestInit = {}): Promise<Response> {
		let url = new URL(path, ORIGIN);
		let headers: Record<string, string> = {
			...(init.headers as Record<string, string> | undefined),
			Origin: url.origin,
			"Accept-Language": "en",
			Cookie: [...this.#cookies].map(([name, value]) => `${name}=${value}`).join("; "),
		};
		if (init.body) headers["Content-Type"] = "application/x-www-form-urlencoded";
		let response = await router.fetch(new Request(url, { ...init, headers, redirect: "manual" }));
		for (let cookie of response.headers.getSetCookie()) {
			let [pair = ""] = cookie.split(";");
			let at = pair.indexOf("=");
			this.#cookies.set(pair.slice(0, at), pair.slice(at + 1));
		}
		return response;
	}

	/** Sends a route's own request, with an empty form where the method carries one. */
	async send(route: Route, params: Record<string, string> = {}): Promise<Response> {
		return await this.fetch(route.href(params), {
			method: route.method,
			body: route.method === "GET" ? undefined : "empty=",
		});
	}
}

/** The link the provider sends a visitor to. */
function startLink(query: Record<string, string> = {}): string {
	let params = new URLSearchParams({
		iss: PROVIDER_ORIGIN,
		login_hint: "support:request-1",
		...query,
	});
	return `${routes.supportVisit.href()}?${params}`;
}

/** Follows a visit's link through the provider's answer, ending on what the app says next. */
async function visit(browser: Browser): Promise<Response> {
	let started = await browser.fetch(startLink());
	let authorize = new URL(started.headers.get("Location") ?? "");
	nonce = authorize.searchParams.get("nonce") ?? "";
	let state = authorize.searchParams.get("state") ?? "";
	let callback = new URLSearchParams({ code: "code-1", state, iss: PROVIDER_ISSUER });
	return browser.fetch(`${routes.auth.index.href()}?${callback}`);
}

/** Posts a logout notice as the provider's server does, with no cookie. */
async function notify(claims: Record<string, unknown>, signer = provider): Promise<Response> {
	let token = await signer.sign({
		iss: PROVIDER_ISSUER,
		aud: TEST_CLIENT_ID,
		exp: epoch(120),
		jti: generateUUID(),
		events: LOGOUT_EVENT,
		...claims,
	});
	return router.fetch(
		new Request(`${ORIGIN}${routes.webhooks.auth.logout.href()}`, {
			method: "POST",
			headers: { "Content-Type": "application/x-www-form-urlencoded" },
			body: new URLSearchParams({ logout_token: token }).toString(),
		}),
	);
}

/** Every param a route reads, naming the seeded records where there is one. */
const PARAMS = {
	feed: "feed-1",
	item: "post-1",
	folder: "folder-1",
	tag: "tag-1",
	feedId: "feed-1",
	folderId: "folder-1",
	itemId: "post-1",
	tagId: "tag-1",
	ruleId: "rule-1",
	searchId: "search-1",
	tokenId: "token-1",
	deviceId: "device-1",
	plan: "plus",
	slug: "agents",
	token: "token-1",
	signature: "signature",
	source: "source",
};

const READING = routes.reading.index.href();
const BANNER = "Grace from support is using Reader as ada@example.com.";

describe("starting a visit", () => {
	test("opens the app's sign-in with the visit named", async () => {
		let started = await new Browser().fetch(startLink());
		let authorize = new URL(started.headers.get("Location") ?? "");

		expect(authorize.origin).toBe(PROVIDER_ORIGIN);
		expect(authorize.searchParams.get("login_hint")).toBe("support:request-1");
		expect(authorize.searchParams.get("client_id")).toBe(TEST_CLIENT_ID);
	});

	test.each([
		["another provider's address", { iss: "https://evil.example" }],
		["a hint that names no visit", { login_hint: "ada@example.com" }],
	])("goes home for %s", async (_, query) => {
		let response = await new Browser().fetch(startLink(query));
		expect(response.headers.get("Location")).toBe(routes.home.href());
	});

	test("signs the visitor in as the person and says so on every page", async () => {
		let browser = new Browser();
		let landed = await visit(browser);
		expect(landed.headers.get("Location")).toBe(READING);
		expect(landed.headers.getSetCookie().join()).not.toContain("presentation");

		for (let path of [READING, routes.saved.href(), routes.rules.index.href(), "/docs/agents"]) {
			let page = await browser.fetch(path);
			expect(page.status, path).toBe(200);
			expect(await page.text(), path).toContain(BANNER);
		}
	});

	test("shows the visited person's posts and nobody else's", async () => {
		let browser = new Browser();
		await visit(browser);

		let body = await (await browser.fetch(READING)).text();

		expect(body).toContain("Morning News post");
		expect(body).not.toContain("Somebody else");
	});

	test.each([
		["who is acting", { act: { sub: "staff-1" } }],
		["the visit's own id", { sid: undefined }],
		["what was allowed", { support_scope: undefined }],
		["anything this app offers", { support_scope: "monitors:read" }],
		["a page to open", { support_scope: "feeds:read" }],
	])("signs nobody in when the token leaves out %s", async (_, claims) => {
		visitClaims = { ...visitClaims, ...claims };
		let browser = new Browser();

		expect((await visit(browser)).status).toBe(400);
		expect((await browser.fetch(READING)).status).toBe(303);
	});

	test("opens no storage for somebody who never signed in to Reader", async () => {
		visitClaims = { ...visitClaims, sub: "never-here" };
		let browser = new Browser();

		expect((await visit(browser)).status).toBe(400);

		expect(readers.contents("never-here")).toEqual({});
	});
});

describe("what a visit is refused", () => {
	test("closes every route the person did not allow, whatever the method", async () => {
		let browser = new Browser();
		await visit(browser);
		let before = readers.contents(PERSON);

		let held = permissionsIn(LOOKING.split(" "));
		let closed = [...ROUTE_REACH.keys()].filter(
			(route) => !visitReaches(held, route.method, route.href(PARAMS)),
		);
		expect(closed.length).toBeGreaterThan(40);

		for (let route of closed) {
			let response = await browser.send(route, PARAMS);
			let name = `${route.method} ${route.pattern.toString()}`;
			expect(response.status, name).toBe(403);
			expect(await response.text(), name).toContain("Not part of this visit");
		}

		expect(readers.contents(PERSON)).toEqual(before);
	});

	/** A form says its real verb in a field, so the verb it claims is the one measured. */
	test("measures a form by the method it asks for", async () => {
		visitClaims = { ...visitClaims, support_scope: `${LOOKING} feeds:write` };
		let browser = new Browser();
		await visit(browser);

		let response = await browser.fetch(routes.feeds.unfollow.href({ feedId: "feed-1" }), {
			method: "POST",
			body: "_method=DELETE",
		});

		expect(response.status).toBe(403);
	});

	test("answers a section it does not open with nothing", async () => {
		visitClaims = { ...visitClaims, support_scope: "posts:read" };
		let browser = new Browser();
		await visit(browser);

		let response = await browser.fetch(routes.sidebar.feeds.href(), {
			headers: { "x-remix-frame": "true" },
		});

		expect(response.status).toBe(200);
		expect(await response.text()).toBe("");
	});

	test("draws no control the visit cannot use", async () => {
		let browser = new Browser();
		await visit(browser);

		let reading = await (await browser.fetch(READING)).text();
		expect(reading).not.toContain(`href="${routes.settings.href()}"`);
		expect(reading).not.toContain("/portal?");
		expect(reading).not.toContain(`action="${routes.readAll.href()}"`);
		expect(reading).not.toContain(`action="${routes.feeds.refreshAll.href()}"`);
		expect(reading).not.toContain(routes.items.read.href({ itemId: "post-1" }));
		expect(reading).not.toContain(routes.items.open.href({ itemId: "post-1" }));

		let feed = await (await browser.fetch(routes.feed.href({ feed: "feed-1" }))).text();
		expect(feed).not.toContain('action="/feeds/feed-1');

		let filters = await (await browser.fetch(routes.rules.index.href())).text();
		expect(filters).not.toContain("formaction");
		expect(filters).not.toContain(`href="${routes.settings.href()}#`);
	});
});

describe("looking around as a visitor", () => {
	/** Every page the visit opens is loaded with its frames, and the account is left as it was. */
	test("leaves the person's account exactly as they left it", async () => {
		let browser = new Browser();
		await visit(browser);

		let contents = readers.contents(PERSON);
		let alarm = await readers.of(PERSON).state.storage.getAlarm();
		let kept = (await catalog.prepare("SELECT * FROM feeds").all()).results;

		for (let path of [
			READING,
			`${READING}?show=all&q=post`,
			`${READING}?frame=older`,
			routes.saved.href(),
			routes.feed.href({ feed: "feed-1" }),
			routes.post.href({ feed: "feed-1", item: "post-1" }),
			routes.rules.index.href(),
			`${routes.rules.index.href()}?field=title&value=post&action=drop`,
			routes.sidebar.feeds.href(),
			routes.home.href(),
			routes.logout.index.href(),
		]) {
			let response = await browser.fetch(path);
			expect(response.status, path).toBeLessThan(400);
			await response.text();
		}

		expect(readers.contents(PERSON)).toEqual(contents);
		expect(await readers.of(PERSON).state.storage.getAlarm()).toBe(alarm);
		expect((await catalog.prepare("SELECT * FROM feeds").all()).results).toEqual(kept);
	});

	test("changes what the person allowed changing", async () => {
		visitClaims = { ...visitClaims, support_scope: "posts:write" };
		let browser = new Browser();
		await visit(browser);

		let response = await browser.fetch(routes.items.save.href({ itemId: "post-1" }), {
			method: "POST",
			body: "saved=true",
		});

		expect(response.status).toBeLessThan(400);
		let [post] = readers.contents(PERSON)["feed_items"] as Array<{ saved_at: number | null }>;
		expect(post?.saved_at).not.toBeNull();
	});
});

describe("ending a visit", () => {
	test("signs the visitor out when the provider says it ended", async () => {
		let browser = new Browser();
		await visit(browser);

		expect((await notify({ sid: visitClaims["sid"] })).status).toBe(200);

		expect((await browser.fetch(READING)).status).toBe(303);
	});

	test("signs the visitor out when its time is up, with no notice", async () => {
		let browser = new Browser();
		await visit(browser);

		vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 61 * 60 * 1000 });

		expect((await browser.fetch(READING)).status).toBe(303);
	});

	test("signs the visitor out when they end it", async () => {
		let browser = new Browser();
		await visit(browser);

		let ended = await browser.fetch(routes.logout.action.href(), { method: "POST" });

		expect(ended.headers.get("Location")).toContain(`${PROVIDER_ORIGIN}/oidc/logout`);
		let row = await catalog
			.prepare("SELECT * FROM support_visits WHERE id = ?")
			.bind(visitClaims["sid"])
			.first();
		expect(row).toBeNull();
		expect((await browser.fetch(READING)).status).toBe(303);
	});

	/** The row names the person too, so a row pointing anywhere else lets nobody in. */
	test("signs the visitor out when the visit on record is about somebody else", async () => {
		let browser = new Browser();
		await visit(browser);

		await catalog
			.prepare("UPDATE support_visits SET subject_id = ? WHERE id = ?")
			.bind(STRANGER, visitClaims["sid"])
			.run();

		expect((await browser.fetch(READING)).status).toBe(303);
	});

	test.each([
		["for another app", { aud: "client-2" }],
		["from another issuer", { iss: "https://evil.example" }],
		["from the provider under its other name", { iss: PROVIDER_ORIGIN }],
		["that expired", { exp: epoch(-600) }],
		["that is an ID token", { events: undefined, nonce: "n" }],
		["carrying a nonce", { nonce: "n" }],
	])("ignores a notice %s", async (_, claims) => {
		let browser = new Browser();
		await visit(browser);

		expect((await notify({ sid: visitClaims["sid"], ...claims })).status).toBe(400);

		expect((await browser.fetch(READING)).status).toBe(200);
	});

	test("ignores a notice another key signed, and a body with none", async () => {
		let browser = new Browser();
		await visit(browser);

		let forged = await createTestProvider();
		expect((await notify({ sid: visitClaims["sid"] }, forged)).status).toBe(400);
		let empty = await router.fetch(
			new Request(`${ORIGIN}${routes.webhooks.auth.logout.href()}`, {
				method: "POST",
				headers: { "Content-Type": "application/x-www-form-urlencoded" },
				body: "",
			}),
		);
		expect(empty.status).toBe(400);

		expect((await browser.fetch(READING)).status).toBe(200);
	});

	test("accepts a notice about a session it holds nothing for", async () => {
		expect((await notify({ sid: "someone-else", sub: PERSON })).status).toBe(200);
	});
});
