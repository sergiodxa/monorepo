/**
 * Tests of the mark on the sign-in button a browser used last: each way in marks its own button,
 * the mark outlives signing out, and an unfinished sign-in leaves it alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { postForm } from "~/app/test/passkeys";
import { authorizeUrl, EMAIL, seed, submitSignIn } from "~/app/test/seed";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

const { lastUsed, next, github } = en.authorize.forms;

let app: TestApp;
let fixtures: Fixtures;

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
});

/** Opens the sign-in page, as this browser or as one holding only the given cookie. */
async function openSignIn(cookie?: string): Promise<string> {
	let url = authorizeUrl(fixtures, { prompt: "login" });
	let response = await app.fetch(new Request(url, { headers: cookie ? { cookie } : {} }));
	return await response.text();
}

/** The text of each button carrying the mark. */
function marked(html: string): string[] {
	return [...html.matchAll(/<button[^]*?<\/button>/g)]
		.map(([button]) => button.replaceAll(/<[^>]+>/g, "").trim())
		.filter((label) => label.endsWith(lastUsed))
		.map((label) => label.slice(0, -lastUsed.length));
}

/** The cookie a response sets for the mark, as a browser sends it back. */
function cookieOf(response: Response): string | undefined {
	return response.headers
		.getSetCookie()
		.find((line) => line.startsWith("last_sign_in="))
		?.split(";")[0];
}

describe("the last used way in", () => {
	test("is marked on nothing in a new browser", async () => {
		expect(marked(await openSignIn())).toEqual([]);
	});

	test("is the address after a password, and stays after leaving", async () => {
		await openSignIn();
		let cookie = cookieOf(await submitSignIn(app));

		app.resetCookies();
		expect(marked(await openSignIn(cookie))).toEqual([next]);
	});

	test("is the address after an emailed code", async () => {
		await openSignIn();
		await postForm(app, routes.emailCode.request.href(), { email: EMAIL, method: "code" });
		let code = app.mail.messages.at(-1)?.subject.match(/[0-9]{6}/)?.[0] ?? "";
		let offer = await postForm(app, routes.emailCode.verify.action.href(), { code });
		expect(cookieOf(offer)).toBeUndefined();

		let done = await postForm(app, routes.passkeyOffer.action.href(), { intent: "skip" });
		expect(marked(await openSignIn(cookieOf(done)))).toEqual([next]);
	});

	test.each([
		["fed", github.cta],
		["pop", en.authorize.forms.passkey.cta],
	])("is its own button after %s", async (method, label) => {
		let { rememberSignIn } = await import("~/app/http/responses/last-sign-in");
		let cookie = cookieOf(await rememberSignIn(new Response(), [method, "otp"]));

		expect(marked(await openSignIn(cookie))).toEqual([label]);
	});

	test("ignores a value nobody set here", async () => {
		expect(marked(await openSignIn("last_sign_in=nonsense"))).toEqual([]);
	});
});
