/**
 * Streamed response bodies through the handler Swift calls: a complete body still costs
 * one round trip, a body still being written answers its head first and pumps the rest
 * as `stream` calls, and WebKit stopping the request cancels the body at its source.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRouter } from "remix/router";
import { afterEach, expect, test, vi } from "vitest";

import type { NativeStub, NativeStubs } from "./test.js";

import { HANDLER_GLOBAL, serve } from "./serve.js";
import { stubNative } from "./test.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

/** The headers the Remix client sends when it loads a frame with `fetch()`. */
const FRAME_HEADERS = { Accept: "text/html", "X-Remix-Frame": "true" };

afterEach(() => {
	STUB.native?.restore();
	Reflect.deleteProperty(globalThis, HANDLER_GLOBAL);
});

/** The UTF-8 text of a base64 body. */
function decode(value: string): string {
	let binary = atob(value);
	let bytes = new Uint8Array(binary.length);
	for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
	return new TextDecoder().decode(bytes);
}

/** Answers every `stream` call the way the host does for a window still reading. */
function stubStreams(overrides: NativeStubs = {}): NativeStub {
	let native = stubNative({
		"stream.chunk": { value: null },
		"stream.end": { value: null },
		"stream.fail": { value: null },
		...overrides,
	});
	STUB.native = native;
	return native;
}

/** A body the test writes to, and whether its reader cancelled it. */
function controlledBody() {
	let state = { cancelled: false };
	let encoder = new TextEncoder();
	let writer: ReadableStreamDefaultController<Uint8Array> | undefined;
	let body = new ReadableStream<Uint8Array>({
		start(controller) {
			writer = controller;
		},
		cancel() {
			state.cancelled = true;
		},
	});
	return {
		body,
		state,
		write(text: string) {
			writer?.enqueue(encoder.encode(text));
		},
		end() {
			writer?.close();
		},
		fail(message: string) {
			writer?.error(new Error(message));
		},
	};
}

/** The text of every chunk Swift received, in order. */
function chunks(native: NativeStub): string[] {
	return native.calls
		.filter((message) => message.module === "stream" && message.method === "chunk")
		.map((message) => decode(String(message.args.body)));
}

/** The `stream` methods called, in order. */
function methods(native: NativeStub): string[] {
	return native.calls
		.filter((message) => message.module === "stream")
		.map((message) => message.method);
}

test("a complete body answers in one round trip even with a stream id", async () => {
	let native = stubStreams();
	let handle = serve({ fetch: async () => new Response("whole") });
	let result = await handle("GET", "app://local/", {}, null, 1);

	expect(decode(result.body)).toBe("whole");
	expect(result.stream).toBeUndefined();
	expect(native.calls).toEqual([]);
});

test("a body still being written answers its head, then streams each chunk", async () => {
	let native = stubStreams();
	let source = controlledBody();
	source.write("data: one\n\n");
	let handle = serve({
		fetch: async () =>
			new Response(source.body, { headers: { "content-type": "text/event-stream" } }),
	});
	let result = await handle("GET", "app://local/events", {}, null, 7);

	expect(result.stream).toBe(7);
	expect(decode(result.body)).toBe("data: one\n\n");
	expect(result.headers).toContainEqual(["Content-Type", "text/event-stream"]);

	source.write("data: two\n\n");
	await vi.waitFor(() => expect(chunks(native)).toEqual(["data: two\n\n"]));
	source.write("data: three\n\n");
	source.end();
	await vi.waitFor(() => expect(methods(native)).toEqual(["chunk", "chunk", "end"]));
	expect(chunks(native)).toEqual(["data: two\n\n", "data: three\n\n"]);
	expect(native.calls.every((message) => message.args.id === 7)).toBe(true);
});

test("cancelling a stream cancels the body at its source", async () => {
	stubStreams();
	let source = controlledBody();
	let handle = serve({ fetch: async () => new Response(source.body) });
	let result = await handle("GET", "app://local/events", {}, null, 3);

	expect(result.stream).toBe(3);
	handle.cancel(3);
	await vi.waitFor(() => expect(source.state.cancelled).toBe(true));
});

test("a cancellation that arrives while the router answers ends the body as it starts", async () => {
	stubStreams();
	let source = controlledBody();
	let handle = serve({
		async fetch() {
			handle.cancel(4);
			return new Response(source.body);
		},
	});
	await handle("GET", "app://local/events", {}, null, 4);

	expect(source.state.cancelled).toBe(true);
});

test("a chunk the window no longer reads cancels the body", async () => {
	stubStreams({ "stream.chunk": { error: { code: "closed" } } });
	let source = controlledBody();
	let handle = serve({ fetch: async () => new Response(source.body) });
	await handle("GET", "app://local/events", {}, null, 5);

	source.write("late");
	await vi.waitFor(() => expect(source.state.cancelled).toBe(true));
});

test("a body that fails mid-stream fails the request in Swift", async () => {
	let native = stubStreams();
	let source = controlledBody();
	let handle = serve({ fetch: async () => new Response(source.body) });
	await handle("GET", "app://local/events", {}, null, 6);

	source.fail("disk gone");
	await vi.waitFor(() =>
		expect(native.calls.at(-1)).toEqual({
			module: "stream",
			method: "fail",
			args: { id: 6, message: "disk gone" },
		}),
	);
});

test("a followed fetch() redirect streams the page it landed on and names it", async () => {
	stubStreams();
	let source = controlledBody();
	let router = createRouter();
	router.post("/go", () => new Response(null, { status: 303, headers: { location: "/feed" } }));
	router.get("/feed", () => new Response(source.body));
	let handle = serve(router);
	let result = await handle("POST", "app://local/go", FRAME_HEADERS, null, 8);

	expect(result.stream).toBe(8);
	expect(result.headers).toContainEqual(["X-Desktop-Location", "/feed"]);
	source.end();
});

test("without a stream id a streaming body is sent whole", async () => {
	let native = stubStreams();
	let source = controlledBody();
	source.write("a");
	let handle = serve({ fetch: async () => new Response(source.body) });
	let pending = handle("GET", "app://local/", {}, null);
	setTimeout(() => {
		source.write("b");
		source.end();
	}, 5);
	let result = await pending;

	expect(decode(result.body)).toBe("ab");
	expect(result.stream).toBeUndefined();
	expect(native.calls).toEqual([]);
});
