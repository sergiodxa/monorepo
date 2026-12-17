/**
 * Router-level tests of the one sign-in flow new and returning people share: the address
 * decides between a password and a mailed code, then a first password, an optional name,
 * and the relying party's answer, each step only after the one that proves the person.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { postForm } from "~/app/test/passkeys";
import { pwnedPasswords } from "~/app/test/pwned-passwords";
import { authorizeUrl, EMAIL, ORIGIN, PASSWORD, REDIRECT_URI, seed } from "~/app/test/seed";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

const NEW_EMAIL = "newcomer@example.com";
const NEW_PASSWORD = "a-brand-new-password";

/** Long enough to pass the local rules, so only the breach lookup can refuse it. */
const BREACHED_PASSWORD = "a-leaked-passphrase";

let server = setupServer(pwnedPasswords([BREACHED_PASSWORD]));
let app: TestApp;
let fixtures: Fixtures;

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
	await park();
});

/** Parks an authorization request, as the relying party's redirect does. */
async function park(extra: Record<string, string> = {}): Promise<Response> {
	return await app.fetch(new Request(authorizeUrl(fixtures, extra), { redirect: "manual" }));
}

async function open(path: string): Promise<Response> {
	return await app.fetch(new Request(`${ORIGIN}${path}`, { redirect: "manual" }));
}

/** Gives an address on the first step. */
async function giveAddress(email: string, fields: Record<string, string> = {}): Promise<Response> {
	return await postForm(app, routes.emailCode.request.href(), { email, ...fields });
}

async function givePassword(email: string, password: string): Promise<Response> {
	return await postForm(app, routes.passwordSignIn.action.href(), { email, password });
}

/** Types the code most recently mailed. */
async function typeCode(): Promise<Response> {
	let code = app.mail.messages.at(-1)?.subject.match(/[0-9]{6}/)?.[0];
	if (!code) throw new Error("No sign-in code was mailed");
	return await postForm(app, routes.emailCode.verify.action.href(), { code });
}

/** Signs a new person up as far as the offer, the first step after the code. */
async function signUp(email = NEW_EMAIL): Promise<void> {
	await giveAddress(email);
	expect((await typeCode()).headers.get("location")).toBe(routes.passkeyOffer.index.href());
}

/** Signs a new person up and passes over the offer, reaching onboarding. */
async function signUpToOnboarding(email = NEW_EMAIL): Promise<void> {
	await signUp(email);
	let response = await postForm(app, routes.passkeyOffer.action.href(), { intent: "skip" });
	expect(response.headers.get("location")).toBe(routes.onboarding.index.href());
}

/** Asserts the relying party was answered with an authorization code. */
function expectSignedIn(response: Response): void {
	let location = response.headers.get("location") ?? "";
	expect(location.startsWith(REDIRECT_URI)).toBe(true);
	expect(new URL(location).searchParams.get("code")).toBeTruthy();
}

describe("the step after the address", () => {
	test("is the password for an account that has one, and no code is mailed", async () => {
		let response = await giveAddress(` ${EMAIL.toUpperCase()} `);

		expect(response.headers.get("location")).toBe(routes.passwordSignIn.index.href());
		expect(app.mail.messages).toHaveLength(0);

		let html = await (await open(routes.passwordSignIn.index.href())).text();
		expect(html).toContain(EMAIL);
		expect(html).toContain(en.authorize.forms.password.emailCode);
		expect(html).toContain(`href="${routes.password.forgot.index.href()}"`);
	});

	test("is a mailed code for an account with a password that asks for one", async () => {
		let response = await giveAddress(EMAIL, { method: "code" });

		expect(response.headers.get("location")).toBe(routes.emailCode.verify.index.href());
		expect(app.mail.messages).toHaveLength(1);
	});

	test("is a mailed code for a new person, and creates nothing yet", async () => {
		let response = await giveAddress(NEW_EMAIL);

		expect(response.headers.get("location")).toBe(routes.emailCode.verify.index.href());
		expect(await app.models.subjects.findByEmail(NEW_EMAIL)).toBeNull();
	});

	test("is the same page for prompt=create", async () => {
		let html = await (await park({ prompt: "create" })).text();

		expect(html).toContain('name="email"');
		expect(html).not.toContain('name="password"');
	});

	test("is forgotten once another authorization request starts", async () => {
		await giveAddress(EMAIL);
		await park();

		let response = await open(routes.passwordSignIn.index.href());

		expect(response.headers.get("location")).toMatch(/^\/authorize\?/);
	});
});

describe("the password step", () => {
	test("signs in and answers the relying party directly", async () => {
		expectSignedIn(await givePassword(` ${EMAIL.toUpperCase()} `, PASSWORD));
	});

	test("refuses a wrong password and an unknown address with the same sentence", async () => {
		let wrong = await givePassword(EMAIL, "not-the-password");
		let unknown = await givePassword(NEW_EMAIL, PASSWORD);

		for (let response of [wrong, unknown]) {
			expect(response.status).toBe(400);
			expect(await response.text()).toContain(en.authorize.errors.accessDenied);
		}
		expect(await app.models.subjects.findByEmail(NEW_EMAIL)).toBeNull();
	});

	test("starts over when no authorization request is parked", async () => {
		app.resetCookies();

		let response = await givePassword(EMAIL, PASSWORD);

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.authorize.href());
	});
});

describe("creating a first password", () => {
	test("is offered after the code, and the password then signs the person in", async () => {
		await signUp();
		let offer = await (await open(routes.passkeyOffer.index.href())).text();
		expect(offer).toContain(`href="${routes.passwordOffer.index.href()}"`);

		let saved = await postForm(app, routes.passwordOffer.action.href(), { password: NEW_PASSWORD });
		expect(saved.headers.get("location")).toBe(routes.onboarding.index.href());
		expectSignedIn(await postForm(app, routes.onboarding.action.href(), {}));

		app.resetCookies();
		await park();
		let step = await giveAddress(NEW_EMAIL);
		expect(step.headers.get("location")).toBe(routes.passwordSignIn.index.href());
		expectSignedIn(await givePassword(NEW_EMAIL, NEW_PASSWORD));
	});

	test("keeps the device's time zone, and its current name", async () => {
		await signUpToOnboarding();
		await postForm(app, routes.onboarding.action.href(), { timezone: "Asia/Calcutta" });

		let subject = await app.models.subjects.findByEmail(NEW_EMAIL);
		expect(subject?.timezone).toBe("Asia/Kolkata");
	});

	test("refuses a breached or short password, storing nothing", async () => {
		await signUp();
		let subject = await app.models.subjects.findByEmail(NEW_EMAIL);

		for (let [password, reason] of [
			[BREACHED_PASSWORD, en.password.policy.breached],
			["short", "8 characters"],
		] as const) {
			let response = await postForm(app, routes.passwordOffer.action.href(), { password });
			expect(response.status).toBe(400);
			expect(await response.text()).toContain(reason);
		}
		expect(await app.models.credentials.findBySubjectId(subject!.id)).toBeNull();
	});

	test("points out that no password is needed after three refusals, and lets go of it", async () => {
		await signUp();

		for (let refusals of [1, 2, 3]) {
			let refused = await postForm(app, routes.passwordOffer.action.href(), { password: "short" });
			let offered = (await refused.text()).includes(en.passwordOffer.codes.submit);
			expect(offered).toBe(refusals === 3);
		}
		expect(await (await open(routes.passwordOffer.index.href())).text()).toContain(
			en.passwordOffer.codes.submit,
		);

		let left = await postForm(app, routes.passkeyOffer.action.href(), { intent: "skip" });
		expect(left.headers.get("location")).toBe(routes.onboarding.index.href());
	});

	test("is closed to an account that already has a password", async () => {
		await giveAddress(EMAIL, { method: "code" });
		await typeCode();

		let offer = await (await open(routes.passkeyOffer.index.href())).text();
		expect(offer).not.toContain(routes.passwordOffer.index.href());

		await postForm(app, routes.passwordOffer.action.href(), { password: NEW_PASSWORD });
		await park();
		expect((await givePassword(EMAIL, NEW_PASSWORD)).status).toBe(400);
	});

	test("is closed while the address is unproved, so nobody plants a password on it", async () => {
		await signUp();
		let subject = await app.models.subjects.findByEmail(NEW_EMAIL);
		await app.models.subjects.update(subject!.id, { email_verified_at: null });

		await postForm(app, routes.passwordOffer.action.href(), { password: NEW_PASSWORD });

		expect(await app.models.credentials.findBySubjectId(subject!.id)).toBeNull();
	});

	test("is closed to a browser that proved nothing", async () => {
		let response = await postForm(app, routes.passwordOffer.action.href(), {
			password: NEW_PASSWORD,
		});

		expect(response.headers.get("location")).toMatch(/^\/authorize\?/);
	});
});

describe("onboarding", () => {
	test("shows the neutral username as the placeholder of a blank field", async () => {
		await signUpToOnboarding();

		let html = await (await open(routes.onboarding.index.href())).text();
		let field = html.match(/<input[^>]*name="username"[^>]*>/)?.[0];

		expect(field).toMatch(/placeholder="user-[0-9a-f]{6}"/);
		expect(field).not.toContain('value="user-');
		expect(html).not.toContain("newcomer");
		expect(field).not.toContain("required");
	});

	test("keeps what the account was created with when both are left blank", async () => {
		await signUpToOnboarding();

		expectSignedIn(await postForm(app, routes.onboarding.action.href(), {}));

		let subject = await app.models.subjects.findByEmail(NEW_EMAIL);
		expect(subject?.username).toMatch(/^user-[0-9a-f]{6}$/);
		expect(subject?.display_name).toBe(subject?.username);
	});

	test("saves a name and a username, trimmed", async () => {
		await signUpToOnboarding();

		expectSignedIn(
			await postForm(app, routes.onboarding.action.href(), {
				displayName: " Ada Lovelace ",
				username: " ada ",
			}),
		);

		let subject = await app.models.subjects.findByEmail(NEW_EMAIL);
		expect(subject).toMatchObject({ username: "ada", display_name: "Ada Lovelace" });
	});

	test("keeps the form open, with what was typed, when the username is taken", async () => {
		await signUpToOnboarding();

		let refused = await postForm(app, routes.onboarding.action.href(), {
			displayName: "Other Jane",
			username: "jane",
		});

		expect(refused.status).toBe(400);
		let html = await refused.text();
		expect(html).toContain(en.onboarding.errors.usernameTaken);
		expect(html).toContain('value="Other Jane"');
		expectSignedIn(await postForm(app, routes.onboarding.action.href(), { username: "jane-2" }));
	});

	test("is skipped by a returning person", async () => {
		await giveAddress(EMAIL, { method: "code" });
		await typeCode();

		expectSignedIn(await postForm(app, routes.passkeyOffer.action.href(), { intent: "skip" }));
	});

	test("cannot be reached before the offer is answered", async () => {
		await signUp();

		let response = await postForm(app, routes.onboarding.action.href(), { username: "early" });

		expect(response.headers.get("location")).toMatch(/^\/authorize\?/);
		expect((await app.models.subjects.findByEmail(NEW_EMAIL))?.username).toMatch(/^user-/);
	});
});
