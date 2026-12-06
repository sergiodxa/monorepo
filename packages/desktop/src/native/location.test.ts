/**
 * Tests for the location wrappers: the options each call sends, how a refusal maps,
 * and that watched positions reach `on("location", …)`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import { on } from "./events.js";
import * as location from "./location.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

/** A position as Swift sends it. */
const POSITION: location.Position = {
	latitude: -33.45,
	longitude: -70.66,
	accuracy: 35,
	altitude: 570,
	altitudeAccuracy: 10,
	speed: null,
	course: null,
	timestamp: 1_796_000_000_000,
};

describe("location", () => {
	test("current sends the accuracy and timeout and answers the position", async () => {
		let native = stubNative({ "location.current": { value: POSITION } });
		STUB.native = native;
		let result = await location.current({ accuracy: "best", timeout: 10 });
		await location.current();

		expect(isSuccess(result) && result.data).toEqual(POSITION);
		expect(native.calls.map((message) => message.args)).toEqual([
			{ accuracy: "best", timeout: 10 },
			{},
		]);
	});

	test("current maps a refusal to denied", async () => {
		STUB.native = stubNative({ "location.current": { error: { code: "denied" } } });
		let result = await location.current();

		expect(isFailure(result) && result.error.code).toBe("denied");
	});

	test("watch and unwatch start and stop the stream", async () => {
		let native = stubNative({
			"location.watch": { value: null },
			"location.unwatch": { value: null },
		});
		STUB.native = native;
		await location.watch({ accuracy: "low", distance: 100 });
		await location.unwatch();

		expect(native.calls).toEqual([
			{ module: "location", method: "watch", args: { accuracy: "low", distance: 100 } },
			{ module: "location", method: "unwatch", args: {} },
		]);
	});

	test("watched positions reach the location listeners", async () => {
		let seen: location.Position[] = [];
		let stop = on("location", (position) => seen.push(position));
		sendEvent("location", POSITION);
		await Promise.resolve();
		stop();

		expect(seen).toEqual([POSITION]);
	});
});
