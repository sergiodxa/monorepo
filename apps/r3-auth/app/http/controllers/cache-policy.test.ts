/**
 * Router-level tests of what Cloudflare may keep: only pictures and logos, whoever asks, with
 * every other address answered as one nobody stores, and a change clearing the copies it
 * replaces. The addresses come from the route registry, so a new one is checked unasked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Route } from "remix/routes";
import { beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { createTestApp, edgeCache } from "~/app/test/http";
import { makePicture, pictureForm } from "~/app/test/pictures";
import { authorizeUrl, ORIGIN, seed, signIn } from "~/app/test/seed";
import routes from "~/routes/web";

/** The addresses Cloudflare may answer for. */
const SHARED = new Set<unknown>([routes.userAvatar, routes.clientLogo]);

/** Statuses Workers Cache keeps by default when an answer says nothing about it. */
const KEPT_BY_DEFAULT = new Set([200, 203, 204, 300, 301, 404, 405, 410, 414, 501]);

let app: TestApp;
let fixtures: Fixtures;

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
	edgeCache.reset();
});

/** Every route of the registry that answers a GET, however deep its group is. */
function readable(group: object): Route[] {
	return Object.values(group).flatMap((entry: unknown) => {
		if (entry instanceof Route) return entry.method === "GET" ? [entry] : [];
		return typeof entry === "object" && entry !== null ? readable(entry) : [];
	});
}

/** The addresses that must stay out of every shared cache, with real ids where one is asked for. */
function privateAddresses(): string[] {
	return readable(routes)
		.filter((entry) => !SHARED.has(entry))
		.map((entry) =>
			entry.pattern
				.toString()
				.replace(":clientId", fixtures.clientId)
				.replace(":subjectId", fixtures.subjectId)
				.replace(":provider", "github"),
		);
}

/** Deletes the seeded app, through the module the recording cache is installed for. */
async function deleteSeededClient(): Promise<void> {
	let { deleteClient } = await import("~/app/services/delete-client");
	await deleteClient(app.models, fixtures.clientId);
}

/** Checks that nothing between this server and the visitor may reuse an answer without asking. */
async function expectUnshared(address: string): Promise<void> {
	let response = await app.fetch(new Request(new URL(address, ORIGIN), { redirect: "manual" }));
	let policy = response.headers.get("cache-control");

	if (policy === null) expect(KEPT_BY_DEFAULT, address).not.toContain(response.status);
	else expect(policy, address).toMatch(/\b(no-store|private)\b|^max-age=0$/);
	expect(response.headers.has("cloudflare-cdn-cache-control"), address).toBe(false);
	expect(response.headers.has("cdn-cache-control"), address).toBe(false);
}

describe("what is never stored", () => {
	test("every page and endpoint for a visitor, and a missing one", async () => {
		let addresses = privateAddresses();
		expect(addresses.length).toBeGreaterThan(30);

		for (let address of [...addresses, authorizeUrl(fixtures), "/missing"]) {
			await expectUnshared(address);
		}
	});

	test("every page and endpoint for a signed-in admin", async () => {
		await app.models.subjects.update(fixtures.subjectId, { role: "admin" });
		await signIn(app, fixtures);

		for (let address of [...privateAddresses(), authorizeUrl(fixtures)]) {
			await expectUnshared(address);
		}
	});
});

describe("what is stored", () => {
	test("a picture, even when the person asking is signed in", async () => {
		await signIn(app, fixtures);
		let path = routes.userAvatar.href({ username: "jane" });

		let response = await app.fetch(new Request(`${ORIGIN}${path}`, { redirect: "manual" }));

		expect(response.headers.get("cloudflare-cdn-cache-control")).toBe("public, max-age=86400");
		expect(response.headers.has("set-cookie")).toBe(false);
	});

	test("is cleared when a person changes their picture or name", async () => {
		await signIn(app, fixtures);
		let names = { displayName: "Jane", username: "jane" };
		let edit = routes.account.profileEdit.action.href();

		for (let file of [{ bytes: await makePicture("png", 20, 20) }, undefined]) {
			edgeCache.reset();
			let body = pictureForm(names, file);
			await app.fetch(new Request(`${ORIGIN}${edit}`, { method: "POST", body }));
			expect(edgeCache.purgedTags).toEqual([`picture:${fixtures.subjectId}`]);
		}
	});

	test("is cleared when an app is deleted", async () => {
		await deleteSeededClient();

		expect(edgeCache.purgedTags).toEqual([`logo:${fixtures.clientId}`]);
	});

	test("keeps the change when clearing it fails", async () => {
		edgeCache.failWith(new Error("edge unavailable"));

		await deleteSeededClient();

		expect(await app.models.clients.find(fixtures.clientId)).toBeNull();
	});
});
