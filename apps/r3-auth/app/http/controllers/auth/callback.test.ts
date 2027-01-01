/**
 * Router-level tests of this server's own OAuth callback: the whole self-login round
 * trip from a bare `/authorize` to a browser session, and the four refusals that limit
 * it to a session this server itself began.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { authorizeUrl, ORIGIN, seed, submitSignIn } from "~/app/test/seed";
import { AUTH_SERVER_CLIENT_ID } from "~/config/oidc";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

let app: TestApp;
let fixtures: Fixtures;

/** Requests a URL and returns the redirect response itself. */
async function visit(url: string): Promise<Response> {
	return await app.fetch(new Request(url, { redirect: "manual" }));
}

/**
 * Runs the self-login flow up to the callback and returns the callback URL the sign-in
 * redirected to, which carries the code and the state to check.
 */
async function signInAsSelf(): Promise<string> {
	let selfRedirect = await visit(`${ORIGIN}${routes.authorize.href()}`);
	await visit(selfRedirect.headers.get("location")!);

	let login = await submitSignIn(app);
	let location = login.headers.get("location");
	if (!location) throw new Error(`Sign-in did not redirect, got ${login.status}`);

	return location;
}

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
});

describe("GET /auth/callback", () => {
	/**
	 * The second `/authorize` proves the tokens reached the session: a recognized
	 * visitor lands straight on the account area.
	 */
	test("exchanges the code and leaves the browser signed in to this server", async () => {
		let callback = await signInAsSelf();

		expect(new URL(callback).pathname).toBe(routes.auth.callback.href());

		let response = await visit(callback);

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.account.profile.href());

		let afterwards = await visit(`${ORIGIN}${routes.authorize.href()}`);
		expect(afterwards.headers.get("location")).toBe(routes.account.profile.href());
	});

	/** The session is read back as it was before `/authorize` opened its page, as a late copy is. */
	test("finishes a sign-in started over from the request parked first", async () => {
		await visit(`${ORIGIN}${routes.authorize.href()}`);

		let restart = await visit(`${ORIGIN}${routes.passwordSignIn.index.href()}`);
		await visit(new URL(restart.headers.get("location")!, ORIGIN).toString());
		let login = await submitSignIn(app);
		let response = await visit(login.headers.get("location")!);

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.account.profile.href());
	});

	test("sends a reload of a finished callback to the account", async () => {
		let callback = await signInAsSelf();
		await visit(callback);

		let reloaded = await visit(callback);

		expect(reloaded.status).toBe(303);
		expect(reloaded.headers.get("location")).toBe(routes.account.profile.href());
	});

	test("shows a page to try again from when the code cannot be redeemed", async () => {
		let callback = new URL(await signInAsSelf());
		callback.searchParams.set("code", "spent-code");

		let response = await visit(callback.toString());
		let page = await response.text();

		expect(response.status).toBe(400);
		expect(response.headers.get("content-type")).toContain("text/html");
		expect(page).toContain(en.authorize.problem.failed.title);
		expect(page).toContain(`href="${routes.authorize.href()}"`);
	});

	test("redeems the code with this client's newest secret, whichever it registered with", async () => {
		let callback = await signInAsSelf();
		unwrap(await app.models.clientSecrets.issue(AUTH_SERVER_CLIENT_ID, "Second"));
		let first = (await app.models.clientSecrets.listByClient(AUTH_SERVER_CLIENT_ID)).at(-1)!;
		await app.models.clientSecrets.revoke(AUTH_SERVER_CLIENT_ID, first.id);

		expect((await visit(callback)).headers.get("location")).toBe(routes.account.profile.href());
	});

	test("refuses a callback with no code or state", async () => {
		await signInAsSelf();

		let response = await visit(`${ORIGIN}${routes.auth.callback.href()}`);

		expect(response.status).toBe(400);
	});

	test("refuses a state that does not match the parked request", async () => {
		let callback = new URL(await signInAsSelf());
		callback.searchParams.set("state", "not-the-parked-state");

		let response = await visit(callback.toString());

		expect(response.status).toBe(400);
	});

	/**
	 * Parking a relying party's request first is what puts the callback in front of a
	 * session whose authorization request belongs to somebody else.
	 */
	test("refuses a code issued for a relying party rather than for this server", async () => {
		await visit(authorizeUrl(fixtures));

		let url = new URL(routes.auth.callback.href(), ORIGIN);
		url.searchParams.set("code", "some-code");
		url.searchParams.set("state", "state-123");

		let response = await visit(url.toString());

		expect(response.status).toBe(400);
	});

	test("refuses a callback with no authorization request parked at all", async () => {
		let url = new URL(routes.auth.callback.href(), ORIGIN);
		url.searchParams.set("code", "some-code");
		url.searchParams.set("state", "some-state");

		let response = await visit(url.toString());

		expect(response.status).toBe(400);
		expect(await response.text()).toContain(en.authorize.problem.expired.title);
	});
});
