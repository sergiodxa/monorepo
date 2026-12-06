/**
 * Tests for the net wrappers: sockets, servers and UDP ports are objects read with
 * `for await`, a `signal` cancels a pending connect and closes what it opened, bytes cross
 * as base64, and every listener stops once its socket closes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, expectTypeOf, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import * as net from "./net.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

/** The id the wrapper gave the call at `index`, which every event for that socket carries. */
function idOf(index: number): string {
	let id = STUB.native?.calls[index]?.args.id;
	if (typeof id !== "string") throw new Error(`Call ${index} carried no id.`);
	return id;
}

/** Lets queued event listeners and settled calls run. */
async function flush(): Promise<void> {
	for (let turn = 0; turn < 5; turn++) await Promise.resolve();
}

describe("connect", () => {
	test("sends the options with its own id and answers a socket at the remote", async () => {
		STUB.native = stubNative({
			"net.connect": { value: { remote: { host: "127.0.0.1", port: 6379 } } },
		});
		let result = await net.connect({ host: "localhost", port: 6379, tls: true });

		expect(isSuccess(result) && result.data.remote).toEqual({ host: "127.0.0.1", port: 6379 });
		expect(STUB.native.calls[0]?.args).toEqual({
			id: idOf(0),
			host: "localhost",
			port: 6379,
			tls: true,
			encoding: "utf8",
		});
	});

	test("bytes yields each chunk as a Uint8Array, sent across as base64", async () => {
		STUB.native = stubNative({
			"net.connect": { value: { remote: { host: "10.0.0.9", port: 9100 } } },
		});
		let result = await net.connect({ host: "printer.local", port: 9100, encoding: "bytes" });
		if (!isSuccess(result)) throw new Error("connect failed");
		let id = idOf(0);
		sendEvent("net-data", { id, data: "AP8=" });
		sendEvent("net-close", { id, error: null });
		let chunks: Uint8Array[] = [];
		for await (let chunk of result.data) chunks.push(chunk);

		expectTypeOf(result.data).toEqualTypeOf<net.Socket<Uint8Array>>();
		expect(STUB.native.calls[0]?.args.encoding).toBe("base64");
		expect(chunks).toEqual([new Uint8Array([0, 255])]);
	});

	test("keeps a refusal's code", async () => {
		STUB.native = stubNative({ "net.connect": { error: { code: "refused" } } });
		let result = await net.connect({ host: "localhost", port: 1 });

		expect(isFailure(result) && result.error.code).toBe("refused");
	});

	test("an aborted signal fails with aborted before calling Swift", async () => {
		STUB.native = stubNative({});
		let result = await net.connect({ host: "localhost", port: 1, signal: AbortSignal.abort() });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(STUB.native.calls).toEqual([]);
	});

	test("aborting a pending connect cancels its call and fails with aborted", async () => {
		let controller = new AbortController();
		STUB.native = stubNative({
			"net.connect": () => new Promise(() => {}),
			"net.cancel": { value: null },
		});
		let pending = net.connect({ host: "localhost", port: 6379, signal: controller.signal });
		await flush();
		controller.abort();
		let result = await pending;
		await flush();

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(STUB.native.calls[1]).toMatchObject({
			method: "cancel",
			args: { callId: STUB.native.calls[0]?.args.callId },
		});
	});

	test("aborting after it opened closes the socket", async () => {
		let controller = new AbortController();
		STUB.native = stubNative({
			"net.connect": { value: { remote: { host: "127.0.0.1", port: 6379 } } },
			"net.close": { value: null },
		});
		await net.connect({ host: "localhost", port: 6379, signal: controller.signal });
		controller.abort();
		await flush();

		expect(STUB.native.calls[1]).toMatchObject({ method: "close", args: { id: idOf(0) } });
	});
});

describe("Socket", () => {
	test("yields data buffered before the loop, ends on close and reports the code", async () => {
		STUB.native = stubNative({
			"net.connect": { value: { remote: { host: "127.0.0.1", port: 6379 } } },
		});
		let result = await net.connect({ host: "localhost", port: 6379 });
		if (!isSuccess(result)) throw new Error("connect failed");
		let id = idOf(0);
		sendEvent("net-data", { id: "someone-else", data: "nope" });
		sendEvent("net-data", { id, data: "+PO" });
		sendEvent("net-data", { id, data: "NG\r\n" });
		sendEvent("net-close", { id, error: "closed" });
		let chunks: string[] = [];
		for await (let chunk of result.data) chunks.push(chunk);
		let closed = await result.data.closed;

		expect(chunks).toEqual(["+PO", "NG\r\n"]);
		expect(closed?.code).toBe("closed");
	});

	test("leaving the loop keeps the socket open for the next read", async () => {
		STUB.native = stubNative({
			"net.connect": { value: { remote: { host: "127.0.0.1", port: 6379 } } },
		});
		let result = await net.connect({ host: "localhost", port: 6379 });
		if (!isSuccess(result)) throw new Error("connect failed");
		let id = idOf(0);
		sendEvent("net-data", { id, data: "first" });
		sendEvent("net-data", { id, data: "second" });
		let first: string[] = [];
		for await (let chunk of result.data) {
			first.push(chunk);
			break;
		}
		let rest: string[] = [];
		sendEvent("net-close", { id, error: null });
		for await (let chunk of result.data) rest.push(chunk);

		expect(first).toEqual(["first"]);
		expect(rest).toEqual(["second"]);
		expect(await result.data.closed).toBeNull();
		expect(STUB.native.calls.map((message) => message.method)).toEqual(["connect"]);
	});

	test("write, end and close name the socket, with bytes as base64", async () => {
		STUB.native = stubNative({
			"net.connect": { value: { remote: { host: "127.0.0.1", port: 6379 } } },
			"net.write": { value: null },
			"net.end": { value: null },
			"net.close": { value: null },
		});
		let result = await net.connect({ host: "localhost", port: 6379 });
		if (!isSuccess(result)) throw new Error("connect failed");
		let id = idOf(0);
		await result.data.write("PING\r\n");
		await result.data.write(new Uint8Array([0, 255]));
		await result.data.end();
		await result.data.close();

		expect(STUB.native.calls.slice(1).map((message) => [message.method, message.args])).toEqual([
			["write", { id, data: "PING\r\n" }],
			["write", { id, data: { base64: "AP8=" } }],
			["end", { id }],
			["close", { id }],
		]);
	});
});

describe("listen", () => {
	test("yields each client as a socket and stops the server when the loop ends", async () => {
		STUB.native = stubNative({
			"net.listen": { value: { port: 50123 } },
			"net.close": { value: null },
			"net.write": { value: null },
		});
		let result = await net.listen({ port: 0 });
		if (!isSuccess(result)) throw new Error("listen failed");
		let server = idOf(0);
		sendEvent("net-connection", {
			server,
			id: `${server}:1`,
			remote: { host: "127.0.0.1", port: 50200 },
		});
		sendEvent("net-data", { id: `${server}:1`, data: "hi" });
		let remotes: net.RemoteAddress[] = [];
		let chunks: string[] = [];
		for await (let client of result.data) {
			remotes.push(client.remote);
			await client.write("hello");
			for await (let chunk of client) {
				chunks.push(chunk);
				break;
			}
			break;
		}

		expect(result.data.port).toBe(50123);
		expect(remotes).toEqual([{ host: "127.0.0.1", port: 50200 }]);
		expect(chunks).toEqual(["hi"]);
		expect(STUB.native.calls.map((message) => [message.method, message.args.id])).toEqual([
			["listen", server],
			["write", `${server}:1`],
			["close", server],
		]);
	});

	test("aborting ends the loop and closes clients nobody read", async () => {
		let controller = new AbortController();
		STUB.native = stubNative({
			"net.listen": { value: { port: 50123 } },
			"net.close": { value: null },
		});
		let result = await net.listen({ port: 0, signal: controller.signal });
		if (!isSuccess(result)) throw new Error("listen failed");
		let server = idOf(0);
		sendEvent("net-connection", {
			server,
			id: `${server}:1`,
			remote: { host: "127.0.0.1", port: 50200 },
		});
		await flush();
		controller.abort();
		let clients = 0;
		for await (let _ of result.data) clients++;
		await flush();

		expect(clients).toBe(0);
		expect(STUB.native.calls.map((message) => [message.method, message.args.id])).toEqual([
			["listen", server],
			["close", `${server}:1`],
			["close", server],
		]);
	});

	test("a failed start keeps the in-use code", async () => {
		STUB.native = stubNative({ "net.listen": { error: { code: "in-use" } } });
		let result = await net.listen({ port: 80 });

		expect(isFailure(result) && result.error.code).toBe("in-use");
	});
});

describe("bind and send", () => {
	test("yields each datagram with its sender and replies from the bound port", async () => {
		STUB.native = stubNative({
			"net.bind": { value: { port: 50124 } },
			"net.send": { value: null },
			"net.close": { value: null },
		});
		let result = await net.bind({ port: 0, host: "0.0.0.0", encoding: "bytes" });
		if (!isSuccess(result)) throw new Error("bind failed");
		let id = idOf(0);
		sendEvent("net-message", { id, data: "AP8=", remote: { host: "10.0.0.2", port: 5353 } });
		let messages: net.Message<Uint8Array>[] = [];
		for await (let message of result.data) {
			messages.push(message);
			await result.data.send({ ...message.remote, data: new Uint8Array([1]) });
			break;
		}

		expect(STUB.native.calls[0]?.args).toEqual({
			id,
			port: 0,
			host: "0.0.0.0",
			encoding: "base64",
		});
		expect(messages).toEqual([
			{ data: new Uint8Array([0, 255]), remote: { host: "10.0.0.2", port: 5353 } },
		]);
		expect(STUB.native.calls.slice(1).map((message) => [message.method, message.args])).toEqual([
			["send", { host: "10.0.0.2", port: 5353, data: { base64: "AQ==" }, from: id }],
			["close", { id }],
		]);
	});

	test("the port's own net-close ends the loop", async () => {
		STUB.native = stubNative({ "net.bind": { value: { port: 50124 } } });
		let result = await net.bind({ port: 0 });
		if (!isSuccess(result)) throw new Error("bind failed");
		sendEvent("net-close", { id: idOf(0), error: "failed" });
		let count = 0;
		for await (let _ of result.data) count++;

		expect(count).toBe(0);
	});

	test("send sends one datagram from a fresh port, with bytes as base64", async () => {
		STUB.native = stubNative({ "net.send": { value: null } });
		await net.send({ host: "127.0.0.1", port: 9999, data: new Uint8Array([0, 255]) });

		expect(STUB.native.calls[0]?.args).toEqual({
			host: "127.0.0.1",
			port: 9999,
			data: { base64: "AP8=" },
		});
	});

	test("an aborted signal fails send with aborted before calling Swift", async () => {
		STUB.native = stubNative({});
		let result = await net.send({
			host: "127.0.0.1",
			port: 9999,
			data: "x",
			signal: AbortSignal.abort(),
		});

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(STUB.native.calls).toEqual([]);
	});

	test("aborting a pending send cancels its call and fails with aborted", async () => {
		let controller = new AbortController();
		STUB.native = stubNative({
			"net.send": () => new Promise(() => {}),
			"net.cancel": { value: null },
		});
		let pending = net.send({
			host: "printer.local",
			port: 9100,
			data: "x",
			signal: controller.signal,
		});
		await flush();
		controller.abort();
		let result = await pending;
		await flush();

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(STUB.native.calls[1]).toMatchObject({
			method: "cancel",
			args: { callId: STUB.native.calls[0]?.args.callId },
		});
	});

	test("aborting a pending bind cancels its call and leaves no port to close", async () => {
		let controller = new AbortController();
		STUB.native = stubNative({
			"net.bind": () => new Promise(() => {}),
			"net.cancel": { value: null },
		});
		let pending = net.bind({ port: 0, signal: controller.signal });
		await flush();
		controller.abort();
		let result = await pending;
		await flush();

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(STUB.native.calls.map((message) => message.method)).toEqual(["bind", "cancel"]);
	});
});
