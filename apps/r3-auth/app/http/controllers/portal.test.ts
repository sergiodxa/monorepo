/**
 * Tests of the link apps send people to their account with: which page it opens, when the way back
 * to the app is offered, and that someone signed out still ends where the app meant.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { PORTAL_PAGES } from "~/app/http/validators/portal";
import { createTestApp } from "~/app/test/http";
import { ORIGIN, REDIRECT_URI, seed, signIn, submitSignIn } from "~/app/test/seed";
import routes from "~/routes/web";

const BACK = new URL("/settings?tab=me", REDIRECT_URI).href;

let app: TestApp;
let fixtures: Fixtures;

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
});
afterEach(() => void vi.useRealTimers());

async function open(path: string): Promise<Response> {
	return await app.fetch(new Request(`${ORIGIN}${path}`, { redirect: "manual" }));
}

async function portal(query: Record<string, string>): Promise<Response> {
	return await open(`${routes.portal.href()}?${new URLSearchParams(query)}`);
}

/** The way back as a page of the account area shows it, or `undefined`. */
async function wayBack(): Promise<string | undefined> {
	let html = await (await open(routes.account.profile.href())).text();
	return html.match(/<a[^>]*href="(https:[^"]*)"[^>]*>(?:(?!<\/a>).)*Back to /s)?.[1];
}

describe("signed in", () => {
	beforeEach(async () => void (await signIn(app, fixtures)));

	test.each(PORTAL_PAGES)("opens %s", async (page) => {
		let response = await portal({ page });
		let location = response.headers.get("location")!;

		expect(response.status).toBe(303);
		expect(location).toMatch(/^\/account\//);
		expect((await open(location)).status).not.toBe(404);
	});

	test("opens the profile for a page there is none of", async () => {
		let response = await portal({ page: "https://evil.example" });
		expect(response.headers.get("location")).toBe(routes.account.profile.href());
	});

	test("offers the way back to the app for an hour", async () => {
		expect(await wayBack()).toBeUndefined();
		await portal({ client_id: fixtures.clientId, return_to: BACK });
		expect(await wayBack()).toBe(BACK);

		vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 61 * 60 * 1000 });
		expect(await wayBack()).toBeUndefined();
	});

	test.each([
		["another site", "https://evil.example/"],
		["a script", "javascript:alert(1)"],
		["something else", "/settings"],
	])("leaves out a way back to %s, and forgets the one before", async (_case, returnTo) => {
		await portal({ client_id: fixtures.clientId, return_to: BACK });
		let response = await portal({ client_id: fixtures.clientId, return_to: returnTo });

		expect(response.status).toBe(303);
		expect(await wayBack()).toBeUndefined();
	});

	test("needs to know the app", async () => {
		await portal({ client_id: "nobody", return_to: BACK });
		expect(await wayBack()).toBeUndefined();
		await portal({ return_to: BACK });
		expect(await wayBack()).toBeUndefined();
	});
});

test("signs a signed-out person in, then opens the page with the way back", async () => {
	let response = await portal({
		client_id: fixtures.clientId,
		return_to: BACK,
		page: "passkeys",
	});
	expect(response.headers.get("location")).toBe(routes.authorize.href());

	let own = await open(routes.authorize.href());
	await app.fetch(new Request(own.headers.get("location")!, { redirect: "manual" }));
	let callback = (await submitSignIn(app)).headers.get("location")!;
	let landed = await app.fetch(new Request(callback, { redirect: "manual" }));

	expect(landed.headers.get("location")).toBe(routes.account.passkeys.index.href());
	expect(await wayBack()).toBe(BACK);
});
