/**
 * Runs `bodyLimit()` inside workerd, whose streams and `Request` constructor are its own: the
 * capped request has to be readable there, clone there, and keep the `cf` object an app reads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRouter } from "@remix-run/fetch-router";
import { describe, expect, test } from "vitest";

import { bodyLimit } from "./body-limit.js";

/** A `POST` with no declared length, streaming its body in one chunk. */
function streamed(body: string, path = "/echo"): Request {
	let stream = new ReadableStream<Uint8Array>({
		start(controller) {
			controller.enqueue(new TextEncoder().encode(body));
			controller.close();
		},
	});
	return new Request(`https://example.com${path}`, {
		method: "POST",
		body: stream,
		cf: { country: "PE" },
	} as RequestInit);
}

/**
 * Reads a body chunk by chunk. workerd reports an extra unhandled rejection when `text()` meets
 * a scripted stream that errors, even with the failure caught, and Vitest fails the run on it.
 */
async function drain(request: Request): Promise<void> {
	let reader = request.body!.getReader();
	while (!(await reader.read()).done);
}

/** A router reading a clone and then the request itself, as a guard and its handler do. */
function createTestRouter() {
	let router = createRouter({ middleware: [bodyLimit({ maxBytes: 8 })] });
	router.post("/echo", async (context) => {
		let peeked = await context.request.clone().text();
		let body = await context.request.text();
		let { cf } = context.request as Request & { cf?: { country?: string } };
		return Response.json({ peeked, body, country: cf?.country });
	});
	router.post("/swallow", async (context) => {
		await drain(context.request).catch(() => undefined);
		return new Response("fine");
	});
	router.post("/throw", async (context) => {
		await drain(context.request);
		return new Response("fine");
	});
	router.post("/ignore", () => new Response("fine"));
	return router;
}

describe("bodyLimit on workerd", () => {
	test("passes a streamed body of exactly the limit with the request's metadata", async () => {
		let response = await createTestRouter().fetch(streamed("aaaabbbb"));
		expect(await response.json()).toEqual({
			peeked: "aaaabbbb",
			body: "aaaabbbb",
			country: "PE",
		});
	});

	test("refuses a streamed body over the limit, even when the handler swallows it", async () => {
		let router = createTestRouter();
		expect((await router.fetch(streamed("a".repeat(9), "/throw"))).status).toBe(413);

		expect((await router.fetch(streamed("a".repeat(9), "/swallow"))).status).toBe(413);
	});

	test("leaves a handler that never reads the body alone", async () => {
		let response = await createTestRouter().fetch(streamed("a".repeat(9), "/ignore"));
		expect(await response.text()).toBe("fine");
	});
});
