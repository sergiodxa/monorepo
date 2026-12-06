/**
 * The cookie round trip and streamed bodies in a real browser, where a script-made
 * `Request` drops `Cookie`, a `Response` drops `Set-Cookie`, and every body is a
 * stream. Node would pass all of it, so this runs where the hidden view's rules apply.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRouter } from "remix/router";
import { expect, test, vi } from "vitest";

import { serve } from "./serve.js";
import { stubNative } from "./test.js";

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

test("a string body answers whole, and a body written over time streams", async () => {
	let native = stubNative({ "stream.chunk": { value: null }, "stream.end": { value: null } });
	let router = createRouter();
	router.get("/page", () => new Response("<h1>whole</h1>"));
	router.get("/events", () => {
		let encoder = new TextEncoder();
		let body = new ReadableStream<Uint8Array>({
			async start(controller) {
				for (let count of [1, 2, 3]) {
					controller.enqueue(encoder.encode(`data: ${count}\n\n`));
					await new Promise((resolve) => setTimeout(resolve, 10));
				}
				controller.close();
			},
		});
		return new Response(body, { headers: { "content-type": "text/event-stream" } });
	});
	let handle = serve(router);

	let page = await handle("GET", "app://local/page", {}, null, 1);
	let events = await handle("GET", "app://local/events", {}, null, 2);

	expect(page.stream).toBeUndefined();
	expect(decode(page.body)).toBe("<h1>whole</h1>");
	expect(events.stream).toBe(2);
	expect(decode(events.body)).toBe("data: 1\n\n");
	await vi.waitFor(() => expect(native.calls.at(-1)?.method).toBe("end"));
	expect(
		native.calls.map((message) =>
			decode(typeof message.args.body === "string" ? message.args.body : ""),
		),
	).toEqual(["data: 2\n\n", "data: 3\n\n", ""]);
	native.restore();
});
