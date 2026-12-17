/**
 * Tests the CMS's users list through the real router and D1: an admin sees who signed in, can
 * narrow the list by role and search, and nobody else gets it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Database } from "remix/data-table";

import { env } from "cloudflare:test";
import { beforeAll, describe, expect, test } from "vitest";

import type { User } from "~/app/models/users";

import { createWebRouter } from "~/app/initializers/router";
import { migratedDatabase } from "~/app/test/d1";
import { bindModels } from "~/app/test/models";
import { seedAdmin, seedUser, signedInCookie } from "~/app/test/session";
import routes from "~/routes/web";

/** A full `App.Env` over the real bindings, with the secrets a local run cannot read. */
function environment(): App.Env {
	return {
		IS_PROD: false,
		CLIENT_ID: "test",
		CLIENT_SECRET: "test",
		COOKIE_SESSION_SECRET: "test",
		AUTH: env.AUTH,
		REDIRECTS: env.REDIRECTS,
		CACHE: env.CACHE,
		MCP_RATE_LIMITER: undefined,
		waitUntil: () => {},
	};
}

/** Builds the router and sends one request through it, the way the Worker entrypoint does. */
function fetchPath(path: string, init?: RequestInit) {
	return createWebRouter(environment()).fetch(
		new Request(new URL(path, "https://blog.test"), init),
	);
}

/** Opens the list as `user`, narrowed by `search`. */
async function openList(user: User, search: Record<string, string> = {}): Promise<Response> {
	let cookie = await signedInCookie(user.id, environment().COOKIE_SESSION_SECRET);
	let path = `${routes.cms.users.index.href()}?${new URLSearchParams(search).toString()}`;
	return fetchPath(path, { headers: { cookie } });
}

/** Creates an account and reads it back whole. */
async function account(db: Database, role: "admin" | "guest"): Promise<User> {
	let id = role === "admin" ? await seedAdmin(db) : await seedUser(db, role);
	let user = await bindModels(db).users.find(id);
	if (user === null) throw new Error("the account was just created");
	return user;
}

let admin: User;
let guest: User;

beforeAll(async () => {
	let db = await migratedDatabase();
	admin = await account(db, "admin");
	guest = await account(db, "guest");
});

/** The list's rows, apart from the sidebar, which names the signed-in admin too. */
async function rows(response: Response): Promise<string> {
	return (await response.text()).match(/<table[\s\S]*<\/table>/)?.[0] ?? "";
}

describe("the CMS users list", () => {
	test("shows an admin everyone who signed in, and no provider id", async () => {
		let response = await openList(admin);
		expect(response.status).toBe(200);

		let list = await rows(response);
		expect(list).toContain(guest.email);
		expect(list).toContain(admin.email);
		expect(list).not.toContain(guest.subject_id);
	});

	test("narrows by role and by search", async () => {
		let admins = await rows(await openList(admin, { status: "admin" }));
		expect(admins).toContain(admin.email);
		expect(admins).not.toContain(guest.email);

		let found = await rows(await openList(admin, { q: guest.email.toUpperCase() }));
		expect(found).toContain(guest.email);
		expect(found).not.toContain(admin.email);
	});

	test("sends a guest home", async () => {
		let response = await openList(guest);

		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe(routes.feed.href());
	});
});
