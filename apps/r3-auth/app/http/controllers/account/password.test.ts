/**
 * Router-level tests of the password page: changing a password takes the current one, ends every
 * other session, keeps this browser signed in and mails the notice; a person without a password is
 * offered the emailed link; and the well-known address leads here, through a sign-in if needed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { password } from "@sdxc/crypto";
import { unwrap } from "@sdxc/result";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { postForm } from "~/app/test/passkeys";
import { pwnedPasswords } from "~/app/test/pwned-passwords";
import { EMAIL, ORIGIN, PASSWORD, seed, signIn, submitSignIn } from "~/app/test/seed";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

/** The password these tests change the account to. */
const NEW_PASSWORD = "a-brand-new-password";

/** A password that passes every local rule and that the stand-in breach API reports. */
const BREACHED_PASSWORD = "breached-but-long";

/** The page, and where its form posts. */
const PAGE = routes.account.password.index.href();

let server = setupServer(pwnedPasswords([BREACHED_PASSWORD]));

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

let app: TestApp;
let fixtures: Fixtures;

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
});

/** Opens an address as the current browser, without following a redirect. */
async function open(path: string): Promise<Response> {
	return await app.fetch(new Request(new URL(path, ORIGIN), { redirect: "manual" }));
}

/** Posts the form. */
async function change(currentPassword: string, next: string): Promise<Response> {
	return await postForm(app, PAGE, { email: EMAIL, currentPassword, password: next });
}

/** Whether a password is the one the account has now. */
async function isCurrent(candidate: string): Promise<boolean> {
	let credential = await app.models.credentials.findBySubjectId(fixtures.subjectId);
	if (!credential) return false;
	return unwrap(await password.verify(credential.password_hash, candidate));
}

/** Opens a session for the subject, standing in for another device. */
async function otherSession(): Promise<string> {
	let session = unwrap(
		await app.models.sessions.create({
			subject_id: fixtures.subjectId,
			client_id: fixtures.clientId,
		}),
	);
	return session.id;
}

describe("GET /account/password", () => {
	test("asks a password manager for the current password and for a new one", async () => {
		await signIn(app, fixtures);

		let response = await open(PAGE);
		let html = await response.text();

		expect(response.status).toBe(200);
		expect(response.headers.get("cache-control")).toBe("private, no-store");
		expect(html).toMatch(
			/<input(?=[^>]*name="currentPassword")[^>]*autocomplete="current-password"/i,
		);
		expect(html).toMatch(/<input(?=[^>]*name="password")[^>]*autocomplete="new-password"/i);
		expect(html).toMatch(
			new RegExp(`<input(?=[^>]*value="${EMAIL}")[^>]*autocomplete="username"`, "i"),
		);
	});

	test("offers the emailed link to someone with no password", async () => {
		await signIn(app, fixtures);
		let credential = await app.models.credentials.findBySubjectId(fixtures.subjectId);
		await app.models.credentials.delete(credential?.id ?? "");

		let html = await (await open(PAGE)).text();

		expect(html).toContain(en.changePassword.none.title);
		expect(html).toContain(`action="${routes.password.forgot.action.href()}"`);
		expect(html).not.toContain('name="currentPassword"');

		await postForm(app, routes.password.forgot.action.href(), { email: EMAIL });
		expect(app.mail.last?.subject).toBe(en.emails.resetPassword.subject);
	});

	test("asks for the second step of someone who has it on", async () => {
		await signIn(app, fixtures);
		unwrap(
			await app.models.authenticators.create({
				subject_id: fixtures.subjectId,
				sealed_secret: "sealed",
				last_used_step: 1,
				last_used_at: Date.now(),
			}),
		);

		let response = await open(PAGE);

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toContain("acr_values=");
	});
});

describe("changing the password", () => {
	test("stores it, keeps this browser in, ends every other session and mails a notice", async () => {
		let tokens = await signIn(app, fixtures);
		let here = await app.models.sessions.findByRefreshToken(tokens.refresh_token);
		await otherSession();

		let response = await change(PASSWORD, NEW_PASSWORD);

		expect(response.status).toBe(303);
		expect(await isCurrent(NEW_PASSWORD)).toBe(true);
		let left = await app.models.sessions.findBySubjectId(fixtures.subjectId);
		expect(left.map((session) => session.id)).toEqual([here?.id]);
		expect(app.mail.last?.subject).toBe(en.emails.passwordChanged.subject);

		let confirmation = await open(response.headers.get("location") ?? "");
		let html = await confirmation.text();
		expect(confirmation.status).toBe(200);
		expect(html).toContain(en.changePassword.changed.title);
		expect(html).not.toContain('type="password"');
	});

	test("tells an app that was signed in that its session ended", async () => {
		let address = "https://client.example.com/backchannel-logout";
		let told = 0;
		server.use(
			http.post(address, () => {
				told += 1;
				return new HttpResponse(null, { status: 200 });
			}),
		);
		await signIn(app, fixtures);
		unwrap(await app.models.clients.update(fixtures.clientId, { backchannel_logout_uri: address }));
		await otherSession();

		await change(PASSWORD, NEW_PASSWORD);

		expect(told).toBeGreaterThan(0);
	});

	test("refuses a wrong current password and changes nothing", async () => {
		await signIn(app, fixtures);
		let other = await otherSession();
		let sent = app.mail.messages.length;

		let response = await change("not-the-password", NEW_PASSWORD);

		expect(response.status).toBe(400);
		expect(await response.text()).toContain(en.changePassword.errors.current);
		expect(await isCurrent(PASSWORD)).toBe(true);
		expect(await app.models.sessions.find(other)).not.toBeNull();
		expect(app.mail.messages).toHaveLength(sent);
	});

	test.each([
		["short", "Use at least 8 characters."],
		["password123", en.password.policy.common],
		[BREACHED_PASSWORD, en.password.policy.breached],
		["jane@example.com", en.password.policy.similarToIdentifier],
	])("refuses %j as a new password", async (next, message) => {
		await signIn(app, fixtures);

		let response = await change(PASSWORD, next);

		expect(response.status).toBe(400);
		expect((await response.text()).replaceAll("&#39;", "'")).toContain(message);
		expect(await isCurrent(PASSWORD)).toBe(true);
	});

	test("asks for both passwords when one is missing", async () => {
		await signIn(app, fixtures);

		let response = await change("", NEW_PASSWORD);

		expect(response.status).toBe(400);
		expect(await response.text()).toContain(en.changePassword.errors.missing);
	});

	test("spends the sign-in budget, so guesses are limited", async () => {
		app = await createTestApp({ limits: { login: 3 } });
		fixtures = await seed(app);
		await signIn(app, fixtures);

		let statuses: number[] = [];
		for (let guess of ["one", "two", "three", "four"]) {
			statuses.push((await change(`guess-${guess}`, NEW_PASSWORD)).status);
		}

		expect(statuses.at(-1)).toBe(429);
	});

	test("creates no password for someone without one", async () => {
		await signIn(app, fixtures);
		let credential = await app.models.credentials.findBySubjectId(fixtures.subjectId);
		await app.models.credentials.delete(credential?.id ?? "");

		await change(PASSWORD, NEW_PASSWORD);

		expect(await app.models.credentials.findBySubjectId(fixtures.subjectId)).toBeNull();
	});
});

describe("GET /.well-known/change-password", () => {
	test("redirects to the page", async () => {
		let response = await open("/.well-known/change-password");

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(PAGE);
	});

	test("comes back to the page after a sign-in", async () => {
		unwrap(await app.models.clients.ensureAuthServerClient(new URL(ORIGIN)));

		let next = await open("/.well-known/change-password");
		for (let hops = 0; next.status === 303 && hops < 5; hops++) {
			next = await open(next.headers.get("location") ?? "");
		}
		expect(next.status).toBe(200);

		next = await submitSignIn(app);
		for (let hops = 0; next.status >= 300 && next.status < 400 && hops < 5; hops++) {
			let location = next.headers.get("location") ?? "";
			if (location === PAGE) break;
			next = await open(location);
		}

		expect(next.headers.get("location")).toBe(PAGE);
		expect((await open(PAGE)).status).toBe(200);
	});
});

/**
 * A password manager asks for an address nobody serves first, and trusts the one above only on a
 * site that answers it with an error.
 */
describe("an unknown well-known address", () => {
	test.each([
		"resource-that-should-not-exist-whose-status-code-should-not-be-200",
		"change-password/",
		"change-password/more",
	])("answers 404 for %s", async (name) => {
		expect((await open(`/.well-known/${name}`)).status).toBe(404);
	});
});
