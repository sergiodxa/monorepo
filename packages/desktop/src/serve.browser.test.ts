/**
 * The cookie round trip in a real browser, where a script-made `Request` drops
 * `Cookie` and a script-made `Response` drops `Set-Cookie`. Both would pass in Node,
 * so this runs where the hidden view's rules apply.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRouter } from "remix/router";
import { expect, test } from "vitest";

import { serve } from "./serve.js";

/** The UTF-8 text of a base64 body. */
function decode(value: string): string {
	let binary = atob(value);
	let bytes = new Uint8Array(binary.length);
	for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
	return new TextDecoder().decode(bytes);
}

test("a cookie set by the router comes back on the next request", async () => {
	let router = createRouter();
	router.get("/login", () => {
		let response = new Response("ok");
		response.headers.append("set-cookie", "session=abc; Path=/");
		return response;
	});
	router.get("/me", ({ request }) => new Response(request.headers.get("cookie") ?? "none"));
	let handle = serve(router);

	await handle("GET", "app://local/login", {}, null);
	let me = await handle("GET", "app://local/me", {}, null);

	expect(decode(me.body)).toBe("session=abc");
});

test("a response keeps the content type the browser gives a string body", () => {
	serve(createRouter());

	expect(new Response("hi").headers.get("content-type")).toBe("text/plain;charset=UTF-8");
});
