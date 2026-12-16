/**
 * Tests for the second step of a sign-in, driven the way a browser and a relying party do:
 * when it is asked for, what each code does, setting it up on the way, apps asking for it
 * again, and that no way in gets past it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Authenticator } from "@sdxc/passkey/testing";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { enrolThroughPage, issuedOptions, postForm, skipHeldSteps } from "~/app/test/passkeys";
import {
	authorizeUrl,
	EMAIL,
	exchangeCode,
	ORIGIN,
	REDIRECT_URI,
	seed,
	signIn,
	submitSignIn,
} from "~/app/test/seed";
import {
	codeFor,
	enrolAuthenticator,
	requireTwoStep,
	setupSecret,
	shownRecoveryCodes,
	wrongCodeFor,
	passSecondStep,
} from "~/app/test/two-step";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

const STEP = routes.twoStep.index.href();
const SETUP = routes.twoStepSetup.index.href();
const CODES = routes.twoStepCodes.index.href();
const MINUTE = 60_000;

let app: TestApp;
let fixtures: Fixtures;

beforeEach(async () => {
	vi.useFakeTimers({ toFake: ["Date"] });
	app = await createTestApp();
	fixtures = await seed(app);
});

afterEach(() => {
	vi.useRealTimers();
});

/** Lets time pass, so the authenticator shows another code. */
function wait(ms: number): void {
	vi.setSystemTime(Date.now() + ms);
}

/** Opens an authorization request, unfollowed. */
async function authorize(extra: Record<string, string> = {}): Promise<Response> {
	return await app.fetch(new Request(authorizeUrl(fixtures, extra), { redirect: "manual" }));
}

/** Opens a page as the current browser, unfollowed. */
async function open(path: string): Promise<Response> {
	return await app.fetch(new Request(`${ORIGIN}${path}`, { redirect: "manual" }));
}

/** Where a response sent the browser. */
function target(response: Response): string | null {
	return response.headers.get("location");
}

/** A parameter of the answer the relying party got, or `null` when it got none. */
function answer(response: Response, name: string): string | null {
	let location = target(response);
	return location?.startsWith(REDIRECT_URI) ? new URL(location).searchParams.get(name) : null;
}

/** Signs in with the password, unfollowed. */
async function signInWithPassword(extra: Record<string, string> = {}): Promise<Response> {
	await authorize({ prompt: "login", ...extra });
	return await submitSignIn(app);
}

/** The ID token claims a relying party gets for an answer. */
async function claimsOf(response: Response): Promise<Record<string, unknown>> {
	let code = answer(response, "code");
	expect(code).not.toBeNull();
	let tokens = await exchangeCode(app, fixtures, { code: code! });
	let { id_token } = (await tokens.json()) as { id_token: string };
	let payload = Buffer.from(id_token.split(".")[1]!, "base64url").toString();
	return JSON.parse(payload) as Record<string, unknown>;
}

describe("an app that does not require it", () => {
	test("signs in with one step even when the person has an authenticator", async () => {
		await enrolAuthenticator(app, fixtures.subjectId);

		let claims = await claimsOf(await signInWithPassword({ scope: "openid" }));

		expect(claims["amr"]).toEqual(["pwd"]);
		expect(claims["acr"]).toBeUndefined();
		expect(claims["auth_time"]).toBe(Math.floor(Date.now() / 1000));
	});
});

describe("an app that requires it", () => {
	let secret: string;

	beforeEach(async () => {
		await requireTwoStep(app, fixtures);
		secret = await enrolAuthenticator(app, fixtures.subjectId);
	});

	test("asks for a code after the password, then answers with both steps", async () => {
		let held = await signInWithPassword({ scope: "openid" });
		expect(target(held)).toBe(STEP);
		expect(await app.models.sessions.query().count()).toBe(0);

		let page = await (await open(STEP)).text();
		expect(page).toContain(en.twoStep.verify.title);

		wait(MINUTE);
		let claims = await claimsOf(await postForm(app, STEP, { code: await codeFor(secret) }));
		expect(claims["amr"]).toEqual(["pwd", "otp", "mfa"]);
		expect(claims["acr"]).toBe("mfa");
		expect(claims["auth_time"]).toBe(Math.floor(Date.now() / 1000));
	});

	test("asks after a passkey and after an emailed code", async () => {
		let authenticator = await Authenticator.create();
		await app.models.clients.update(fixtures.clientId, { second_factor_required: "false" });
		await signIn(app, fixtures);
		await passSecondStep(app, fixtures.subjectId);
		await enrolThroughPage(app, authenticator);
		app.resetCookies();
		await requireTwoStep(app, fixtures);

		let page = await (await authorize()).text();
		let options = issuedOptions<PublicKeyCredentialRequestOptionsJSON>(page, "PasskeySignIn");
		let assertion = JSON.stringify(await authenticator.authenticate(options));
		expect(target(await postForm(app, routes.passkeySignIn.href(), { assertion }))).toBe(STEP);

		app.resetCookies();
		await authorize();
		await postForm(app, routes.emailCode.request.href(), { email: EMAIL, method: "code" });
		let code = app.mail.messages.at(-1)?.subject.match(/[0-9]{6}/)?.[0] ?? "";
		let held = await postForm(app, routes.emailCode.verify.action.href(), { code });
		expect(target(await skipHeldSteps(app, held))).toBe(STEP);
	});

	test("refuses a wrong code and keeps the sign-in waiting", async () => {
		await signInWithPassword();

		let refused = await postForm(app, STEP, { code: await wrongCodeFor(secret) });
		expect(refused.status).toBe(400);
		expect(await refused.text()).toContain(en.twoStep.errors.invalid);

		expect(
			answer(await postForm(app, STEP, { code: await codeFor(secret) }), "code"),
		).not.toBeNull();
	});

	test("accepts each code once", async () => {
		await signInWithPassword();
		let code = await codeFor(secret);
		await postForm(app, STEP, { code });

		await signInWithPassword();
		expect((await postForm(app, STEP, { code })).status).toBe(400);
		wait(MINUTE);
		expect(
			answer(await postForm(app, STEP, { code: await codeFor(secret) }), "code"),
		).not.toBeNull();
	});

	test("locks after five wrong codes, even for the right one, and opens again later", async () => {
		await signInWithPassword();
		for (let attempt = 0; attempt < 5; attempt++) {
			await postForm(app, STEP, { code: await wrongCodeFor(secret) });
		}

		let locked = await postForm(app, STEP, { code: await codeFor(secret) });
		expect(locked.status).toBe(400);
		expect(await locked.text()).toContain("Try again in 15 minutes");

		wait(16 * MINUTE);
		await signInWithPassword();
		expect(
			answer(await postForm(app, STEP, { code: await codeFor(secret) }), "code"),
		).not.toBeNull();
	});

	test("keeps asking when the pages after the code are opened directly", async () => {
		await signInWithPassword();

		for (let path of [CODES, routes.onboarding.index.href(), routes.passkeyOffer.index.href()]) {
			expect(answer(await open(path), "code")).toBeNull();
			expect(answer(await postForm(app, path, { intent: "skip" }), "code")).toBeNull();
		}
		expect(target(await open(SETUP))).toBe(STEP);
		expect(target(await postForm(app, SETUP, { code: "123456" }))).toBe(STEP);
		expect(await app.models.sessions.query().count()).toBe(0);
	});

	test("starts over as someone else", async () => {
		await signInWithPassword();
		await postForm(app, routes.emailCode.cancel.href(), {});

		expect(answer(await postForm(app, STEP, { code: await codeFor(secret) }), "code")).toBeNull();
	});

	test("refuses to renew a session that never took the second step", async () => {
		await app.models.clients.update(fixtures.clientId, { second_factor_required: "false" });
		let tokens = await signIn(app, fixtures);
		await requireTwoStep(app, fixtures);

		let response = await exchangeCode(app, fixtures, {
			grant_type: "refresh_token",
			refresh_token: tokens.refresh_token,
		});

		expect(response.status).toBe(400);
		expect(await response.json()).toMatchObject({ error: "invalid_grant" });
	});

	test("renews a session that did", async () => {
		await signInWithPassword({ scope: "openid offline_access" });
		let response = await postForm(app, STEP, { code: await codeFor(secret) });
		let tokens = (await (
			await exchangeCode(app, fixtures, { code: answer(response, "code")! })
		).json()) as { refresh_token: string };

		let renewed = await exchangeCode(app, fixtures, {
			grant_type: "refresh_token",
			refresh_token: tokens.refresh_token,
		});
		expect(renewed.status).toBe(200);
	});
});

describe("setting it up on the way in", () => {
	beforeEach(async () => await requireTwoStep(app, fixtures));

	test("leads to the setup, shows the codes once, then answers the app", async () => {
		expect(target(await signInWithPassword({ scope: "openid" }))).toBe(STEP);
		expect(target(await open(STEP))).toBe(SETUP);

		let page = await (await open(SETUP)).text();
		let secret = setupSecret(page);
		expect(page).toContain(en.twoStep.setup.title);
		expect(setupSecret(await (await open(SETUP)).text())).toBe(secret);

		expect(target(await postForm(app, SETUP, { code: await codeFor(secret) }))).toBe(CODES);
		let codes = shownRecoveryCodes(await (await open(CODES)).text());
		expect(codes).toHaveLength(10);
		expect(shownRecoveryCodes(await (await open(CODES)).text())).toEqual(codes);

		let claims = await claimsOf(await postForm(app, CODES, {}));
		expect(claims["amr"]).toEqual(["pwd", "otp", "mfa"]);
		expect(app.mail.messages.map((message) => message.subject)).toContain(
			en.emails.twoStepChanged.on.subject,
		);
	});

	test("turns nothing on until a code matches", async () => {
		await signInWithPassword();
		let secret = setupSecret(await (await open(SETUP)).text());

		let refused = await postForm(app, SETUP, { code: await wrongCodeFor(secret) });

		expect(refused.status).toBe(400);
		expect(setupSecret(await refused.text())).toBe(secret);
		expect(await app.models.authenticators.findBySubject(fixtures.subjectId)).toBeNull();
	});

	test("stores the secret unreadable and the recovery codes hashed", async () => {
		await signInWithPassword();
		let secret = setupSecret(await (await open(SETUP)).text());
		await postForm(app, SETUP, { code: await codeFor(secret) });
		let [code] = shownRecoveryCodes(await (await open(CODES)).text());

		let stored = JSON.stringify([
			await app.models.authenticators.query().all(),
			await app.models.recoveryCodes.query().all(),
		]);
		expect(stored).not.toContain(secret);
		expect(stored).not.toContain(code!.replace("-", ""));
	});

	test("lets a recovery code in once, and tells its owner", async () => {
		await signInWithPassword();
		let secret = setupSecret(await (await open(SETUP)).text());
		await postForm(app, SETUP, { code: await codeFor(secret) });
		let [code] = shownRecoveryCodes(await (await open(CODES)).text());
		await postForm(app, CODES, {});
		app.resetCookies();

		let recovery = routes.twoStep.action.href(null, { searchParams: { method: "recovery" } });
		await signInWithPassword();
		let typed = ` ${code!.toUpperCase().replace("-", " ")} `;
		expect(answer(await postForm(app, recovery, { code: typed }), "code")).not.toBeNull();
		expect(await app.models.recoveryCodes.countBySubject(fixtures.subjectId)).toBe(9);
		expect(app.mail.messages.map((message) => message.subject)).toContain(
			en.emails.twoStepChanged.recoveryCodeUsed.subject,
		);

		await signInWithPassword();
		let spent = await postForm(app, recovery, { code: code! });
		expect(spent.status).toBe(400);
		expect(await spent.text()).toContain(en.twoStep.errors.invalidRecovery);
	});
});

describe("an app asking for it later", () => {
	let secret: string;

	beforeEach(async () => {
		secret = await enrolAuthenticator(app, fixtures.subjectId);
	});

	test("asks someone already signed in for the second step alone", async () => {
		await signInWithPassword();
		let mailed = app.mail.messages.length;

		expect(target(await authorize({ acr_values: "mfa", scope: "openid" }))).toBe(STEP);
		let response = await postForm(app, STEP, { code: await codeFor(secret) });

		expect((await claimsOf(response))["acr"]).toBe("mfa");
		expect(app.mail.messages).toHaveLength(mailed);
	});

	test("remembers the second step for the next request", async () => {
		await signInWithPassword({ acr_values: "mfa" });
		await postForm(app, STEP, { code: await codeFor(secret) });

		expect(answer(await authorize({ acr_values: "mfa" }), "code")).not.toBeNull();
	});

	test("asks again once the second step is older than max_age", async () => {
		await signInWithPassword({ acr_values: "mfa" });
		await postForm(app, STEP, { code: await codeFor(secret) });
		wait(6 * MINUTE);

		expect(target(await authorize({ acr_values: "mfa", max_age: "300" }))).toBe(STEP);
		expect(answer(await authorize({ acr_values: "mfa", max_age: "3600" }), "code")).not.toBeNull();
	});

	test("asks to sign in again when only max_age is too old", async () => {
		await signInWithPassword();
		wait(6 * MINUTE);

		expect((await authorize({ max_age: "300" })).status).toBe(200);
		expect(answer(await authorize({ max_age: "300", prompt: "none" }), "error")).toBe(
			"login_required",
		);
	});

	test("tells a silent request that the person has to act", async () => {
		await signInWithPassword();

		expect(answer(await authorize({ acr_values: "mfa", prompt: "none" }), "error")).toBe(
			"interaction_required",
		);
	});
});

describe("a sign-in someone else could share", () => {
	test("leaves a session id known beforehand signed out", async () => {
		let planted = (await authorize()).headers.getSetCookie()[0]!.split(";")[0]!;
		expect(answer(await submitSignIn(app), "code")).not.toBeNull();

		let request = new Request(authorizeUrl(fixtures, { prompt: "none" }), {
			headers: { cookie: planted },
			redirect: "manual",
		});
		expect(answer(await app.fetch(request), "error")).toBe("login_required");
	});

	test("ends with the sessions revoked while it waits for its code", async () => {
		await requireTwoStep(app, fixtures);
		let secret = await enrolAuthenticator(app, fixtures.subjectId);
		await signInWithPassword();

		await app.models.subjects.endHeldSignIns(fixtures.subjectId, Date.now());

		let refused = await postForm(app, STEP, { code: await codeFor(secret) });
		expect(answer(refused, "code")).toBeNull();
		expect(await app.models.sessions.query().count()).toBe(0);
	});

	test("is offered no passkey before the second step the account has", async () => {
		await enrolAuthenticator(app, fixtures.subjectId);
		await authorize();
		await postForm(app, routes.emailCode.request.href(), { email: EMAIL, method: "code" });
		let code = app.mail.messages.at(-1)?.subject.match(/[0-9]{6}/)?.[0] ?? "";

		let done = await postForm(app, routes.emailCode.verify.action.href(), { code });

		expect(answer(done, "code")).not.toBeNull();
	});

	test("opens no session that outlives the one it came from", async () => {
		await signInWithPassword();
		let first = (await app.models.sessions.findBySubjectId(fixtures.subjectId))[0]!;
		wait(24 * 60 * MINUTE);

		expect(answer(await authorize(), "code")).not.toBeNull();

		let all = await app.models.sessions.findBySubjectId(fixtures.subjectId);
		expect(all.map((row) => row.expires_at)).toEqual([first.expires_at, first.expires_at]);
	});
});
