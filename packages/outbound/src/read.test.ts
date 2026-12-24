/**
 * Exercises the body readers on messages built in memory: the cap counted off the
 * stream, a `Content-Length` that lies in either direction, a stream that breaks off,
 * requests as well as responses, and `limitBody` erroring mid-stream.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { OutboundError } from "./error.js";
import { declaredLength, limitBody, readBytes, readText, release } from "./read.js";

/** A stream handing out each chunk in turn, recording whether it was cancelled. */
function chunked(chunks: string[]) {
	let state = { cancelled: false, pulled: 0 };
	let encoder = new TextEncoder();
	let stream = new ReadableStream<Uint8Array>({
		pull(controller) {
			let next = chunks[state.pulled++];
			if (next === undefined) controller.close();
			else controller.enqueue(encoder.encode(next));
		},
		cancel() {
			state.cancelled = true;
		},
	});
	return { stream, state };
}

describe("readText", () => {
	test("reads a body under the cap and counts its bytes", async () => {
		let result = await readText(new Response("héllo"), { maxBytes: 100 });
		expect(isSuccess(result) && result.data).toEqual({ text: "héllo", bytes: 6 });
	});

	test("decodes a character split across chunks", async () => {
		let bytes = new TextEncoder().encode("é");
		let stream = new ReadableStream<Uint8Array>({
			start(controller) {
				controller.enqueue(bytes.slice(0, 1));
				controller.enqueue(bytes.slice(1));
				controller.close();
			},
		});

		let result = await readText(new Response(stream), { maxBytes: 10 });

		expect(isSuccess(result) && result.data.text).toBe("é");
	});

	test("reads an empty body as empty text", async () => {
		let result = await readText(new Response(null), { maxBytes: 10 });
		expect(isSuccess(result) && result.data).toEqual({ text: "", bytes: 0 });
	});

	test("refuses a declared length over the cap before reading", async () => {
		let { stream, state } = chunked(["x"]);
		let response = new Response(stream, { headers: { "content-length": "4096" } });

		let result = await readText(response, { maxBytes: 16 });

		expect(isFailure(result) && result.error.code).toBe("too-large");
		expect(state.pulled).toBeLessThanOrEqual(1);
		await Promise.resolve();
		expect(state.cancelled).toBe(true);
	});

	test("refuses a body that lies about its length at the byte past the cap", async () => {
		let { stream, state } = chunked(["0123456789", "0123456789", "0123456789"]);
		let response = new Response(stream, { headers: { "content-length": "10" } });

		let result = await readText(response, { maxBytes: 15 });

		expect(isFailure(result) && result.error.code).toBe("too-large");
		expect(state.pulled).toBeLessThan(4);
		await Promise.resolve();
		expect(state.cancelled).toBe(true);
	});

	test("reports a stream that breaks off as a network failure", async () => {
		let stream = new ReadableStream<Uint8Array>({
			pull(controller) {
				controller.error(new Error("connection reset"));
			},
		});

		let result = await readText(new Response(stream), { maxBytes: 100 });

		expect(isFailure(result) && result.error.code).toBe("network");
		expect(isFailure(result) && result.error.retryable).toBe(true);
	});

	test("names the URL a request carries", async () => {
		let request = new Request("https://example.com/hook", { method: "POST", body: "x".repeat(32) });

		let result = await readText(request, { maxBytes: 8 });

		expect(isFailure(result) && result.error.url).toBe("https://example.com/hook");
	});
});

describe("readBytes", () => {
	test("keeps the bytes exactly as they arrived", async () => {
		let request = new Request("https://example.com/", {
			method: "POST",
			body: new Uint8Array([0, 255, 1, 254]),
		});

		let result = await readBytes(request, { maxBytes: 4 });

		expect(isSuccess(result) && [...result.data.data]).toEqual([0, 255, 1, 254]);
		expect(isSuccess(result) && result.data.bytes).toBe(4);
	});

	test("refuses a body one byte past the cap", async () => {
		let result = await readBytes(new Response(new Uint8Array(5)), { maxBytes: 4 });
		expect(isFailure(result) && result.error.code).toBe("too-large");
	});
});

describe("limitBody", () => {
	test("keeps the status and headers and passes a body under the cap", async () => {
		let response = new Response("hello", {
			status: 203,
			headers: { "content-type": "image/png" },
		});

		let limited = limitBody(response, { maxBytes: 10 });

		expect(limited.status).toBe(203);
		expect(limited.headers.get("content-type")).toBe("image/png");
		expect(limited.url).toBe(response.url);
		expect(await limited.text()).toBe("hello");
	});

	test("errors mid-stream at the chunk past the cap", async () => {
		let { stream } = chunked(["aaaa", "bbbb", "cccc"]);
		let limited = limitBody(new Response(stream), { maxBytes: 6 });

		let reader = limited.body!.getReader();
		let first = await reader.read();
		let error = await reader.read().then(
			() => null,
			(reason: unknown) => reason,
		);

		expect(new TextDecoder().decode(first.value)).toBe("aaaa");
		expect(error).toBeInstanceOf(OutboundError);
		expect((error as OutboundError).code).toBe("too-large");
	});

	test("errors before forwarding a body that declares more than the cap", async () => {
		let response = new Response("x".repeat(64), { headers: { "content-length": "64" } });

		let limited = limitBody(response, { maxBytes: 16 });
		let result = await readText(limited, { maxBytes: 1024 });

		expect(isFailure(result) && result.error.code).toBe("too-large");
	});

	test("answers a response without a body as it is", () => {
		let response = new Response(null, { status: 204 });
		expect(limitBody(response, { maxBytes: 1 })).toBe(response);
	});
});

describe("limitBody on a request", () => {
	/** A `POST` whose body arrives in the chunks given, with no declared length. */
	function post(stream: ReadableStream<Uint8Array>, init: RequestInit = {}): Request {
		return new Request("https://example.com/upload", {
			method: "POST",
			body: stream,
			duplex: "half",
			...init,
		} as RequestInit);
	}

	test("keeps the method, URL and headers and passes a body of exactly the cap", async () => {
		let { stream } = chunked(["aaaa", "bbbb"]);

		let limited = limitBody(post(stream, { headers: { "x-kind": "test" } }), { maxBytes: 8 });

		expect(limited.method).toBe("POST");
		expect(limited.url).toBe("https://example.com/upload");
		expect(limited.headers.get("x-kind")).toBe("test");
		expect(await limited.text()).toBe("aaaabbbb");
	});

	test("errors past the cap, tells the caller and stops the source", async () => {
		let { stream, state } = chunked(["aaaa", "bbbb", "cccc", "dddd", "eeee"]);
		let told: OutboundError[] = [];

		let limited = limitBody(post(stream), { maxBytes: 6, onTooLarge: (error) => told.push(error) });
		let error = await limited.text().then(
			() => null,
			(reason: unknown) => reason,
		);

		expect(error).toBeInstanceOf(OutboundError);
		expect(told).toEqual([error]);
		expect(state.cancelled).toBe(true);
	});

	test("follows the original request's signal", () => {
		let { stream } = chunked(["a"]);
		let controller = new AbortController();

		let limited = limitBody(post(stream, { signal: controller.signal }), { maxBytes: 8 });
		controller.abort();

		expect(limited.signal.aborted).toBe(true);
	});

	test("answers a request without a body as it is", () => {
		let request = new Request("https://example.com/");
		expect(limitBody(request, { maxBytes: 1 })).toBe(request);
	});
});

describe("declaredLength", () => {
	test("reads a number and ignores a missing or malformed header", () => {
		let declaring = (value: string) => new Response(null, { headers: { "content-length": value } });

		expect(declaredLength(declaring("42"))).toBe(42);
		expect(declaredLength(declaring("lots"))).toBeUndefined();
		expect(declaredLength(new Response(null))).toBeUndefined();
	});
});

describe("release", () => {
	test("cancels a body and ignores a missing one", async () => {
		let { stream, state } = chunked(["x"]);

		release(stream);
		release(null);
		await Promise.resolve();

		expect(state.cancelled).toBe(true);
	});
});
