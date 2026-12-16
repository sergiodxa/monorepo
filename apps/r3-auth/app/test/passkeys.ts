/**
 * Drives the passkey pages the way a browser does: reading the options a page issued from
 * its island and posting what a software authenticator answers through the page's form.
 * Ceremonies run end to end against the real relying party and session-held challenges.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Authenticator } from "@sdxc/passkey/testing";

import type { TestApp } from "~/app/test/http";

import { islandProps } from "~/app/test/islands";
import { ORIGIN } from "~/app/test/seed";
import routes from "~/routes/web";

/** The browser a test enrols from, which names the passkey it creates. */
export const IPHONE_SAFARI =
	"Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";

/** Posts urlencoded fields, as a page's own form does, returning the response unfollowed. */
export async function postForm(
	app: TestApp,
	path: string,
	fields: Record<string, string>,
): Promise<Response> {
	return await app.fetch(
		new Request(`${ORIGIN}${path}`, {
			method: "POST",
			headers: { "content-type": "application/x-www-form-urlencoded", "user-agent": IPHONE_SAFARI },
			redirect: "manual",
			body: new URLSearchParams(fields),
		}),
	);
}

/** The options a rendered page handed one passkey island, parsed. */
export function issuedOptions<T>(html: string, island: "PasskeyEnrol" | "PasskeySignIn"): T {
	let options = islandProps(html, island)["options"];
	if (typeof options !== "string") throw new Error(`${island} received no options`);
	return JSON.parse(options) as T;
}

/**
 * Opens the passkeys page for the signed-in browser, has the authenticator answer its
 * enrolment options, and posts the response.
 *
 * @returns The enrolment submission's response.
 */
export async function enrolThroughPage(
	app: TestApp,
	authenticator: Authenticator,
): Promise<Response> {
	let page = await app.fetch(new Request(`${ORIGIN}${routes.account.passkeys.index.href()}`));
	let options = issuedOptions<PublicKeyCredentialCreationOptionsJSON>(
		await page.text(),
		"PasskeyEnrol",
	);
	let credential = await authenticator.register(options);

	return await postForm(app, routes.account.passkeys.action.href(), {
		intent: "enrol",
		credential: JSON.stringify(credential),
	});
}

/**
 * Passes the optional steps a proved sign-in can pause on, so a test about the sign-in
 * itself reads the response the relying party gets: "Not now" to the offer, and a blank
 * onboarding form for a new account. Any other response passes through untouched.
 */
export async function skipHeldSteps(app: TestApp, response: Response): Promise<Response> {
	let next = response;
	if (next.headers.get("location") === routes.passkeyOffer.index.href()) {
		next = await postForm(app, routes.passkeyOffer.action.href(), { intent: "skip" });
	}
	if (next.headers.get("location") === routes.onboarding.index.href()) {
		next = await postForm(app, routes.onboarding.action.href(), {});
	}
	return next;
}
