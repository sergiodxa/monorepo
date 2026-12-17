/**
 * Router-level tests of the username check: who gets an answer, what it says about each
 * name, and the budget each person has for asking.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { postForm } from "~/app/test/passkeys";
import { authorizeUrl, ORIGIN, seed, signIn } from "~/app/test/seed";
import routes from "~/routes/web";

let app: TestApp;
let fixtures: Fixtures;

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
});

/** Asks about a username as this browser. */
async function ask(username: string): Promise<Response> {
	let query = new URLSearchParams({ username });
	return await app.fetch(
		new Request(`${ORIGIN}${routes.usernameAvailability.href()}?${query}`, { redirect: "manual" }),
	);
}

/** Adds another person holding a username. */
async function seedUsername(username: string): Promise<void> {
	await app.models.subjects.create({
		email_address: `${username}@example.com`,
		display_name: username,
		username,
		avatar: "",
	});
}

describe("a signed-in person", () => {
	beforeEach(async () => {
		await signIn(app, fixtures);
		await seedUsername("taken");
	});

	test.each([
		["free", true],
		["taken", false],
		[" taken ", false],
		["Taken", false],
		["jane", true],
	])("learns whether %j is available: %s", async (username, available) => {
		let response = await ask(username);

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ available });
		expect(response.headers.get("cache-control")).toContain("no-store");
	});

	test.each([" ", "a".repeat(81), "a/b", "a_b", ".."])(
		"is refused for a name that cannot be saved",
		async (username) => {
			expect((await ask(username)).status).toBe(400);
		},
	);
});

describe("everyone else", () => {
	test("gets no answer without signing in", async () => {
		let response = await ask("jane");

		expect(response.status).toBe(401);
		expect(await response.json()).not.toHaveProperty("available");
	});

	test("gets no answer with only an authorization request started", async () => {
		await app.fetch(new Request(authorizeUrl(fixtures), { redirect: "manual" }));

		expect((await ask("jane")).status).toBe(401);
	});

	test("gets one at onboarding, once the code proved who they are", async () => {
		await app.fetch(new Request(authorizeUrl(fixtures), { redirect: "manual" }));
		await postForm(app, routes.emailCode.request.href(), { email: "newcomer@example.com" });
		let code = app.mail.messages.at(-1)?.subject.match(/[0-9]{6}/)?.[0] ?? "";
		await postForm(app, routes.emailCode.verify.action.href(), { code });
		expect((await ask("jane")).status).toBe(401);

		await postForm(app, routes.passkeyOffer.action.href(), { intent: "skip" });

		expect(await (await ask("jane")).json()).toEqual({ available: false });
		let own = (await app.models.subjects.findByEmail("newcomer@example.com"))!.username;
		expect(await (await ask(own)).json()).toEqual({ available: true });
	});
});

test("each person has a budget of checks", async () => {
	app = await createTestApp({ limits: { username: 1 } });
	fixtures = await seed(app);
	await signIn(app, fixtures);

	expect((await ask("one")).status).toBe(200);
	expect((await ask("two")).status).toBe(429);
});
