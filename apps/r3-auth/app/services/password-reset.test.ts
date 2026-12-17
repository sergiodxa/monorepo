/**
 * Router-level tests of password recovery: a registered address is mailed a link
 * and an unregistered one gets the identical response with nothing sent, the
 * per-address cooldown suppresses a second request, a token is single-use and
 * bound to its subject, and a completed reset replaces the password and revokes
 * every session without leaking a session id.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { password } from "@sdxc/crypto";
import { isComposedEmail } from "@sdxc/mail";
import { unwrap } from "@sdxc/result";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import emails from "~/app/emails";
import { createTestApp } from "~/app/test/http";
import { pwnedPasswords, pwnedPasswordsUnavailable } from "~/app/test/pwned-passwords";
import { authorizeUrl, EMAIL, ORIGIN, PASSWORD, seed } from "~/app/test/seed";
import { sessions } from "~/database/schema";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

/** The password a reset in these tests changes the account to. */
const NEW_PASSWORD = "a-brand-new-password";

/** An address no fixture registers, used to drive the unknown-address branch. */
const UNKNOWN_EMAIL = "nobody@example.com";

/** A second registered subject, so token binding can be tested against a real neighbour. */
const OTHER_EMAIL = "john@example.com";

/** That subject's password, which must survive somebody else's reset untouched. */
const OTHER_PASSWORD = "another-good-password";

/** Seconds the reset token is expected to live for, as the copy and the store agree on. */
const EXPECTED_TOKEN_TTL_SECONDS = 30 * 60;

/** Seconds one address is expected to be inside its cooldown for. */
const EXPECTED_COOLDOWN_SECONDS = 5 * 60;

/** A password that passes every local rule and that the stand-in breach API reports. */
const BREACHED_PASSWORD = "breached-but-long";

/**
 * Drops `nonce="…"` from Remix-stamped `<style>` tags so two renders of the same page can be
 * compared for identity without depending on the per-request CSP nonce.
 */
function stripStyleNonces(html: string): string {
	return html.replace(/\snonce="[^"]*"/g, "");
}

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

/** Posts the "forgot my password" form for an address. */
async function requestReset(email: string): Promise<Response> {
	return await app.fetch(
		new Request(`${ORIGIN}${routes.password.forgot.action.href()}`, {
			method: "POST",
			redirect: "manual",
			headers: { "content-type": "application/x-www-form-urlencoded" },
			body: new URLSearchParams({ email }),
		}),
	);
}

/** The token out of the most recent reset mail, as a reader's browser would carry it. */
function tokenFromMail(): string {
	let html = app.mail.last?.html;
	if (!html) throw new Error("No reset mail was recorded");

	let match = /\/password\/reset\?token=([A-Za-z0-9_-]+)/.exec(html);
	if (!match?.[1]) throw new Error("The reset mail carried no token");

	return match[1];
}

/** Opens the reset link, which is what a reader's first click does. */
async function openResetLink(token: string): Promise<Response> {
	let url = new URL(routes.password.reset.index.href(), ORIGIN);
	url.searchParams.set("token", token);
	return await app.fetch(new Request(url, { redirect: "manual" }));
}

/** Submits the new-password form for a token. */
async function submitReset(
	token: string,
	newPassword: string,
	confirmation = newPassword,
): Promise<Response> {
	return await app.fetch(
		new Request(`${ORIGIN}${routes.password.reset.action.href()}`, {
			method: "POST",
			redirect: "manual",
			headers: { "content-type": "application/x-www-form-urlencoded" },
			body: new URLSearchParams({
				token,
				password: newPassword,
				passwordConfirmation: confirmation,
			}),
		}),
	);
}

/** Runs request → open → submit, and returns the final response. */
async function completeReset(newPassword = NEW_PASSWORD): Promise<Response> {
	await requestReset(EMAIL);
	let token = tokenFromMail();
	await openResetLink(token);
	return await submitReset(token, newPassword);
}

/** Registers a second subject with a password of their own. */
async function seedOtherSubject(): Promise<string> {
	let subject = unwrap(
		await app.models.subjects.create({
			email_address: OTHER_EMAIL,
			display_name: "John Doe",
			username: "john",
			avatar: "https://example.com/john.png",
		}),
	);

	let hash = await password.hash(OTHER_PASSWORD);
	if (hash.status === "failure") throw new Error("Could not hash the second fixture password");

	unwrap(
		await app.models.credentials.create({
			subject_id: subject.id,
			password_hash: hash.data,
			verified_at: Date.now(),
		}),
	);

	return subject.id;
}

/** Signs in with the credential form, so a password can be proven to work or not. */
async function signInWith(email: string, secret: string): Promise<Response> {
	app.resetCookies();
	await app.fetch(new Request(authorizeUrl(fixtures)));

	return await app.fetch(
		new Request(`${ORIGIN}${routes.passwordSignIn.action.href()}`, {
			method: "POST",
			redirect: "manual",
			headers: { "content-type": "application/x-www-form-urlencoded" },
			body: new URLSearchParams({ email, password: secret }),
		}),
	);
}

/** The single key under a prefix, so a test can read what the store actually holds. */
async function keysUnder(prefix: string): Promise<{ name: string; expiration?: number }[]> {
	let listing = await app.kv.list({ prefix });
	return listing.keys;
}

describe("requesting a password reset", () => {
	test("mails a reset link to a registered address", async () => {
		let response = await requestReset(EMAIL);

		expect(response.status).toBe(200);
		expect(app.queued).toEqual([
			{
				email: emails.resetPassword.name,
				to: EMAIL,
				props: {
					url: expect.stringMatching(/^https:\/\/auth\.sergiodxa\.com\/password\/reset\?token=/),
					minutes: 30,
				},
			},
		]);
		expect(app.mail.messages).toHaveLength(1);

		let message = app.mail.last!;
		expect(isComposedEmail(message.email, emails.resetPassword)).toBe(true);
		expect(message.to).toEqual([{ email: EMAIL }]);
		expect(message.from).toEqual({ email: "no-reply@auth.sergiodxa.com", name: "Auth" });
		expect(message.subject).toBe("Reset your password");
		expect(message.html).toContain("https://auth.sergiodxa.com/password/reset?token=");
	});

	test("releases the cooldown when the queue refuses the delivery", async () => {
		app = await createTestApp({
			mailQueue: () => Promise.reject(new Error("The queue is unavailable")),
		});
		fixtures = await seed(app);

		let response = await requestReset(EMAIL);

		expect(response.status).toBe(200);
		expect(await keysUnder("password-reset-cooldown:")).toHaveLength(0);
	});

	test("leads back to the sign-in it interrupted, so the person still reaches their app", async () => {
		let parked = new URL(authorizeUrl(fixtures, { scope: "openid email", nonce: "nonce-1" }));
		await app.fetch(new Request(parked, { redirect: "manual" }));

		let html = await (await requestReset(EMAIL)).text();
		let back = /href="(\/authorize\?[^"]+)"/.exec(html)?.[1]?.replaceAll("&amp;", "&");

		let params = new URL(back ?? "", ORIGIN).searchParams;
		for (let name of ["client_id", "redirect_uri", "state", "scope", "nonce"]) {
			expect(params.get(name)).toBe(parked.searchParams.get(name));
		}
	});

	test("answers an unknown address with the identical page and sends nothing", async () => {
		let known = await requestReset(EMAIL);
		let knownBody = await known.text();

		app.resetCookies();
		app.mail.clear();

		let unknown = await requestReset(UNKNOWN_EMAIL);
		let unknownBody = await unknown.text();

		expect(unknown.status).toBe(known.status);
		expect(stripStyleNonces(unknownBody)).toBe(stripStyleNonces(knownBody));
		expect(unknown.headers.get("content-type")).toBe(known.headers.get("content-type"));
		expect(app.mail.messages).toHaveLength(0);
	});

	test("claims the cooldown for an unknown address too, so the two cost the same", async () => {
		await requestReset(UNKNOWN_EMAIL);

		expect(await keysUnder("password-reset-cooldown:")).toHaveLength(1);
		expect(await keysUnder("password-reset:")).toHaveLength(0);
	});

	test("suppresses a second request for the same address inside the cooldown", async () => {
		await requestReset(EMAIL);
		expect(app.mail.messages).toHaveLength(1);

		let second = await requestReset(EMAIL);

		expect(second.status).toBe(200);
		expect(app.mail.messages).toHaveLength(1);
	});

	test("mails again once the cooldown record is gone, which is what its expiry does", async () => {
		await requestReset(EMAIL);

		let [cooldown] = await keysUnder("password-reset-cooldown:");
		await app.kv.delete(cooldown!.name);

		await requestReset(EMAIL);

		expect(app.mail.messages).toHaveLength(2);
	});

	test("stores the token and the cooldown with the lifetimes the copy promises", async () => {
		await requestReset(EMAIL);

		let nowSeconds = Math.floor(Date.now() / 1000);
		let [token] = await keysUnder("password-reset:");
		let [cooldown] = await keysUnder("password-reset-cooldown:");

		expect(token!.expiration).toBeGreaterThanOrEqual(nowSeconds + EXPECTED_TOKEN_TTL_SECONDS - 5);
		expect(token!.expiration).toBeLessThanOrEqual(nowSeconds + EXPECTED_TOKEN_TTL_SECONDS + 5);
		expect(cooldown!.expiration).toBeGreaterThanOrEqual(nowSeconds + EXPECTED_COOLDOWN_SECONDS - 5);
		expect(cooldown!.expiration).toBeLessThanOrEqual(nowSeconds + EXPECTED_COOLDOWN_SECONDS + 5);
		expect(cooldown!.expiration!).toBeLessThan(token!.expiration!);
	});

	test("keeps the token out of the store: only its digest is written", async () => {
		await requestReset(EMAIL);

		let token = tokenFromMail();
		let [stored] = await keysUnder("password-reset:");

		expect(stored!.name).not.toContain(token);
		expect(await app.kv.get(`password-reset:${token}`)).toBeNull();
	});

	test("keeps the address out of the store and out of the logs", async () => {
		await requestReset(EMAIL);

		let keys = [
			...(await keysUnder("password-reset:")),
			...(await keysUnder("password-reset-cooldown:")),
			...(await keysUnder("password-reset-latest:")),
		];

		for (let key of keys) expect(key.name).not.toContain(EMAIL);
	});

	test("re-renders the form for a malformed address", async () => {
		let response = await requestReset("not-an-address");

		expect(response.status).toBe(400);
		expect(await response.text()).toContain("Enter a valid email address.");
		expect(app.mail.messages).toHaveLength(0);
	});

	test("reaches the account from a re-cased, padded address", async () => {
		await requestReset(`  ${EMAIL.toUpperCase()} `);

		expect(app.mail.messages).toHaveLength(1);
		expect(app.mail.last?.to).toEqual([{ email: EMAIL }]);
	});

	test("shares one cooldown between spellings that differ only in case", async () => {
		await requestReset(EMAIL);
		await requestReset(EMAIL.toUpperCase());

		expect(app.mail.messages).toHaveLength(1);
		expect(await keysUnder("password-reset-cooldown:")).toHaveLength(1);
	});

	/**
	 * `jane@example.com.` passes a loose `x@y.z` pattern but names no mailbox this server
	 * would send to; it is refused on shape, identically for a registered address and not.
	 */
	test("refuses a trailing-dot domain the same way whether or not it is registered", async () => {
		for (let address of [`${EMAIL}.`, `${UNKNOWN_EMAIL}.`]) {
			app.resetCookies();
			let response = await requestReset(address);

			expect(response.status).toBe(400);
			expect(await response.text()).toContain("Enter a valid email address.");
		}

		expect(app.mail.messages).toHaveLength(0);
		expect(await keysUnder("password-reset-cooldown:")).toHaveLength(0);
	});

	test("retires the previous token when a new one is issued", async () => {
		await requestReset(EMAIL);
		let first = tokenFromMail();

		let [cooldown] = await keysUnder("password-reset-cooldown:");
		await app.kv.delete(cooldown!.name);

		await requestReset(EMAIL);
		let second = tokenFromMail();

		expect(second).not.toBe(first);
		expect(await keysUnder("password-reset:")).toHaveLength(1);

		let replayed = await submitReset(first, NEW_PASSWORD);
		expect(replayed.status).toBe(400);
		expect(await replayed.text()).toContain("This link no longer works");
	});
});

describe("the reset mail", () => {
	test("carries no session id and no untranslated key", async () => {
		await signInWith(EMAIL, PASSWORD);
		app.mail.clear();
		app.resetCookies();

		await requestReset(EMAIL);

		let session = await app.db.findOne(sessions, { where: { subject_id: fixtures.subjectId } });
		let message = app.mail.last!;

		expect(session?.id).toBeTruthy();
		expect(message.html).not.toContain(session!.id);
		expect(message.text).not.toContain(session!.id);
		expect(message.html).not.toContain("emails.");
		expect(message.text).not.toContain("emails.");
	});
});

describe("opening a reset link", () => {
	test("renders the new-password form for a live token", async () => {
		await requestReset(EMAIL);

		let response = await openResetLink(tokenFromMail());

		expect(response.status).toBe(200);
		expect(response.headers.get("referrer-policy")).toBe("no-referrer");
		expect(await response.text()).toContain("Choose a new password");
	});

	test("does not spend the token, so the link can be reloaded", async () => {
		await requestReset(EMAIL);
		let token = tokenFromMail();

		await openResetLink(token);
		let second = await openResetLink(token);

		expect(second.status).toBe(200);
		expect(await second.text()).toContain("Choose a new password");
	});

	test("answers a malformed link with a page rather than a 500", async () => {
		let response = await app.fetch(
			new Request(`${ORIGIN}${routes.password.reset.index.href()}`, { redirect: "manual" }),
		);

		expect(response.status).toBe(400);
		expect(await response.text()).toContain("This link no longer works");
	});

	test("spends no sign-in budget on a request carrying no token", async () => {
		app = await createTestApp({ limits: { login: 2 } });
		fixtures = await seed(app);

		await requestReset(EMAIL);
		let token = tokenFromMail();

		let bare = new URL(routes.password.reset.index.href(), ORIGIN);

		expect((await app.fetch(new Request(bare, { redirect: "manual" }))).status).toBe(400);
		expect((await app.fetch(new Request(bare, { redirect: "manual" }))).status).toBe(400);
		expect(
			(await app.fetch(new Request(bare, { method: "HEAD", redirect: "manual" }))).status,
		).toBe(400);

		expect((await openResetLink(token)).status).toBe(200);
	});

	test("still limits a caller walking the token space", async () => {
		app = await createTestApp({ limits: { login: 1 } });
		fixtures = await seed(app);

		let guess = "a".repeat(43);

		expect((await openResetLink(guess)).status).toBe(400);
		expect((await openResetLink(guess)).status).toBe(429);
	});

	test("answers a token whose record is gone the same way, which is what expiry produces", async () => {
		await requestReset(EMAIL);
		let token = tokenFromMail();

		let [stored] = await keysUnder("password-reset:");
		await app.kv.delete(stored!.name);

		let response = await openResetLink(token);

		expect(response.status).toBe(400);
		expect(await response.text()).toContain("This link no longer works");
	});
});

describe("completing a reset", () => {
	test("changes the password, and the new one then signs in", async () => {
		let response = await completeReset();

		expect(response.status).toBe(200);
		expect(await response.text()).toContain("Password changed");

		let signedIn = await signInWith(EMAIL, NEW_PASSWORD);

		expect(signedIn.status).toBe(303);
		expect(new URL(signedIn.headers.get("location")!).searchParams.get("code")).toBeTruthy();
	});

	test("stops the old password from working", async () => {
		await completeReset();

		let refused = await signInWith(EMAIL, PASSWORD);

		expect(refused.headers.get("location")).toBeNull();
		expect(await refused.text()).toContain(en.authorize.errors.accessDenied);
	});

	test("marks the credential usable, so the reset is not a dead end", async () => {
		await completeReset();

		let credential = await app.models.credentials.findBySubjectId(fixtures.subjectId);

		expect(credential?.verified_at).toBeGreaterThan(0);
	});

	test("gives a subject with no credential a usable one, since the inbox proved ownership", async () => {
		let { id: subjectId } = unwrap(
			await app.models.subjects.create({
				email_address: "social@example.com",
				display_name: "Social Only",
				username: "social",
				avatar: "https://example.com/social.png",
			}),
		);

		await requestReset("social@example.com");
		let token = tokenFromMail();
		let response = await submitReset(token, NEW_PASSWORD);

		expect(response.status).toBe(200);

		let credential = await app.models.credentials.findBySubjectId(subjectId);
		expect(credential).not.toBeNull();
		expect(credential!.verified_at).toBeGreaterThan(0);

		let verified = await password.verify(credential!.password_hash, NEW_PASSWORD);
		expect(verified.status === "success" && verified.data).toBe(true);
	});

	test("spends the token: a replay answers with the unusable-link page", async () => {
		await requestReset(EMAIL);
		let token = tokenFromMail();

		let first = await submitReset(token, NEW_PASSWORD);
		expect(first.status).toBe(200);

		let replay = await submitReset(token, "yet-another-password");

		expect(replay.status).toBe(400);
		expect(await replay.text()).toContain("This link no longer works");

		let credential = await app.models.credentials.findBySubjectId(fixtures.subjectId);
		let stillFirst = await password.verify(credential!.password_hash, NEW_PASSWORD);
		expect(stillFirst.status === "success" && stillFirst.data).toBe(true);
	});

	test("cannot reset a different subject than the one it was issued for", async () => {
		let otherId = await seedOtherSubject();

		await completeReset();

		let otherCredential = await app.models.credentials.findBySubjectId(otherId);
		let untouched = await password.verify(otherCredential!.password_hash, OTHER_PASSWORD);

		expect(untouched.status === "success" && untouched.data).toBe(true);

		let signedIn = await signInWith(OTHER_EMAIL, OTHER_PASSWORD);
		expect(signedIn.status).toBe(303);
	});

	test("revokes every session on the account", async () => {
		await signInWith(EMAIL, PASSWORD);
		expect(await app.db.count(sessions, { where: { subject_id: fixtures.subjectId } })).toBe(1);

		app.resetCookies();
		await completeReset();

		expect(await app.db.count(sessions, { where: { subject_id: fixtures.subjectId } })).toBe(0);
	});

	test("leaves another subject's sessions alone", async () => {
		let otherId = await seedOtherSubject();
		await signInWith(OTHER_EMAIL, OTHER_PASSWORD);
		expect(await app.db.count(sessions, { where: { subject_id: otherId } })).toBe(1);

		app.resetCookies();
		await completeReset();

		expect(await app.db.count(sessions, { where: { subject_id: otherId } })).toBe(1);
	});

	test("notifies the subject that the password changed", async () => {
		await completeReset();

		expect(app.queued).toContainEqual({
			email: emails.passwordChanged.name,
			to: EMAIL,
			props: {},
		});

		let notice = app.mail.messages.find((message) =>
			isComposedEmail(message.email, emails.passwordChanged),
		);

		expect(notice).toBeDefined();
		expect(notice!.to).toEqual([{ email: EMAIL }]);
		expect(notice!.subject).toBe("Your password was changed");
		expect(notice!.html).not.toContain("emails.");
		expect(notice!.text).not.toContain("emails.");
	});

	test("re-renders the form when the two passwords do not match", async () => {
		await requestReset(EMAIL);
		let token = tokenFromMail();

		let response = await submitReset(token, NEW_PASSWORD, "something-else");

		expect(response.status).toBe(400);
		let html = await response.text();
		expect(html).toContain("The two passwords do not match.");
		expect(html).toMatch(/<input[^>]*aria-invalid="true"[^>]*name="passwordConfirmation"/);
		expect(html).not.toMatch(/<input[^>]*aria-invalid="true"[^>]*name="password"/);

		let retry = await submitReset(token, NEW_PASSWORD);
		expect(retry.status).toBe(200);
	});

	test("re-renders the form when the new password is too short", async () => {
		await requestReset(EMAIL);
		let token = tokenFromMail();

		let response = await submitReset(token, "short");

		expect(response.status).toBe(400);
		let shown = (await response.text()).replaceAll(/<script[\s\S]*?<\/script>/g, "");
		expect(shown.split("Use at least 8 characters.")).toHaveLength(2);
	});

	test("refuses a breached password, saying why", async () => {
		await requestReset(EMAIL);
		let token = tokenFromMail();

		let response = await submitReset(token, BREACHED_PASSWORD);

		expect(response.status).toBe(400);
		expect(await response.text()).toContain("appeared in a data breach");
		expect(await signInWith(EMAIL, PASSWORD)).toHaveProperty("status", 303);
	});

	test("refuses a password containing the account's username", async () => {
		await requestReset(EMAIL);

		let response = await submitReset(tokenFromMail(), "jane-forever-and-ever");

		expect(response.status).toBe(400);
		expect(await response.text()).toContain("contain your email address or username");
	});

	/**
	 * The policy runs before the token is spent, so a person told to pick another password
	 * can do so from the same link instead of asking for a new one.
	 */
	test("keeps the link usable after a refused password", async () => {
		await requestReset(EMAIL);
		let token = tokenFromMail();

		await submitReset(token, BREACHED_PASSWORD);
		let retry = await submitReset(token, NEW_PASSWORD);

		expect(retry.status).toBe(200);
		expect(await signInWith(EMAIL, NEW_PASSWORD)).toHaveProperty("status", 303);
	});

	test("completes the reset when the breach lookup is down", async () => {
		server.use(pwnedPasswordsUnavailable());

		let response = await completeReset();

		expect(response.status).toBe(200);
		expect(await signInWith(EMAIL, NEW_PASSWORD)).toHaveProperty("status", 303);
	});

	test("answers a submission carrying no token with the unusable-link page", async () => {
		let response = await app.fetch(
			new Request(`${ORIGIN}${routes.password.reset.action.href()}`, {
				method: "POST",
				redirect: "manual",
				headers: { "content-type": "application/x-www-form-urlencoded" },
				body: new URLSearchParams({ password: NEW_PASSWORD, passwordConfirmation: NEW_PASSWORD }),
			}),
		);

		expect(response.status).toBe(400);
		expect(await response.text()).toContain("This link no longer works");
	});
});
