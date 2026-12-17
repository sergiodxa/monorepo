/**
 * Tests for a client's limit on how old a sign-in may be, driven the way a browser and a
 * relying party do: opening the app again, renewing its tokens, and an app asking for less or
 * more than its client requires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import {
	authorizeUrl,
	exchangeCode,
	REDIRECT_URI,
	seed,
	signIn,
	submitSignIn,
} from "~/app/test/seed";

const DAY = 86_400_000;
const WEEK_SECONDS = 604_800;

let app: TestApp;
let fixtures: Fixtures;

beforeEach(async () => {
	vi.useFakeTimers({ toFake: ["Date"] });
	app = await createTestApp();
	fixtures = await seed(app);
	await app.models.clients.update(fixtures.clientId, { sign_in_max_age: WEEK_SECONDS });
});

afterEach(() => {
	vi.useRealTimers();
});

/** Lets days pass. */
function waitDays(days: number): void {
	vi.setSystemTime(Date.now() + days * DAY);
}

/** Opens the app as the current browser, unfollowed. */
async function open(extra: Record<string, string> = {}): Promise<Response> {
	return await app.fetch(new Request(authorizeUrl(fixtures, extra), { redirect: "manual" }));
}

/** A parameter of the answer the app got, or `null` when the person was asked something. */
function answer(response: Response, name: string): string | null {
	let location = response.headers.get("location");
	return location?.startsWith(REDIRECT_URI) ? new URL(location).searchParams.get(name) : null;
}

/** Renews the app's tokens. */
async function renew(refreshToken: string): Promise<Response> {
	return await exchangeCode(app, fixtures, {
		grant_type: "refresh_token",
		refresh_token: refreshToken,
	});
}

describe("opening the app", () => {
	test("lets a recent sign-in through", async () => {
		await signIn(app, fixtures);
		waitDays(6);

		expect(answer(await open(), "code")).not.toBeNull();
	});

	test("asks again once the sign-in is older than the limit", async () => {
		await signIn(app, fixtures);
		waitDays(8);

		expect((await open()).status).toBe(200);
		expect(answer(await open({ prompt: "none" }), "error")).toBe("login_required");
	});

	test("lets the person through once they signed in again", async () => {
		await signIn(app, fixtures);
		waitDays(8);
		await open();
		await submitSignIn(app);

		expect(answer(await open(), "code")).not.toBeNull();
	});

	test("lets the app ask for less, and never for more", async () => {
		await signIn(app, fixtures);
		waitDays(2);
		expect(answer(await open({ max_age: String(DAY / 1000) }), "code")).toBeNull();

		waitDays(6);
		expect(answer(await open({ max_age: String((20 * DAY) / 1000) }), "code")).toBeNull();
	});

	test("asks nobody when the client has no limit", async () => {
		await app.models.clients.update(fixtures.clientId, { sign_in_max_age: null });
		await signIn(app, fixtures);
		waitDays(20);

		expect(answer(await open(), "code")).not.toBeNull();
	});
});

describe("renewing its tokens", () => {
	test("renews within the limit and stops after it", async () => {
		let { refresh_token } = await signIn(app, fixtures);
		waitDays(6);
		expect((await renew(refresh_token)).status).toBe(200);

		waitDays(2);
		let refused = await renew(refresh_token);
		expect(refused.status).toBe(400);
		expect(await refused.json()).toMatchObject({ error: "invalid_grant" });
	});

	test("counts from the sign-in, so opening the app again without one renews nothing", async () => {
		await signIn(app, fixtures);
		waitDays(6);
		let code = answer(await open({ scope: "openid offline_access" }), "code");
		let tokens = (await (await exchangeCode(app, fixtures, { code: code! })).json()) as {
			refresh_token: string;
		};
		waitDays(2);

		expect((await renew(tokens.refresh_token)).status).toBe(400);
	});
});
