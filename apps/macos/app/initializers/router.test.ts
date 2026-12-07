/**
 * The routes the window serves: a home page, a second page, a form that records a note
 * in SQLite and comes back, and a refusal when the note is blank.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BridgeResult } from "@sdxc/desktop";

import { serve } from "@sdxc/desktop";
import { afterEach, beforeEach, expect, test } from "vitest";

import { openDatabase } from "~/app/initializers/database";
import { createWebRouter } from "~/app/initializers/router";
import { createSessionSecret } from "~/app/models/session-secret";
import { installNative, restoreNative, testRouter } from "~/app/test/native";

/** The origin the tests address the router with. */
const ORIGIN = "https://desktop.test";

/** The loopback origin the app's pages have, which the bridge passes to the router. */
const PAGE_ORIGIN = "http://127.0.0.1:52001";

beforeEach(() => {
	installNative();
});

afterEach(restoreNative);

/** The `Cookie` header WebKit sends after `result`, from each cookie it sets. */
function cookies(result: BridgeResult): string {
	return result.headers
		.filter(([name]) => name === "set-cookie")
		.map(([, value]) => value.split(";")[0])
		.join("; ");
}

/** A GET of `path`. */
function get(path: string): Request {
	return new Request(`${ORIGIN}${path}`);
}

/** A form POST of `body` to the home action. */
function post(body: string): Request {
	return new Request(`${ORIGIN}/`, {
		method: "POST",
		headers: { "content-type": "application/x-www-form-urlencoded" },
		body: new URLSearchParams({ body }),
	});
}

test("the home page lists no notes and links to about", async () => {
	let router = await testRouter();
	let response = await router.fetch(get("/"));
	let html = await response.text();

	expect(response.status).toBe(200);
	expect(html).toContain("No notes yet.");
	expect(html).toContain('href="/about"');
	expect(html).toContain('action="/"');
	expect(html).toContain("<!DOCTYPE html>");
});

test("about is a second page", async () => {
	let router = await testRouter();
	let response = await router.fetch(get("/about"));
	let html = await response.text();

	expect(response.status).toBe(200);
	expect(html).toContain("another WebKit view");
	expect(html).toContain('href="/"');
});

test("posting a note redirects home and the next page shows it", async () => {
	let router = await testRouter();
	let posted = await router.fetch(post("Hello from the shell"));
	let location = posted.headers.get("location");

	expect(posted.status).toBe(303);
	expect(location).toBe(`${ORIGIN}/`);

	let page = await router.fetch(new Request(location ?? ORIGIN));
	let html = await page.text();

	expect(page.status).toBe(200);
	expect(html).toContain("Hello from the shell");
	expect(html).not.toContain("No notes yet.");
});

test("a blank note is refused and not recorded", async () => {
	let router = await testRouter();
	let posted = await router.fetch(post("   "));
	let html = await posted.text();

	expect(posted.status).toBe(400);
	expect(html).toContain("Write a note of up to 280 characters before adding it.");

	let page = await router.fetch(get("/"));
	expect(await page.text()).toContain("No notes yet.");
});

test("a refused note is put back in the field", async () => {
	let router = await testRouter();
	let posted = await router.fetch(post("x".repeat(281)));

	expect(posted.status).toBe(400);
	expect(await posted.text()).toContain(`${"x".repeat(281)}</textarea>`);
});

test("through the desktop bridge, a POST redirects with the session, which confirms the note once", async () => {
	let handle = serve(await testRouter());
	let body = btoa(new URLSearchParams({ body: "Confirmed" }).toString());
	let posted = await handle(
		"POST",
		`${PAGE_ORIGIN}/`,
		{ "content-type": "application/x-www-form-urlencoded" },
		body,
	);
	let confirmed = await handle("GET", `${PAGE_ORIGIN}/`, { cookie: cookies(posted) }, null);
	let again = await handle("GET", `${PAGE_ORIGIN}/`, { cookie: cookies(confirmed) }, null);

	expect(posted.status).toBe(303);
	expect(atob(confirmed.body)).toContain("Note added");
	expect(atob(again.body)).not.toContain("Note added");
	expect(atob(again.body)).toContain("Confirmed");
});

test("notes and sessions survive a new router over the same database and secret", async () => {
	let secret = createSessionSecret();
	let database = await openDatabase();
	let posted = await createWebRouter({ secret, database }).fetch(post("kept"));
	let cookie = posted.headers
		.getSetCookie()
		.map((line) => line.split(";")[0])
		.join("; ");

	let page = await createWebRouter({ secret, database }).fetch(
		new Request(`${ORIGIN}/`, { headers: { cookie } }),
	);
	let text = await page.text();
	expect(text).toContain("kept");
	expect(text).toContain("Note added");
});

test("a note stays in the database that recorded it", async () => {
	let first = await testRouter("first");
	let second = await testRouter("second");
	await first.fetch(post("only the first"));

	let page = await second.fetch(get("/"));
	expect(await page.text()).not.toContain("only the first");
});

test("an unknown address is a not-found page", async () => {
	let router = await testRouter();
	let response = await router.fetch(get("/missing"));
	let html = await response.text();

	expect(response.status).toBe(404);
	expect(html).toContain("That address is not part of this app.");
	expect(html).toContain("/missing");
	expect(html).toContain('href="/"');
});

test("the favicon request is empty", async () => {
	let router = await testRouter();
	let response = await router.fetch(get("/favicon.ico"));

	expect(response.status).toBe(204);
	expect(await response.text()).toBe("");
});

test("Copy puts the note on the clipboard and confirms it on the next page", async () => {
	let native = installNative({ "clipboard.write": { value: null } });
	let router = await testRouter();
	let added = await router.fetch(post("Copy me"));
	let cookie = added.headers.get("set-cookie")?.split(";")[0] ?? "";
	let copied = await router.fetch(
		new Request(`${ORIGIN}/copy`, {
			method: "POST",
			headers: { "content-type": "application/x-www-form-urlencoded", cookie },
			body: new URLSearchParams({ index: "0" }),
		}),
	);
	let cookieAfter = copied.headers.get("set-cookie")?.split(";")[0] ?? cookie;
	let home = await router.fetch(new Request(`${ORIGIN}/`, { headers: { cookie: cookieAfter } }));

	expect(copied.status).toBe(303);
	expect(native.calls).toContainEqual({
		module: "clipboard",
		method: "write",
		args: { text: "Copy me" },
	});
	expect(await home.text()).toContain("Copied to the clipboard");
});

test("Copy outside the app, or of a note that is not there, only redirects home", async () => {
	let router = await testRouter();
	let response = await router.fetch(
		new Request(`${ORIGIN}/copy`, {
			method: "POST",
			headers: { "content-type": "application/x-www-form-urlencoded" },
			body: new URLSearchParams({ index: "7" }),
		}),
	);

	expect(response.status).toBe(303);
	expect(response.headers.get("location")).toBe(`${ORIGIN}/`);
});

test("Settings opens the native Settings window and redirects home", async () => {
	let native = installNative({ "settings.open": { value: null } });
	let response = await (
		await testRouter()
	).fetch(new Request(`${ORIGIN}/settings`, { method: "POST" }));

	expect(response.status).toBe(303);
	expect(
		native.calls
			.filter((call) => call.module !== "sqlite")
			.map((call) => `${call.module}.${call.method}`),
	).toEqual(["crashes.setMetadata", "settings.open"]);
	expect(native.calls.find((call) => call.module === "crashes")?.args).toEqual({
		values: { route: { method: "POST", path: "/settings", params: {} } },
	});
});
