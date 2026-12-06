/**
 * Tests for the sound wrappers: the message each sends, how replies map, and that an
 * aborted signal stops the sound it started by its id.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as sound from "./sound.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("sound", () => {
	test("plays a named sound at a volume", async () => {
		let native = stubNative({ "sound.play": {} });
		STUB.native = native;
		await sound.play("Glass");
		await sound.play("Ping", { volume: 0.5 });

		expect(native.calls.map((message) => message.args)).toEqual([
			{ name: "Glass" },
			{ name: "Ping", volume: 0.5 },
		]);
	});

	test("answers the installed names and not-found for an unknown one", async () => {
		STUB.native = stubNative({
			"sound.names": { value: ["Glass", "Ping"] },
			"sound.play": { error: { code: "not-found" } },
		});
		let names = await sound.names();
		let missing = await sound.play("Nope");

		expect(isSuccess(names) && names.data).toEqual(["Glass", "Ping"]);
		expect(isFailure(missing) && missing.error.code).toBe("not-found");
	});

	test("answers failed for a sound that cannot start", async () => {
		STUB.native = stubNative({ "sound.play": { error: { code: "failed" } } });
		let result = await sound.play("Glass");

		expect(isFailure(result) && result.error.code).toBe("failed");
	});

	test("aborting the signal after the sound starts stops it by its id", async () => {
		let native = stubNative({ "sound.play": {}, "sound.stop": {} });
		STUB.native = native;
		let controller = new AbortController();
		let played = await sound.play("Submarine", { signal: controller.signal });
		controller.abort();
		await Promise.resolve();

		let [start, stop] = native.calls;
		expect(isSuccess(played)).toBe(true);
		expect(start?.method).toBe("play");
		expect(stop?.method).toBe("stop");
		expect(stop?.args.id).toBe(start?.args.id);
		expect(typeof stop?.args.id).toBe("string");
	});

	test("an already aborted signal plays nothing", async () => {
		let native = stubNative({ "sound.play": {} });
		STUB.native = native;
		let result = await sound.play("Glass", { signal: AbortSignal.abort() });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls).toEqual([]);
	});

	test("beeps with the user's alert sound", async () => {
		let native = stubNative({ "sound.beep": {} });
		STUB.native = native;
		let result = await sound.beep();

		expect(isSuccess(result)).toBe(true);
		expect(native.calls.map((message) => message.method)).toEqual(["beep"]);
	});
});
