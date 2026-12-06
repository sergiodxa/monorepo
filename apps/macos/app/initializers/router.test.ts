/**
 * The routes the window serves: a home page, a second page, a form that records
 * a note and comes back, and a refusal when the note is blank.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { createWebRouter } from "~/app/initializers/router";

/** The origin the tests address the router with. The window uses `app://local` instead. */
const ORIGIN = "https://desktop.test";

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
	let router = createWebRouter();
	let response = await router.fetch(get("/"));
	let html = await response.text();

	expect(response.status).toBe(200);
	expect(html).toContain("No notes yet.");
	expect(html).toContain('href="/about"');
	expect(html).toContain('action="/"');
	expect(html).toContain("<!DOCTYPE html>");
});

test("about is a second page", async () => {
	let router = createWebRouter();
	let response = await router.fetch(get("/about"));
	let html = await response.text();

	expect(response.status).toBe(200);
	expect(html).toContain("another WebKit view");
	expect(html).toContain('href="/"');
});

test("posting a note redirects home and the next page shows it", async () => {
	let router = createWebRouter();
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
	let router = createWebRouter();
	let posted = await router.fetch(post("   "));
	let html = await posted.text();

	expect(posted.status).toBe(400);
	expect(html).toContain("Write a note before adding it.");

	let page = await router.fetch(get("/"));
	expect(await page.text()).toContain("No notes yet.");
});

test("a note stays in the store that recorded it", async () => {
	let first = createWebRouter();
	let second = createWebRouter();
	await first.fetch(post("only the first"));

	let page = await second.fetch(get("/"));
	expect(await page.text()).not.toContain("only the first");
});

test("an unknown address is a not-found page", async () => {
	let router = createWebRouter();
	let response = await router.fetch(get("/missing"));
	let html = await response.text();

	expect(response.status).toBe(404);
	expect(html).toContain("That address is not part of this app.");
	expect(html).toContain("/missing");
	expect(html).toContain('href="/"');
});

test("the favicon request is empty", async () => {
	let router = createWebRouter();
	let response = await router.fetch(get("/favicon.ico"));

	expect(response.status).toBe(204);
	expect(await response.text()).toBe("");
});
