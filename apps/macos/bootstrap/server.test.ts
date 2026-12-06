/**
 * The bridge the host speaks: a form body arrives as base64 and comes back as
 * the page that lists the note. This is the contract `callAsyncJavaScript` can
 * carry, which is JSON rather than a `Request`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { createWebRouter } from "~/app/initializers/router";

import type { HandleResult } from "./server";

import { createHandler } from "./server";

/** The origin the tests address. */
const ORIGIN = "https://desktop.test";

/** Standard base64 of a UTF-8 string, matching the host's encoding of a small body. */
function encode(value: string): string {
	let bytes = new TextEncoder().encode(value);
	let binary = "";
	for (let byte of bytes) binary += String.fromCharCode(byte);
	return btoa(binary);
}

/** The UTF-8 text of a base64 body. */
function decode(value: string): string {
	let binary = atob(value);
	let bytes = new Uint8Array(binary.length);
	for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
	return new TextDecoder().decode(bytes);
}

/** The URL a redirect document replaces itself with, read back from its script. */
function redirectTarget(result: HandleResult): string {
	let match = /location\.replace\((.*?)\)<\/script>/.exec(decode(result.body));
	if (!match?.[1]) throw new Error("The response is not a redirect document.");
	let target: unknown = JSON.parse(match[1]);
	if (typeof target !== "string") throw new Error("The redirect target is not a string.");
	return target;
}

test("an app:// request is answered, and the redirect stays on app://", async () => {
	let handle = createHandler(createWebRouter());
	let home = await handle("GET", "app://local/", {}, null);

	expect(home.status).toBe(200);
	expect(decode(home.body)).toContain("No notes yet.");

	let posted = await handle(
		"POST",
		"app://local/",
		{ "content-type": "application/x-www-form-urlencoded" },
		encode(new URLSearchParams({ body: "Hello from the window" }).toString()),
	);
	let location = redirectTarget(posted);

	expect(posted.status).toBe(200);
	expect(location).toBe("app://local/");

	let page = await handle("GET", location, {}, null);
	expect(decode(page.body)).toContain("Hello from the window");
});

test("a base64 form body round-trips through the action", async () => {
	let handle = createHandler(createWebRouter());
	let posted = await handle(
		"POST",
		`${ORIGIN}/`,
		{ "content-type": "application/x-www-form-urlencoded" },
		encode(new URLSearchParams({ body: "Hello from the bridge" }).toString()),
	);
	let location = redirectTarget(posted);

	expect(location).toBe(`${ORIGIN}/`);

	let page = await handle("GET", location, {}, null);
	expect(page.status).toBe(200);
	expect(decode(page.body)).toContain("Hello from the bridge");
});

test("a redirect keeps its query string and quotes, and paints no text", async () => {
	let target = `https://local/search?a=1&b=2&q="</script>`;
	let handle = createHandler({
		async fetch() {
			return new Response(null, { status: 303, headers: { location: target } });
		},
	});
	let result = await handle("POST", "app://local/", {}, null);
	let html = decode(result.body);

	expect(result.status).toBe(200);
	expect(redirectTarget(result)).toBe(`app://local/search?a=1&b=2&q="</script>`);
	expect(html).not.toContain("&amp;b=2&q");
	expect(html.match(/<\/script>/g)).toHaveLength(1);
	expect(html).toContain('href="app://local/search?a=1&amp;b=2&amp;q=&quot;&lt;/script&gt;"');
	expect(html.replace(/<noscript>.*<\/noscript>/, "")).not.toContain("Continue");
});
