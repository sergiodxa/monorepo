/**
 * Router-level tests of passkey sign-in: an enrolled passkey completes a parked
 * authorization request with no identifier typed, and every refusal (replayed, cloned,
 * unknown, mismatched, no parked request) shows the same sentence and issues no code.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Base64Url } from "@sdxc/crypto";
import { Authenticator } from "@sdxc/passkey/testing";
import { beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { islandProps } from "~/app/test/islands";
import { enrolThroughPage, issuedOptions, postForm } from "~/app/test/passkeys";
import { authorizeUrl, exchangeCode, ORIGIN, REDIRECT_URI, seed, signIn } from "~/app/test/seed";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

let app: TestApp;
let fixtures: Fixtures;
let authenticator: Authenticator;

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
	authenticator = await Authenticator.create();

	await signIn(app, fixtures);
	await enrolThroughPage(app, authenticator);
	app.resetCookies();
});

/**
 * Opens the authorization request and reads the passkey options it issued, asking for the
 * page even when this browser is already signed in.
 */
async function openSignIn(): Promise<PublicKeyCredentialRequestOptionsJSON> {
	let page = await app.fetch(
		new Request(authorizeUrl(fixtures, { prompt: "login" }), { redirect: "manual" }),
	);
	return issuedOptions<PublicKeyCredentialRequestOptionsJSON>(await page.text(), "PasskeySignIn");
}

/** Posts an assertion through the sign-in page's passkey form. */
async function submit(assertion: AuthenticationResponseJSON): Promise<Response> {
	return await postForm(app, routes.passkeySignIn.href(), {
		assertion: JSON.stringify(assertion),
	});
}

/** The authorization code a response redirected the relying party with, if any. */
function authorizationCode(response: Response): string | null {
	let location = response.headers.get("location");
	if (!location?.startsWith(REDIRECT_URI)) return null;
	return new URL(location).searchParams.get("code");
}

describe("signing in with a passkey", () => {
	test("completes the authorization request for the passkey's owner", async () => {
		let options = await openSignIn();
		expect(options.allowCredentials ?? []).toHaveLength(0);

		let response = await submit(await authenticator.authenticate(options));
		let code = authorizationCode(response);

		expect(code).not.toBeNull();
		let tokens = await exchangeCode(app, fixtures, { code: code ?? "" });
		expect(tokens.status).toBe(200);

		let [passkey] = await app.models.passkeys.listBySubject(fixtures.subjectId);
		expect(passkey?.counter).toBe(1);
		expect(passkey?.last_used_at).not.toBeNull();
	});

	test("refuses a replayed assertion, whose challenge was spent", async () => {
		let assertion = await authenticator.authenticate(await openSignIn());
		await submit(assertion);

		await openSignIn();
		let replay = await submit(assertion);

		expect(replay.status).toBe(400);
		expect(authorizationCode(replay)).toBeNull();
		expect(await replay.text()).toContain(en.authorize.errors.passkeyRefused);
	});

	test("suspends a passkey whose counter went backwards, for good", async () => {
		await submit(await authenticator.authenticate(await openSignIn()));
		await submit(await authenticator.authenticate(await openSignIn()));

		authenticator.counter = 0;
		let cloned = await submit(await authenticator.authenticate(await openSignIn()));
		expect(authorizationCode(cloned)).toBeNull();

		let [passkey] = await app.models.passkeys.listBySubject(fixtures.subjectId);
		expect(passkey?.suspended_at).not.toBeNull();

		authenticator.counter = 10;
		let later = await submit(await authenticator.authenticate(await openSignIn()));
		expect(authorizationCode(later)).toBeNull();
	});

	test("refuses a credential this server does not hold", async () => {
		let stranger = await Authenticator.create();

		let response = await submit(await stranger.authenticate(await openSignIn()));
		let html = await response.text();

		expect(response.status).toBe(400);
		expect(authorizationCode(response)).toBeNull();
		expect(html).toContain(en.authorize.errors.passkeyRefused);
		expect(islandProps(html, "PasskeySignal")["message"]).toEqual({
			kind: "unknown",
			rpId: new URL(ORIGIN).hostname,
			credentialId: stranger.id,
		});
	});

	test("names no passkey to the browser when one it holds is refused", async () => {
		authenticator.userHandle = Base64Url.encode("someone-else");

		let response = await submit(await authenticator.authenticate(await openSignIn()));
		let html = await response.text();

		expect(html).toContain(en.authorize.errors.passkeyRefused);
		expect(() => islandProps(html, "PasskeySignal")).toThrow();
	});

	test("refuses an assertion whose user handle names another subject", async () => {
		authenticator.userHandle = Base64Url.encode("someone-else");

		let response = await submit(await authenticator.authenticate(await openSignIn()));

		expect(authorizationCode(response)).toBeNull();
	});

	test("loads the refusal as a new page, so its reason and its fresh challenge are used", async () => {
		authenticator.userHandle = Base64Url.encode("someone-else");
		let refused = await submit(await authenticator.authenticate(await openSignIn()));
		let html = await refused.text();

		let form = new RegExp(`<form(?=[^>]*action="${routes.passkeySignIn.href()}")[^>]*>`).exec(html);
		expect(form?.[0]).toContain("data-rmx-document");
		expect(islandProps(html, "PasskeyNotice")["error"]).toBe(en.authorize.errors.passkeyRefused);

		authenticator.userHandle = null;
		let options = issuedOptions<PublicKeyCredentialRequestOptionsJSON>(html, "PasskeySignIn");
		let retried = await submit(await authenticator.authenticate(options));
		expect(authorizationCode(retried)).not.toBeNull();
	});

	test("refuses an assertion with no authorization request parked", async () => {
		let options = await openSignIn();
		app.resetCookies();

		let response = await submit(await authenticator.authenticate(options));

		expect(response.status).toBe(400);
		expect(authorizationCode(response)).toBeNull();
	});
});
