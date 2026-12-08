/**
 * The handler Swift calls, driven with what Swift sends: the page's URL and headers and a
 * base64 body in, a status, header pairs and a base64 body out. Redirects and cookies go
 * back untouched, for WebKit to follow and store.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRouter } from "@remix-run/fetch-router";
import { createRedirectResponse } from "@remix-run/response/redirect";
import { afterEach, expect, test } from "vitest";

import { call } from "./macos/call.js";
import { HANDLER_GLOBAL, serve } from "./serve.js";
import { stubNative } from "./test.js";

/** The origin the loopback server gives every page. */
const ORIGIN = "http://127.0.0.1:52001";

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

/** A router that echoes what it was asked, redirects, and sets cookies. */
function echoRouter() {
	let router = createRouter();
	router.get("/echo", ({ request }) =>
		Response.json({
			url: request.url,
			cookie: request.headers.get("cookie"),
			host: request.headers.get("host"),
			socket: request.headers.get("x-desktop-socket"),
		}),
	);
	router.post("/echo", async ({ request }) => new Response(await request.text()));
	router.post("/go", ({ request }) =>
		createRedirectResponse(new URL("/echo?from=go", request.url), { status: 303 }),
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

test("a request reaches the router with the page's own URL and cookies", async () => {
	let handle = serve(echoRouter());
	let result = await handle(
		"GET",
		`${ORIGIN}/echo?q=1`,
		{ cookie: "session=abc", host: "127.0.0.1:52001" },
		null,
	);

	expect(result.status).toBe(200);
	expect(JSON.parse(decode(result.body))).toEqual({
		url: `${ORIGIN}/echo?q=1`,
		cookie: "session=abc",
		host: null,
		socket: null,
	});
});

test("a base64 body reaches the router byte for byte", async () => {
	let handle = serve(echoRouter());
	let result = await handle("POST", `${ORIGIN}/echo`, {}, encode("héllo ✓"));

	expect(decode(result.body)).toBe("héllo ✓");
});

test("a redirect goes back as it is, for WebKit to follow", async () => {
	let handle = serve(echoRouter());
	let result = await handle("POST", `${ORIGIN}/go`, {}, encode("note=hi"));

	expect(result.status).toBe(303);
	expect(result.headers).toContainEqual(["location", `${ORIGIN}/echo?from=go`]);
});

test("each cookie a response sets reaches Swift as its own header", async () => {
	let handle = serve(echoRouter());
	let result = await handle("GET", `${ORIGIN}/login`, {}, null);
	let cookies = result.headers.filter(([name]) => name === "set-cookie").map(([, value]) => value);

	expect(cookies).toEqual(["session=abc; Path=/; HttpOnly", "theme=dark; Path=/; Max-Age=3600"]);
});

test("a page cannot name a socket on an ordinary request", async () => {
	let handle = serve(echoRouter());
	let result = await handle("GET", `${ORIGIN}/echo`, { "X-Desktop-Socket": "1" }, null);

	expect(JSON.parse(decode(result.body))).toMatchObject({ socket: null });
});

test("a native call made while handling a request names the page view that sent it", async () => {
	let native = stubNative({ "navigation.dismiss": {} });
	let router = createRouter();
	router.post("/save", async ({ request }) => {
		await request.text();
		await call("navigation", "dismiss", { value: true });
		return Response.json({ view: request.headers.get("x-sdxc-view") });
	});
	let handle = serve(router);
	let result = await handle("POST", `${ORIGIN}/save`, { "x-sdxc-view": "v7" }, encode("a=1"));
	native.restore();

	expect(JSON.parse(decode(result.body))).toEqual({ view: null });
	expect(native.calls).toEqual([
		{ module: "navigation", method: "dismiss", args: { value: true }, view: "v7" },
	]);
});
