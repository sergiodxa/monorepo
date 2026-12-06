/**
 * Tests for the keychain wrappers: the message each sends and how replies map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as keychain from "./keychain.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("keychain", () => {
	test("gets a secret, answering null for a missing item", async () => {
		let native = stubNative({
			"keychain.get": (args) => ({ value: args.account === "me" ? "s3cret" : null }),
		});
		STUB.native = native;
		let found = await keychain.get("me");
		let missing = await keychain.get("other", { service: "dev.sdxc.test" });

		expect([isSuccess(found) && found.data, isSuccess(missing) && missing.data]).toEqual([
			"s3cret",
			null,
		]);
		expect(native.calls[1]).toEqual({
			module: "keychain",
			method: "get",
			args: { account: "other", service: "dev.sdxc.test" },
		});
	});

	test("sends set, remove and accounts with their options", async () => {
		let native = stubNative({
			"keychain.set": {},
			"keychain.remove": {},
			"keychain.accounts": { value: ["a", "b"] },
		});
		STUB.native = native;
		await keychain.set("me", "s3cret", { label: "Token" });
		await keychain.remove("me", { service: "svc" });
		let accounts = await keychain.accounts();

		expect(native.calls.map((message) => message.args)).toEqual([
			{ account: "me", secret: "s3cret", label: "Token" },
			{ account: "me", service: "svc" },
			{},
		]);
		expect(isSuccess(accounts) && accounts.data).toEqual(["a", "b"]);
	});

	test("answers a refused access as denied", async () => {
		STUB.native = stubNative({
			"keychain.get": { error: { code: "denied", message: "User canceled" } },
		});
		let result = await keychain.get("me");

		expect(isFailure(result) && result.error.code).toBe("denied");
	});
});
