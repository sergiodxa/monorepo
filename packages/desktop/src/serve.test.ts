/**
 * The handler Swift calls, driven with what Swift sends: a base64 body in, a status,
 * header pairs and a base64 body out. Covers the origin rewrite, redirects as pages,
 * and the cookie jar standing in for WebKit's.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRedirectResponse } from "remix/response/redirect";
import { createRouter } from "remix/router";
import { afterEach, expect, test } from "vitest";

import type { BridgeResult } from "./bridge.js";

import { HANDLER_GLOBAL, serve } from "./serve.js";
import { createMemoryStorage } from "./storage.js";

/** Standard base64 of a UTF-8 string, matching the host's encoding of a body. */
function encode(value: string): string {
	let binary = "";
	for (let byte of new TextEncoder().encode(value)) binary += String.fromCharCode(byte);
	return btoa(binary);
}

/** The UTF-8 text of a base64 body. */
function decode(value: string): string {
	let binary = atob(value);
	let bytes = new Uint8Array(binary.length);
	for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
	return new TextDecoder().decode(bytes);
}

/** The URL a redirect page replaces itself with, read back from its script. */
function redirectTarget(result: BridgeResult): string {
	let match = /location\.replace\((.*?)\)<\/script>/.exec(decode(result.body));
	if (!match?.[1]) throw new Error("The response is not a redirect page.");
	let target: unknown = JSON.parse(match[1]);
	if (typeof target !== "string") throw new Error("The redirect target is not a string.");
	return target;
}

/** A router that echoes what it was asked, redirects, and sets and reads cookies. */
function echoRouter() {
	let router = createRouter();
	router.get("/echo", ({ request }) =>
		Response.json({ url: request.url, cookie: request.headers.get("cookie") }),
	);
	router.post("/echo", async ({ request }) => new Response(await request.text()));
	router.post("/go", ({ request }) =>
		createRedirectResponse(new URL("/echo", request.url), { status: 303 }),
	);
	router.get("/login", () => {
		let headers = new Headers();
		headers.append("set-cookie", "session=abc; Path=/; HttpOnly");
		headers.append("set-cookie", "theme=dark; Path=/; Max-Age=3600");
		return new Response("ok", { headers });
	});
	return router;
}

afterEach(() => {
	Reflect.deleteProperty(globalThis, HANDLER_GLOBAL);
});

test("serve installs the handler Swift looks up on globalThis", () => {
	let handle = serve(echoRouter());

	expect(Reflect.get(globalThis, HANDLER_GLOBAL)).toBe(handle);
});

test("an app:// request reaches the router as https://local", async () => {
	let handle = serve(echoRouter());
	let result = await handle("GET", "app://local/echo?q=1", {}, null);

	expect(result.status).toBe(200);
	expect(JSON.parse(decode(result.body))).toMatchObject({ url: "https://local/echo?q=1" });
});

test("a base64 body reaches the router byte for byte", async () => {
	let handle = serve(echoRouter());
	let result = await handle("POST", "app://local/echo", {}, encode("héllo ✓"));

	expect(decode(result.body)).toBe("héllo ✓");
});

test("a redirect becomes a blank page that replaces itself on app://", async () => {
	let handle = serve(echoRouter());
	let result = await handle("POST", "app://local/go", {}, null);

	expect(result.status).toBe(200);
	expect(redirectTarget(result)).toBe("app://local/echo");
	expect(result.headers).toContainEqual(["Content-Type", "text/html; charset=utf-8"]);
});

test("a redirect keeps its query string and quotes, and paints no text", async () => {
	let target = `https://local/search?a=1&b=2&q="</script>`;
	let handle = serve({
		async fetch() {
			return new Response(null, { status: 303, headers: { location: target } });
		},
	});
	let result = await handle("POST", "app://local/", {}, null);
	let html = decode(result.body);

	expect(redirectTarget(result)).toBe(`app://local/search?a=1&b=2&q="</script>`);
	expect(html.match(/<\/script>/g)).toHaveLength(1);
	expect(html).toContain('href="app://local/search?a=1&amp;b=2&amp;q=&quot;&lt;/script&gt;"');
	expect(html.replace(/<noscript>.*<\/noscript>/, "")).not.toContain("Continue");
});

test("cookies a response sets are sent with the next request, and never reach the window", async () => {
	let handle = serve(echoRouter());
	let login = await handle("GET", "app://local/login", {}, null);
	let echo = await handle("GET", "app://local/echo", {}, null);

	expect(login.headers.some(([name]) => name.toLowerCase() === "set-cookie")).toBe(false);
	expect(JSON.parse(decode(echo.body))).toMatchObject({ cookie: "session=abc; theme=dark" });
});

test("a Cookie header from the window is replaced by the jar's", async () => {
	let handle = serve(echoRouter());
	let echo = await handle("GET", "app://local/echo", { Cookie: "forged=1" }, null);

	expect(JSON.parse(decode(echo.body))).toMatchObject({ cookie: null });
});

test("cookies with an expiry outlive the handler when it is given storage", async () => {
	let storage = createMemoryStorage();
	await serve(echoRouter(), { storage })("GET", "app://local/login", {}, null);
	let echo = await serve(echoRouter(), { storage })("GET", "app://local/echo", {}, null);

	expect(JSON.parse(decode(echo.body))).toMatchObject({ cookie: "theme=dark" });
});
