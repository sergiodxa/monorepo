/**
 * Tests for the sound wrappers: the message each sends and how replies map.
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
});
