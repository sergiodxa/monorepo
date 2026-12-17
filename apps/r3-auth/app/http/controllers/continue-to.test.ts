/**
 * Router-level tests of opening an app for the first time while signed in: the page that names
 * the app and the account, the answer that is remembered, and the requests that never see it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp } from "~/app/test/http";
import { postForm } from "~/app/test/passkeys";
import { authorizeUrl, ORIGIN, seed, signIn, submitSignIn } from "~/app/test/seed";
import routes from "~/routes/web";

const ACTION = routes.continueTo.href();

let app: TestApp;
let fixtures: Fixtures;

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
});

/** Registers an app nobody has opened. */
async function register(name: string): Promise<{ id: string; request: string }> {
	let callback = `https://${name.toLowerCase()}.example.com/callback`;
	let client = unwrap(
		await app.models.clients.create({
			name,
			redirect_uri: callback,
			logout_uri: `https://${name.toLowerCase()}.example.com/logout`,
		}),
	);
	let request = authorizeUrl(fixtures, {
		client_id: client.id,
		redirect_uri: callback,
		nonce: "nonce-1",
	});
	return { id: client.id, request };
}

async function open(url: string): Promise<Response> {
	return await app.fetch(new Request(new URL(url, ORIGIN), { redirect: "manual" }));
}

describe("opening an app for the first time while signed in", () => {
	beforeEach(async () => void (await signIn(app, fixtures)));

	test("names the app and the account before answering the app", async () => {
		let uptime = await register("Uptime");

		let response = await open(uptime.request);
		let html = await response.text();

		expect(response.status).toBe(200);
		expect(html).toContain("Continue to Uptime");
		expect(html).toContain("jane@example.com");
		expect(html).toContain("You will go to uptime.example.com.");
		expect(html).not.toMatch(/authorize (the|this) app|permission/i);
		expect(await app.models.grants.hasConsented(fixtures.subjectId, uptime.id)).toBe(false);
	});

	test("leaves an app's own permissions out of signing in to it", async () => {
		let uptime = await register("Uptime");
		unwrap(
			await app.models.clientScopes.create({
				client_id: uptime.id,
				name: "monitors:write",
				label: "Add and delete monitors",
				description: null,
				makes_changes: "true",
			}),
		);

		expect(await (await open(uptime.request)).text()).not.toContain("Add and delete monitors");

		let answer = await postForm(app, ACTION, { app: uptime.id });
		let resumed = await open(answer.headers.get("location")!);
		expect(new URL(resumed.headers.get("location")!).searchParams.get("code")).toBeTruthy();
	});

	test("answers the app after Continue, and never asks about it again", async () => {
		let uptime = await register("Uptime");
		await open(uptime.request);

		let answer = await postForm(app, ACTION, { app: uptime.id });
		expect(answer.status).toBe(303);
		let resumed = await open(answer.headers.get("location")!);
		let location = new URL(resumed.headers.get("location")!);

		expect(location.host).toBe("uptime.example.com");
		expect(location.searchParams.get("code")).toBeTruthy();
		expect(location.searchParams.get("state")).toBe("state-123");
		expect((await open(uptime.request)).status).toBe(303);
	});

	test("asks again once the person removed the app's access", async () => {
		await app.models.grants.deleteBySubjectAndClient(fixtures.subjectId, fixtures.clientId);

		expect(await (await open(authorizeUrl(fixtures))).text()).toContain("Continue to");
	});

	test("counts an answer only for the app the page named", async () => {
		let uptime = await register("Uptime");
		let blog = await register("Blog");
		await open(uptime.request);
		await open(blog.request);

		let answer = await postForm(app, ACTION, { app: uptime.id });
		let html = await (await open(answer.headers.get("location")!)).text();

		expect(html).toContain("Continue to Blog");
		for (let { id } of [uptime, blog]) {
			expect(await app.models.grants.hasConsented(fixtures.subjectId, id)).toBe(false);
		}
	});

	test("offers to sign in to the app as someone else", async () => {
		let uptime = await register("Uptime");
		let html = await (await open(uptime.request)).text();
		let href = html.match(/href="([^"]*prompt=login[^"]*)"/)?.[1]?.replaceAll("&amp;", "&");

		let response = await open(href!);

		expect(new URL(href!, ORIGIN).searchParams.get("client_id")).toBe(uptime.id);
		let signInForm = await response.text();
		expect(signInForm).toContain('name="email"');
		expect(signInForm).not.toContain("You are signed in as");
	});

	test("answers a silent request with interaction_required", async () => {
		let uptime = await register("Uptime");

		let response = await open(`${uptime.request}&prompt=none`);
		let location = new URL(response.headers.get("location")!);

		expect(location.searchParams.get("error")).toBe("interaction_required");
		expect(location.searchParams.has("code")).toBe(false);
	});
});

test("somebody signing in to an app is not asked again after their password", async () => {
	let uptime = await register("Uptime");
	await open(uptime.request);

	let response = await submitSignIn(app);

	expect(new URL(response.headers.get("location")!).host).toBe("uptime.example.com");
});

test("an answer from a browser nobody is signed in to stores nothing", async () => {
	let uptime = await register("Uptime");
	await open(uptime.request);

	await postForm(app, ACTION, { app: uptime.id });

	expect(await app.models.grants.hasConsented(fixtures.subjectId, uptime.id)).toBe(false);
});
