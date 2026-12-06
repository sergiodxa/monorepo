/**
 * Tests for the location wrappers: the options each call sends, how a refusal maps, how a
 * signal cancels a fix, and the positions a `watch` iterable yields until it ends.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test, vi } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { Position } from "./location.js";

import { NativeError } from "./call.js";
import * as location from "./location.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => {
	STUB.native?.restore();
	vi.restoreAllMocks();
});

/** A position as Swift sends it. */
const POSITION: Position = {
	latitude: -33.45,
	longitude: -70.66,
	accuracy: 35,
	altitude: 570,
	altitudeAccuracy: 10,
	speed: null,
	heading: null,
	approximate: false,
	timestamp: 1_796_000_000_000,
};

/** A second position, for a watch that moves. */
const MOVED: Position = { ...POSITION, latitude: -33.46, timestamp: 1_796_000_005_000 };

/** The argument `key` the `index`th call sent: `id` addresses events, `callId` cancels the call. */
function argOf(native: NativeStub, index: number, key: "id" | "callId"): unknown {
	return native.calls[index]?.args[key];
}

describe("location.current", () => {
	test("sends the accuracy, timeout and maximum age in milliseconds and answers the position", async () => {
		let native = stubNative({ "location.current": { value: POSITION } });
		STUB.native = native;
		let result = await location.current({ accuracy: "best", timeout: 10_000, maximumAge: 60_000 });

		expect(isSuccess(result) && result.data).toEqual(POSITION);
		expect(native.calls[0]?.args).toEqual({
			accuracy: "best",
			timeout: 10_000,
			maximumAge: 60_000,
		});
	});

	test("maps a refusal to denied", async () => {
		STUB.native = stubNative({ "location.current": { error: { code: "denied" } } });
		let result = await location.current();

		expect(isFailure(result) && result.error.code).toBe("denied");
	});

	test("an already aborted signal fails with aborted without reaching Swift", async () => {
		let native = stubNative({ "location.current": { value: POSITION } });
		STUB.native = native;
		let result = await location.current({ signal: AbortSignal.abort() });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls).toEqual([]);
	});

	test("aborting mid-call fails with aborted and cancels the call by its callId", async () => {
		let controller = new AbortController();
		let native = stubNative({
			"location.current": () => {
				controller.abort();
				return { value: POSITION };
			},
			"location.cancel": {},
		});
		STUB.native = native;
		let result = await location.current({ signal: controller.signal });
		let callId = argOf(native, 0, "callId");

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(callId).toEqual(expect.any(String));
		expect(native.calls[1]).toEqual({ module: "location", method: "cancel", args: { callId } });
	});
});

describe("location.watch", () => {
	test("yields its own positions, skips another watch's, and cancels when the loop breaks", async () => {
		let native = stubNative({ "location.watch": {}, "location.cancel": {} });
		STUB.native = native;
		let positions = await location.watch({ accuracy: "low", distance: 100 });
		if (!isSuccess(positions)) throw new Error("watch failed to start");
		let id = argOf(native, 0, "id");
		sendEvent("location", { id: "another", position: MOVED });
		sendEvent("location", { id, position: POSITION });
		let seen: Position[] = [];
		for await (let position of positions.data) {
			seen.push(position);
			break;
		}

		let callId = argOf(native, 0, "callId");
		expect(native.calls[0]?.args).toEqual({ id, callId, accuracy: "low", distance: 100 });
		expect(seen).toEqual([POSITION]);
		expect(native.calls[1]).toEqual({ module: "location", method: "cancel", args: { callId } });
	});

	test("ends after the positions already received when its signal aborts", async () => {
		let controller = new AbortController();
		let native = stubNative({ "location.watch": {}, "location.cancel": {} });
		STUB.native = native;
		let positions = await location.watch({ signal: controller.signal });
		if (!isSuccess(positions)) throw new Error("watch failed to start");
		let id = argOf(native, 0, "id");
		sendEvent("location", { id, position: POSITION });
		sendEvent("location", { id, position: MOVED });
		await new Promise((resolve) => setTimeout(resolve));
		controller.abort();
		let seen: Position[] = [];
		for await (let position of positions.data) seen.push(position);

		expect(seen).toEqual([POSITION, MOVED]);
		expect(native.calls.filter((message) => message.method === "cancel")).toHaveLength(1);
	});

	test("ends on its signal where the WebKit lacks AbortSignal.any", async () => {
		vi.spyOn(AbortSignal, "any").mockImplementation(() => {
			throw new TypeError("not a function");
		});
		let controller = new AbortController();
		let native = stubNative({ "location.watch": {}, "location.cancel": {} });
		STUB.native = native;
		let positions = await location.watch({ signal: controller.signal });
		if (!isSuccess(positions)) throw new Error("watch failed to start");
		let id = argOf(native, 0, "id");
		sendEvent("location", { id, position: POSITION });
		await new Promise((resolve) => setTimeout(resolve));
		controller.abort();
		let seen: Position[] = [];
		for await (let position of positions.data) seen.push(position);

		expect(seen).toEqual([POSITION]);
		expect(native.calls[1]).toEqual({
			module: "location",
			method: "cancel",
			args: { callId: argOf(native, 0, "callId") },
		});
	});

	test("throws the failure that ended the watch, such as losing permission", async () => {
		let native = stubNative({ "location.watch": {}, "location.cancel": {} });
		STUB.native = native;
		let positions = await location.watch();
		if (!isSuccess(positions)) throw new Error("watch failed to start");
		let id = argOf(native, 0, "id");
		sendEvent("location", { id, position: POSITION });
		sendEvent("location", { id, error: { code: "denied", message: "Refused." } });
		let seen: Position[] = [];
		let thrown: unknown = null;
		try {
			for await (let position of positions.data) seen.push(position);
		} catch (error) {
			thrown = error;
		}

		expect(seen).toEqual([POSITION]);
		expect(thrown instanceof NativeError && thrown.code).toBe("denied");
	});

	test("fails to start with the refusal and leaves nothing to cancel", async () => {
		let native = stubNative({ "location.watch": { error: { code: "disabled" } } });
		STUB.native = native;
		let positions = await location.watch();

		expect(isFailure(positions) && positions.error.code).toBe("disabled");
		expect(native.calls).toHaveLength(1);
	});

	test("an already aborted signal fails with aborted without reaching Swift", async () => {
		let native = stubNative({ "location.watch": {} });
		STUB.native = native;
		let positions = await location.watch({ signal: AbortSignal.abort() });

		expect(isFailure(positions) && positions.error.code).toBe("aborted");
		expect(native.calls).toEqual([]);
	});
});
