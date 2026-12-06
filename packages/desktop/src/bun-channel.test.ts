/**
 * Tests for the Bun runtime's native channel, over a fake socket: the hello frame and the
 * frames held until it connects, replies settling `call()`, events reaching `on()`, and
 * calls failing once the host goes away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { ChannelWriter } from "./bun-channel.js";

import { createNativeChannel } from "./bun-channel.js";
import { call, CHANNEL_GLOBAL } from "./macos/call.js";
import { on } from "./macos/events.js";

/** A socket that records each frame the channel writes, parsed. */
function fakeSocket(): ChannelWriter & { frames: Record<string, unknown>[] } {
	let decoder = new TextDecoder();
	let frames: Record<string, unknown>[] = [];
	return {
		frames,
		write(bytes) {
			for (let line of decoder.decode(bytes).split("\n")) {
				if (line !== "") frames.push(Object(JSON.parse(line)));
			}
		},
	};
}

/** `frame` as the host writes it. */
function line(frame: Record<string, unknown>): Uint8Array {
	return new TextEncoder().encode(`${JSON.stringify(frame)}\n`);
}

afterEach(() => {
	Reflect.deleteProperty(globalThis, CHANNEL_GLOBAL);
});

describe("createNativeChannel", () => {
	test("writes the hello frame first, then the calls made before the socket connected", () => {
		let channel = createNativeChannel("secret");
		void channel.postMessage({ module: "dock", method: "badge", args: {} });
		let socket = fakeSocket();
		channel.connected(socket);

		expect(socket.frames).toEqual([
			{ type: "hello", token: "secret" },
			{ type: "call", id: 1, module: "dock", method: "badge", args: {} },
		]);
	});

	test("settles call() with the host's reply, even when it arrives split across reads", async () => {
		let channel = createNativeChannel("secret");
		Reflect.set(globalThis, CHANNEL_GLOBAL, channel);
		let socket = fakeSocket();
		channel.connected(socket);
		let pending = call<string>("clipboard", "readText");
		let bytes = line({ type: "reply", id: 1, reply: { ok: true, value: "hi ✓" } });
		channel.receive(bytes.subarray(0, 20));
		channel.receive(bytes.subarray(20));
		let result = await pending;

		expect(isSuccess(result) && result.data).toBe("hi ✓");
	});

	test("turns a refused reply into a NativeError with its code", async () => {
		let channel = createNativeChannel("secret");
		Reflect.set(globalThis, CHANNEL_GLOBAL, channel);
		channel.connected(fakeSocket());
		let pending = call("camera", "capture");
		channel.receive(
			line({
				type: "reply",
				id: 1,
				reply: { ok: false, error: { code: "denied", message: "No" } },
			}),
		);
		let result = await pending;

		expect(isFailure(result) && result.error.code).toBe("denied");
	});

	test("delivers event frames to on() listeners", async () => {
		let channel = createNativeChannel("secret");
		let seen: unknown[] = [];
		let off = on("appearance", (detail) => seen.push(detail));
		channel.receive(line({ type: "event", event: "appearance", detail: { dark: true } }));
		await Promise.resolve();
		off();

		expect(seen).toEqual([{ dark: true }]);
	});

	test("fails waiting and later calls once the host closes the channel", async () => {
		let channel = createNativeChannel("secret");
		Reflect.set(globalThis, CHANNEL_GLOBAL, channel);
		channel.connected(fakeSocket());
		let pending = call("dock", "badge");
		channel.closed();
		let waiting = await pending;
		let later = await call("dock", "badge");

		expect(isFailure(waiting) && waiting.error.code).toBe("bridge");
		expect(isFailure(later) && later.error.code).toBe("bridge");
	});

	test("sends the ready frame for the host", () => {
		let channel = createNativeChannel("secret");
		let socket = fakeSocket();
		channel.connected(socket);
		channel.ready();

		expect(socket.frames.at(-1)).toEqual({ type: "ready" });
	});
});
