/**
 * Tests for two-step sign-in in the account area: turning it on before any app asks, and
 * that every change that weakens it needs a code first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { postForm } from "~/app/test/passkeys";
import { EMAIL, openSelfSession, ORIGIN, seed, signIn } from "~/app/test/seed";
import { codeFor, setupSecret, shownRecoveryCodes, wrongCodeFor } from "~/app/test/two-step";
import en from "~/resources/locales/en";
import routes from "~/routes/web";

const PAGE = routes.account.twoStep.index.href();
const SETUP = routes.account.twoStepSetup.index.href();

let app: TestApp;
let fixtures: Fixtures;

beforeEach(async () => {
	vi.useFakeTimers({ toFake: ["Date"] });
	app = await createTestApp();
	fixtures = await seed(app);
	await signIn(app, fixtures);
});

afterEach(() => {
	vi.useRealTimers();
});

/** Opens a page as the current browser, unfollowed. */
async function open(path: string): Promise<Response> {
	return await app.fetch(new Request(`${ORIGIN}${path}`, { redirect: "manual" }));
}

/** Turns two-step sign-in on through its pages and moves past the code that confirmed it. */
async function turnOn(): Promise<{ secret: string; codes: string[] }> {
	let secret = setupSecret(await (await open(SETUP)).text());
	let confirmed = await postForm(app, SETUP, { code: await codeFor(secret) });
	expect(confirmed.headers.get("location")).toBe(PAGE);
	let codes = shownRecoveryCodes(await (await open(PAGE)).text());
	await postForm(app, PAGE, { intent: "codes-saved" });
	vi.setSystemTime(Date.now() + 60_000);
	return { secret, codes };
}

/** Whether the seeded subject has two-step sign-in on. */
async function isOn(): Promise<boolean> {
	return (await app.models.authenticators.findBySubject(fixtures.subjectId)) !== null;
}

describe("the two-step page", () => {
	test("sends a browser with no session to sign in", async () => {
		app.resetCookies();
		expect((await open(PAGE)).headers.get("location")).toBe(routes.authorize.href());
		expect((await open(SETUP)).headers.get("location")).toBe(routes.authorize.href());
	});

	test("turns on without any app asking, showing the codes until they are saved", async () => {
		expect(await (await open(PAGE)).text()).toContain(en.twoStep.account.off.title);

		let { codes } = await turnOn();

		expect(codes).toHaveLength(10);
		let page = await (await open(PAGE)).text();
		expect(page).toContain("Codes left: 10");
		expect(shownRecoveryCodes(page)).toHaveLength(0);
		expect((await open(SETUP)).headers.get("location")).toBe(PAGE);
	});

	test("prints the codes with the account they belong to", async () => {
		let { secret } = await turnOn();
		await postForm(app, PAGE, { intent: "new-codes", code: await codeFor(secret) });

		let html = await (await open(PAGE)).text();

		let codes = shownRecoveryCodes(html);
		let sheet = html.slice(html.search(/<section[^>]*data-print-sheet/));
		expect(sheet).toContain("Auth for sergiodxa.com");
		expect(sheet).toContain(`Recovery codes for ${EMAIL}`);
		expect(codes).toHaveLength(10);
		for (let code of codes) expect(sheet).toContain(`${code}</li>`);
	});

	test("makes no change without a right code", async () => {
		let { secret } = await turnOn();
		let code = await wrongCodeFor(secret);

		for (let intent of ["turn-off", "replace", "new-codes"]) {
			expect((await postForm(app, PAGE, { intent, code })).status).toBe(400);
			expect((await postForm(app, PAGE, { intent })).status).toBe(400);
		}

		expect(await isOn()).toBe(true);
		expect((await open(SETUP)).headers.get("location")).toBe(PAGE);
		expect(shownRecoveryCodes(await (await open(PAGE)).text())).toHaveLength(0);
	});

	test("brings the dialog of a refused change back with the reason under its field", async () => {
		let { secret } = await turnOn();

		let code = await wrongCodeFor(secret);
		let html = await (await postForm(app, PAGE, { intent: "turn-off", code })).text();

		expect(html).toMatch(/<dialog(?=[^>]*\sopen)[^>]*id="two-step-turn-off"/);
		expect(html).not.toMatch(/<dialog(?=[^>]*\sopen)[^>]*id="two-step-replace"/);
		expect(html.match(/data-field-error/g)).toHaveLength(1);
	});

	test("turns off with a code and mails about it", async () => {
		let { secret } = await turnOn();

		await postForm(app, PAGE, { intent: "turn-off", code: await codeFor(secret) });

		expect(await isOn()).toBe(false);
		expect(await app.models.recoveryCodes.countBySubject(fixtures.subjectId)).toBe(0);
		expect(app.mail.messages.at(-1)?.subject).toBe(en.emails.twoStepChanged.off.subject);
	});

	test("replaces the app with a recovery code, keeping the old one until then", async () => {
		let { secret, codes } = await turnOn();

		let proved = await postForm(app, PAGE, { intent: "replace", code: codes[0]! });
		expect(proved.headers.get("location")).toBe(SETUP);
		let next = setupSecret(await (await open(SETUP)).text());
		expect(next).not.toBe(secret);

		let { verifyTwoStepCode } = await import("~/app/services/two-step");
		let old = await verifyTwoStepCode(
			app.models,
			fixtures.subjectId,
			await codeFor(secret),
			Date.now(),
		);
		expect(old.status).toBe("success");

		await postForm(app, SETUP, { code: await codeFor(next) });
		vi.setSystemTime(Date.now() + 60_000);
		let gone = await verifyTwoStepCode(
			app.models,
			fixtures.subjectId,
			await codeFor(secret),
			Date.now(),
		);
		expect(gone.status).toBe("failure");
	});

	test("stops honouring a replacement left for over an hour", async () => {
		app.resetCookies();
		let tokens = await signIn(app, fixtures);
		await app.signIn(tokens.access_token, await openSelfSession(app, fixtures));
		let { codes } = await turnOn();
		await postForm(app, PAGE, { intent: "replace", code: codes[0]! });

		vi.setSystemTime(Date.now() + 61 * 60_000);

		expect((await open(SETUP)).headers.get("location")).toBe(PAGE);
	});

	test("issues new recovery codes in place of the old ones", async () => {
		let { secret, codes } = await turnOn();

		await postForm(app, PAGE, { intent: "new-codes", code: await codeFor(secret) });

		let fresh = shownRecoveryCodes(await (await open(PAGE)).text());
		expect(fresh).toHaveLength(10);
		expect(fresh).not.toContain(codes[0]);
		let refused = await postForm(app, PAGE, { intent: "turn-off", code: codes[0]! });
		expect(refused.status).toBe(400);
	});

	test("shows a waiting reset and stops it", async () => {
		await turnOn();
		await app.models.twoStepResets.request(fixtures.subjectId, Date.now());
		expect(await (await open(PAGE)).text()).toContain(en.twoStep.account.reset.cancel);

		await postForm(app, PAGE, { intent: "cancel-reset" });

		expect(await app.models.twoStepResets.query().count()).toBe(0);
	});
});
