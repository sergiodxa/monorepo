/**
 * Tests for the auth wrappers: the message each sends and how replies map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as auth from "./auth.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("auth", () => {
	test("answers the availability Swift reports", async () => {
		STUB.native = stubNative({
			"auth.availability": { value: { available: true, biometry: "touchID" } },
		});
		let result = await auth.availability();

		expect(isSuccess(result) && result.data).toEqual({ available: true, biometry: "touchID" });
	});

	test("sends the reason and whether a password is allowed", async () => {
		let native = stubNative({ "auth.authenticate": {} });
		STUB.native = native;
		let result = await auth.authenticate("Unlock notes", { allowPassword: true });

		expect(isSuccess(result)).toBe(true);
		expect(native.calls).toEqual([
			{
				module: "auth",
				method: "authenticate",
				args: { reason: "Unlock notes", allowPassword: true },
			},
		]);
	});

	test("answers a dismissed prompt as cancelled", async () => {
		STUB.native = stubNative({ "auth.authenticate": { error: { code: "cancelled" } } });
		let result = await auth.authenticate("Unlock notes");

		expect(isFailure(result) && result.error.code).toBe("cancelled");
	});
});
