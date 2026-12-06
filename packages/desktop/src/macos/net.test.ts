/**
 * Tests for the net wrappers: connection and server options cross as given, bytes as
 * base64, failures keep their code, and socket events reach listeners.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { DesktopEvents } from "./events.js";

import { on } from "./events.js";
import * as net from "./net.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("net", () => {
	test("connect sends the options and answers the connection id", async () => {
		STUB.native = stubNative({ "net.connect": { value: "c1" } });
		let result = await net.connect({ host: "localhost", port: 6379, tls: true });

		expect(isSuccess(result) && result.data).toBe("c1");
		expect(STUB.native.calls[0]?.args).toEqual({ host: "localhost", port: 6379, tls: true });
	});

	test("connect keeps a refusal's code", async () => {
		STUB.native = stubNative({ "net.connect": { error: { code: "refused" } } });
		let result = await net.connect({ host: "localhost", port: 1 });

		expect(isFailure(result) && result.error.code).toBe("refused");
	});

	test("listen and bind answer the id and the port they got", async () => {
		STUB.native = stubNative({
			"net.listen": { value: { id: "s1", port: 50123 } },
			"net.bind": { value: { id: "u2", port: 50124 } },
		});
		let server = await net.listen({ port: 0 });
		let udp = await net.bind({ port: 0, host: "0.0.0.0", encoding: "base64" });

		expect(isSuccess(server) && server.data).toEqual({ id: "s1", port: 50123 });
		expect(isSuccess(udp) && udp.data).toEqual({ id: "u2", port: 50124 });
		expect(STUB.native.calls[1]?.args).toEqual({ port: 0, host: "0.0.0.0", encoding: "base64" });
	});

	test("write, send and close name their socket, with bytes as base64", async () => {
		STUB.native = stubNative({
			"net.write": { value: null },
			"net.send": { value: null },
			"net.close": { value: null },
		});
		await net.write("c1", "PING\r\n");
		await net.write("c1", new Uint8Array([0, 255]));
		await net.send({ host: "127.0.0.1", port: 9999, data: "hello" });
		await net.close("c1");

		expect(STUB.native.calls.map((message) => [message.method, message.args])).toEqual([
			["write", { id: "c1", data: "PING\r\n" }],
			["write", { id: "c1", data: { base64: "AP8=" } }],
			["send", { host: "127.0.0.1", port: 9999, data: "hello" }],
			["close", { id: "c1" }],
		]);
	});

	test("socket events reach listeners", async () => {
		let connections: DesktopEvents["net-connection"][] = [];
		let data: DesktopEvents["net-data"][] = [];
		let closes: DesktopEvents["net-close"][] = [];
		let stops = [
			on("net-connection", (detail) => connections.push(detail)),
			on("net-data", (detail) => data.push(detail)),
			on("net-close", (detail) => closes.push(detail)),
		];
		sendEvent("net-connection", {
			server: "s1",
			id: "c2",
			remote: { host: "127.0.0.1", port: 50200 },
		});
		sendEvent("net-data", { id: "c2", data: "hi" });
		sendEvent("net-close", { id: "c2", error: null });
		await Promise.resolve();
		for (let stop of stops) stop();

		expect(connections[0]?.remote).toEqual({ host: "127.0.0.1", port: 50200 });
		expect(data).toEqual([{ id: "c2", data: "hi" }]);
		expect(closes).toEqual([{ id: "c2", error: null }]);
	});
});
