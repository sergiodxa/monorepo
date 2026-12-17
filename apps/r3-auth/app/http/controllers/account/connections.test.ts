/**
 * The connected accounts page through the router: connecting GitHub whatever its address,
 * several of them, one that belongs to someone else, an answer that comes back to another
 * session, and disconnecting. GitHub is intercepted with MSW.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { postForm } from "~/app/test/passkeys";
import { ORIGIN, seed, signIn } from "~/app/test/seed";
import { connections } from "~/database/schema";
import routes from "~/routes/web";

const PAGE = routes.account.connections.index.href();

let server = setupServer();
let app: TestApp;
let fixtures: Fixtures;

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
	await signIn(app, fixtures);
});

async function open(path: string): Promise<Response> {
	return await app.fetch(new Request(new URL(path, ORIGIN), { redirect: "manual" }));
}

/** Answers as the GitHub account `login`, whose address is nothing like the subject's. */
function respondAs(login: string): void {
	server.use(
		http.post("https://github.com/login/oauth/access_token", () =>
			HttpResponse.json({ access_token: "gho_test", token_type: "bearer" }),
		),
		http.get("https://api.github.com/user", () =>
			HttpResponse.json({
				id: 1,
				node_id: `node-${login}`,
				login,
				name: login,
				email: `${login}@work.example.com`,
				avatar_url: "https://avatars.example.com/a.png",
			}),
		),
		http.get("https://api.github.com/user/emails", () => HttpResponse.json([])),
	);
}

/** Presses the connect button, returning where GitHub is asked to send the person. */
async function startConnecting(): Promise<URL> {
	let response = await postForm(app, PAGE, { intent: "connect", provider: "github" });
	return new URL(response.headers.get("location")!);
}

/** Comes back from GitHub, following the answer to the page it ends on. */
async function comeBack(state: string | null): Promise<Response> {
	let callback = routes.auth.providerCallback.href({ provider: "github" });
	let response = await open(`${callback}?code=gh-code&state=${state}`);
	let location = response.headers.get("location") ?? "";
	return location.startsWith(routes.account.connectionFinish.href())
		? await open(location)
		: response;
}

/** Connects the GitHub account `login` from start to end. */
async function connect(login: string): Promise<Response> {
	respondAs(login);
	return await comeBack((await startConnecting()).searchParams.get("state"));
}

describe("the list", () => {
	test("offers a service nobody connected yet", async () => {
		let page = await (await open(PAGE)).text();
		expect(page).toContain("Not connected");
		expect(page).toMatch(/<button(?=[^>]*aria-label="Connect: GitHub")/);
		expect(page).not.toContain("Disconnect this account?");
	});

	test("shows each connected account with a way to disconnect it, and one to add more", async () => {
		await connect("jane-work");
		let page = await (await open(PAGE)).text();
		expect(page).toContain("jane-work");
		expect(page).toContain("Disconnect this account?");
		expect(page).toContain("Connect another");
		expect(page).toContain("1 connected");
	});
});

describe("connecting", () => {
	test("lets the person choose the account at GitHub, and allows the form to lead there", async () => {
		expect((await startConnecting()).searchParams.get("prompt")).toBe("select_account");
		let policy = (await open(PAGE)).headers.get("content-security-policy");
		expect(policy).toMatch(/form-action[^;]*https:\/\/github\.com/);
	});

	test("connects an account whose address is different, and says so", async () => {
		let response = await connect("jane-work");

		expect(response.headers.get("location")).toBe(`${PAGE}?result=connected`);
		let [connection] = await app.models.connections.findBySubjectId(fixtures.subjectId);
		expect(connection?.account_name).toBe("jane-work");
		expect(app.mail.messages.at(-1)?.subject).toBe("GitHub is connected to your account");
		let page = await (await open(`${PAGE}?result=connected`)).text();
		expect(page).toContain("jane-work");
		expect(page).toContain("Your GitHub account is connected.");
	});

	test("connects a second account beside the first", async () => {
		await connect("jane-work");
		await connect("jane-home");

		let rows = await app.models.connections.findBySubjectId(fixtures.subjectId);
		expect(rows.map((row) => row.account_name)).toEqual(["jane-work", "jane-home"]);
	});

	test("says an account was already connected", async () => {
		await connect("jane-work");

		let response = await connect("jane-work");

		expect(response.headers.get("location")).toBe(`${PAGE}?result=already`);
		expect(await app.db.count(connections)).toBe(1);
	});

	test("leaves an account that signs in to someone else with them", async () => {
		let other = unwrap(
			await app.models.subjects.create({
				email_address: "other@example.com",
				display_name: "Other",
				username: "other",
				avatar: "",
				email_verified_at: Date.now(),
			}),
		);
		unwrap(
			await app.models.connections.create({
				provider: "github",
				external_id: "node-jane-work",
				subject_id: other.id,
			}),
		);

		let response = await connect("jane-work");

		expect(response.headers.get("location")).toBe(`${PAGE}?result=taken`);
		expect(await app.models.connections.findBySubjectId(fixtures.subjectId)).toHaveLength(0);
	});

	test("connects nothing when the session ended while at GitHub", async () => {
		respondAs("jane-work");
		let state = (await startConnecting()).searchParams.get("state");
		for (let session of await app.models.sessions.query().all()) {
			await app.models.sessions.delete(session.id);
		}

		let response = await comeBack(state);

		expect(response.headers.get("location")).toBe(routes.authorize.href());
		expect(await app.db.count(connections)).toBe(0);
	});

	test("connects nothing from an answer this browser did not ask for", async () => {
		respondAs("attacker");

		let response = await open(`${routes.account.connectionFinish.href()}?code=x&state=forged`);

		expect(response.headers.get("location")).toBe(`${PAGE}?result=failed`);
		expect(await app.db.count(connections)).toBe(0);
	});

	test("uses an answer once", async () => {
		respondAs("jane-work");
		let state = (await startConnecting()).searchParams.get("state");
		await comeBack(state);

		let again = await open(`${routes.account.connectionFinish.href()}?code=gh-code&state=${state}`);

		expect(again.headers.get("location")).toBe(`${PAGE}?result=failed`);
	});
});

describe("disconnecting", () => {
	test("removes the account and says so by email", async () => {
		await connect("jane-work");
		let [connection] = await app.models.connections.findBySubjectId(fixtures.subjectId);

		await postForm(app, PAGE, { intent: "disconnect", connectionId: connection!.id });

		expect(await app.db.count(connections)).toBe(0);
		expect(app.mail.messages.at(-1)?.subject).toBe("GitHub is no longer connected to your account");
	});

	test("leaves someone else's account connected", async () => {
		let other = unwrap(
			await app.models.subjects.create({
				email_address: "other@example.com",
				display_name: "Other",
				username: "other",
				avatar: "",
				email_verified_at: Date.now(),
			}),
		);
		let theirs = unwrap(
			await app.models.connections.create({
				provider: "github",
				external_id: "node-other",
				subject_id: other.id,
			}),
		);

		await postForm(app, PAGE, { intent: "disconnect", connectionId: theirs.id });

		expect(await app.db.count(connections)).toBe(1);
	});
});

test("is closed to a browser with no session", async () => {
	app.resetCookies();
	expect((await open(PAGE)).headers.get("location")).toBe(routes.authorize.href());
});
