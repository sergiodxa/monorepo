/**
 * Router-level tests of the passkey offer after a sign-in by email code: who is offered
 * one, adding or declining it completing the held sign-in, and a held sign-in that is
 * missing, stale, or superseded by another request answering nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Authenticator } from "@sdxc/passkey/testing";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { islandProps } from "~/app/test/islands";
import { enrolThroughPage, issuedOptions, postForm } from "~/app/test/passkeys";
import {
	authorizeUrl,
	EMAIL,
	exchangeCode,
	ORIGIN,
	REDIRECT_URI,
	seed,
	signIn,
} from "~/app/test/seed";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

const OFFER = routes.passkeyOffer.index.href();

let app: TestApp;
let fixtures: Fixtures;

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
});

afterEach(() => {
	vi.useRealTimers();
});

/** Parks an authorization request, as the relying party's redirect does. */
async function park(): Promise<void> {
	await app.fetch(new Request(authorizeUrl(fixtures, { prompt: "login" }), { redirect: "manual" }));
}

/** Signs the seeded subject in with an emailed code, returning the last response unfollowed. */
async function signInWithCode(): Promise<Response> {
	await park();
	await postForm(app, routes.emailCode.request.href(), { email: EMAIL, method: "code" });
	let code = [...app.mail.messages]
		.reverse()
		.map((message) => message.subject.match(/[0-9]{6}/)?.[0])
		.find((match) => match !== undefined);
	return await postForm(app, routes.emailCode.verify.action.href(), { code: code ?? "" });
}

/** Opens the offer and has an authenticator answer its enrolment options. */
async function createCredential(): Promise<string> {
	let page = await app.fetch(new Request(`${ORIGIN}${OFFER}`));
	let options = issuedOptions<PublicKeyCredentialCreationOptionsJSON>(
		await page.text(),
		"PasskeyEnrol",
	);
	let authenticator = await Authenticator.create();
	return JSON.stringify(await authenticator.register(options));
}

/** The authorization code a response redirected the relying party with, if any. */
function authorizationCode(response: Response): string | null {
	let location = response.headers.get("location");
	if (!location?.startsWith(REDIRECT_URI)) return null;
	return new URL(location).searchParams.get("code");
}

describe("the passkey offer", () => {
	test("holds the sign-in of a subject with no passkey", async () => {
		let response = await signInWithCode();

		expect(response.headers.get("location")).toBe(OFFER);
		let page = await app.fetch(new Request(`${ORIGIN}${OFFER}`));
		expect(page.status).toBe(200);
		expect(page.headers.get("cache-control")).toContain("no-store");
		let html = await page.text();
		expect(html).toContain(en.passkeyOffer.skip);
		expect(html).toContain(`you will go back to ${new URL(REDIRECT_URI).host}`);
	});

	test("is passed over for a subject who already has a passkey", async () => {
		await signIn(app, fixtures);
		await enrolThroughPage(app, await Authenticator.create());
		app.resetCookies();

		expect(authorizationCode(await signInWithCode())).not.toBeNull();
	});

	test("completes the sign-in once the passkey is added", async () => {
		await signInWithCode();

		let response = await postForm(app, OFFER, {
			intent: "enrol",
			credential: await createCredential(),
		});

		let tokens = await exchangeCode(app, fixtures, { code: authorizationCode(response) ?? "" });
		expect(tokens.status).toBe(200);
		expect(await app.models.passkeys.listBySubject(fixtures.subjectId)).toHaveLength(1);
	});

	test("completes the sign-in on Not now, and this browser is not asked again", async () => {
		await signInWithCode();

		let response = await postForm(app, OFFER, { intent: "skip" });

		expect(authorizationCode(response)).not.toBeNull();
		expect(await app.models.passkeys.listBySubject(fixtures.subjectId)).toHaveLength(0);
		expect(authorizationCode(await signInWithCode())).not.toBeNull();
	});

	test("stays on the offer when the credential is refused, with Not now still working", async () => {
		await signInWithCode();
		await createCredential();

		let refused = await postForm(app, OFFER, { intent: "enrol", credential: "{}" });

		expect(refused.status).toBe(400);
		expect(islandProps(await refused.text(), "PasskeyNotice")["error"]).toBe(
			en.passkeys.errors.rejected,
		);
		expect(authorizationCode(await postForm(app, OFFER, { intent: "skip" }))).not.toBeNull();
	});
});

/** Asserts a step with nothing held sends the person back to the start, with no code issued. */
function expectStartOver(response: Response): void {
	expect(response.status).toBe(303);
	expect(response.headers.get("location")).toMatch(/^\/authorize(\?|$)/);
}

describe("a held sign-in", () => {
	test("is answered once", async () => {
		await signInWithCode();
		await postForm(app, OFFER, { intent: "skip" });

		expectStartOver(await postForm(app, OFFER, { intent: "skip" }));
	});

	test("expires after ten minutes", async () => {
		await signInWithCode();

		vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 10 * 60 * 1000 + 1 });

		expectStartOver(await postForm(app, OFFER, { intent: "skip" }));
	});

	test("is dropped when another authorization request starts", async () => {
		await signInWithCode();
		await park();

		let response = await postForm(app, OFFER, { intent: "skip" });

		expectStartOver(response);
	});

	test("is refused to a browser that proved nothing", async () => {
		await signInWithCode();
		app.resetCookies();
		await park();

		expectStartOver(await app.fetch(new Request(`${ORIGIN}${OFFER}`, { redirect: "manual" })));
		expectStartOver(await postForm(app, OFFER, { intent: "skip" }));
	});
});
