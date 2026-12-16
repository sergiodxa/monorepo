/**
 * Router-level tests of sign-in by email code: requesting a code for a parked authorization
 * request, the code step, completing the request for a new and an existing subject, and
 * every refusal (wrong, replayed, other-browser, cancelled, limited) answering the same.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { skipHeldSteps } from "~/app/test/passkeys";
import { authorizeUrl, EMAIL, exchangeCode, ORIGIN, REDIRECT_URI, seed } from "~/app/test/seed";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

const NEW_ADDRESS = "newcomer@example.com";

let app: TestApp;
let fixtures: Fixtures;

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
});

/** Opens the authorization request, which parks it in this browser's session. */
async function park(): Promise<void> {
	let response = await app.fetch(new Request(authorizeUrl(fixtures), { redirect: "manual" }));
	expect(response.status).toBe(200);
}

/** Posts a form to one of the sign-in routes, as the page's own forms do. */
async function post(path: string, fields: Record<string, string>): Promise<Response> {
	return await app.fetch(
		new Request(`${ORIGIN}${path}`, {
			method: "POST",
			headers: { "content-type": "application/x-www-form-urlencoded" },
			redirect: "manual",
			body: new URLSearchParams(fields),
		}),
	);
}

/** Asks for a code to an address, even when its account has a password. */
async function requestCode(email: string): Promise<Response> {
	return await post(routes.emailCode.request.href(), { email, method: "code" });
}

/** Types a code into the code step, passing over the passkey offer a right one leads to. */
async function submitCode(code: string): Promise<Response> {
	return await skipHeldSteps(app, await post(routes.emailCode.verify.action.href(), { code }));
}

/** The six-digit code in the latest message to an address, failing when none was sent. */
function codeSentTo(address: string): string {
	let message = [...app.mail.messages]
		.reverse()
		.find((entry) => entry.to.some((to) => to.email === address));
	let code = message?.subject.match(/[0-9]{6}/)?.[0];
	if (!code) throw new Error(`No sign-in code was mailed to ${address}`);
	return code;
}

/** The `code` an authorization response redirected the relying party with. */
function authorizationCode(response: Response): string | null {
	let location = response.headers.get("location");
	if (!location?.startsWith(REDIRECT_URI)) return null;
	return new URL(location).searchParams.get("code");
}

describe("requesting a code", () => {
	test("mails a code and redirects to the code step, which names the address", async () => {
		await park();

		let response = await requestCode(" NewComer@Example.com ");

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.emailCode.verify.index.href());
		expect(codeSentTo(NEW_ADDRESS)).toMatch(/^[0-9]{6}$/);

		let page = await app.fetch(new Request(`${ORIGIN}${routes.emailCode.verify.index.href()}`));
		let html = await page.text();
		expect(html).toContain(NEW_ADDRESS);
		expect(html).toContain('autocomplete="one-time-code"');
	});

	test("answers a limited address exactly as a fresh one, and mails nothing", async () => {
		await park();
		for (let index = 0; index < 3; index++) await requestCode(NEW_ADDRESS);
		let sent = app.mail.messages.length;

		let response = await requestCode(NEW_ADDRESS);

		expect(response.status).toBe(303);
		expect(app.mail.messages.length).toBe(sent);
	});

	test("re-renders the first step for an address that does not parse", async () => {
		await park();

		let response = await requestCode("not-an-address");

		expect(response.status).toBe(400);
		expect(await response.text()).toContain(en.authorize.errors.emailInvalid);
	});

	test("refuses a request with no authorization request parked", async () => {
		let response = await requestCode(NEW_ADDRESS);

		expect(response.status).toBe(400);
		expect(app.mail.messages).toHaveLength(0);
	});
});

describe("entering the code", () => {
	test("creates a verified subject on first use and completes the authorization request", async () => {
		await park();
		await requestCode(NEW_ADDRESS);

		let response = await submitCode(codeSentTo(NEW_ADDRESS));
		let code = authorizationCode(response);

		expect(response.status).toBe(303);
		expect(code).not.toBeNull();
		expect(response.headers.get("set-cookie")).toContain("op_browser_state=");

		let subject = await app.models.subjects.findByEmail(NEW_ADDRESS);
		expect(subject?.username).toBe("newcomer");
		expect(subject?.email_verified_at).not.toBeNull();

		let tokens = await exchangeCode(app, fixtures, { code: code ?? "" });
		expect(tokens.status).toBe(200);
	});

	test("signs an existing subject in, whatever case its address was typed in", async () => {
		await park();
		await requestCode(EMAIL.toUpperCase());

		let response = await submitCode(codeSentTo(EMAIL));
		expect(authorizationCode(response)).not.toBeNull();

		let session = await app.models.sessions.query().where({ subject_id: fixtures.subjectId }).all();
		expect(session.length).toBeGreaterThan(0);
	});

	test("tolerates the spaces a person groups the digits with", async () => {
		await park();
		await requestCode(NEW_ADDRESS);
		let code = codeSentTo(NEW_ADDRESS);

		let response = await submitCode(`${code.slice(0, 3)} ${code.slice(3)}`);

		expect(authorizationCode(response)).not.toBeNull();
	});

	test("says how many tries are left after a wrong code", async () => {
		await park();
		await requestCode(NEW_ADDRESS);
		let code = codeSentTo(NEW_ADDRESS);
		let wrong = code === "000000" ? "111111" : "000000";

		let response = await submitCode(wrong);

		expect(response.status).toBe(400);
		let html = await response.text();
		expect(html).toContain("4 more times");
		expect(html).toMatch(/<input[^>]*name="code"[^>]*aria-invalid="true"/);
		expect(html).toMatch(/<input[^>]*name="code"[^>]*aria-describedby="sign-in-code-error"/);
	});

	test("refuses a code once it was used", async () => {
		await park();
		await requestCode(NEW_ADDRESS);
		let code = codeSentTo(NEW_ADDRESS);
		await submitCode(code);

		await park();
		let response = await submitCode(code);

		expect(authorizationCode(response)).toBeNull();
	});

	test("refuses the right code typed into another browser", async () => {
		await park();
		await requestCode(NEW_ADDRESS);
		let code = codeSentTo(NEW_ADDRESS);

		app.resetCookies();
		await park();
		let response = await submitCode(code);

		expect(authorizationCode(response)).toBeNull();
		expect(await app.models.subjects.findByEmail(NEW_ADDRESS)).toBeNull();
	});

	test("refuses the code after the person chose a different email", async () => {
		await park();
		await requestCode(NEW_ADDRESS);
		let code = codeSentTo(NEW_ADDRESS);

		let cancelled = await post(routes.emailCode.cancel.href(), {});
		expect(cancelled.status).toBe(200);

		let response = await submitCode(code);
		expect(authorizationCode(response)).toBeNull();
	});
});
