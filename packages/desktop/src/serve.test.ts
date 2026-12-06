/**
 * The handler Swift calls, driven with what Swift sends: a base64 body in, a status,
 * header pairs and a base64 body out. Covers the origin rewrite, redirects as pages
 * for documents and followed for `fetch()`, and the cookie jar standing in for WebKit's.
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

/** The headers WebKit sends with a document load on a custom scheme. */
const DOCUMENT_HEADERS = {
	Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
	"Upgrade-Insecure-Requests": "1",
};

/** The headers the Remix client sends when it loads a frame with `fetch()`. */
const FRAME_HEADERS = { Accept: "text/html", "X-Remix-Frame": "true" };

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
	router.post("/keep", () => createRedirectResponse("/echo", { status: 307 }));
	router.get("/away", () => createRedirectResponse("https://example.com/"));
	router.post("/sign-in", () => {
		let response = createRedirectResponse("/echo?from=sign-in", { status: 303 });
		response.headers.append("set-cookie", "session=xyz; Path=/");
		return response;
	});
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
	let result = await handle("POST", "app://local/go", DOCUMENT_HEADERS, null);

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
	let result = await handle("POST", "app://local/", DOCUMENT_HEADERS, null);
	let html = decode(result.body);

	expect(redirectTarget(result)).toBe(`app://local/search?a=1&b=2&q="</script>`);
	expect(html.match(/<\/script>/g)).toHaveLength(1);
	expect(html).toContain('href="app://local/search?a=1&amp;b=2&amp;q=&quot;&lt;/script&gt;"');
	expect(html.replace(/<noscript>.*<\/noscript>/, "")).not.toContain("Continue");
});

test("a fetch() redirect is followed with a GET and names where it landed", async () => {
	let handle = serve(echoRouter());
	let result = await handle("POST", "app://local/go", FRAME_HEADERS, encode("note=hi"));

	expect(result.status).toBe(200);
	expect(JSON.parse(decode(result.body))).toMatchObject({ url: "https://local/echo" });
	expect(result.headers).toContainEqual(["X-Desktop-Location", "/echo"]);
});

test("a followed redirect carries the cookie it set and keeps its query", async () => {
	let handle = serve(echoRouter());
	let result = await handle("POST", "app://local/sign-in", { Accept: "*/*" }, null);

	expect(JSON.parse(decode(result.body))).toMatchObject({
		url: "https://local/echo?from=sign-in",
		cookie: "session=xyz",
	});
	expect(result.headers).toContainEqual(["X-Desktop-Location", "/echo?from=sign-in"]);
});

test("a 307 repeats the method and body", async () => {
	let handle = serve(echoRouter());
	let result = await handle("POST", "app://local/keep", FRAME_HEADERS, encode("same body"));

	expect(decode(result.body)).toBe("same body");
});

test("a fetch() that is not redirected names no location", async () => {
	let handle = serve(echoRouter());
	let result = await handle("GET", "app://local/echo", FRAME_HEADERS, null);

	expect(result.headers.some(([name]) => name === "X-Desktop-Location")).toBe(false);
});

test("a redirect loop ends after five hops", async () => {
	let calls = 0;
	let handle = serve({
		async fetch() {
			calls += 1;
			return new Response(null, { status: 302, headers: { location: "/loop" } });
		},
	});
	let result = await handle("GET", "app://local/loop", {}, null);

	expect(result.status).toBe(508);
	expect(calls).toBe(6);
});

test("a fetch() redirect to another origin reaches the window unfollowed", async () => {
	let handle = serve(echoRouter());
	let result = await handle("GET", "app://local/away", FRAME_HEADERS, null);

	expect(redirectTarget(result)).toBe("https://example.com/");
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
