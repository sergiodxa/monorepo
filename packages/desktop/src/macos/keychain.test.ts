/**
 * Tests for the keychain storage: the message each method sends and how replies map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import * as s from "remix/data-schema";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as keychain from "./keychain.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("keychain.createStorage", () => {
	test("reads an item, answering null for a missing key", async () => {
		let native = stubNative({
			"keychain.get": (args) => ({ value: args.account === "me" ? "s3cret" : null }),
		});
		STUB.native = native;
		let storage = keychain.createStorage({ service: "dev.sdxc.test" });
		let found = await storage.get("me");
		let missing = await storage.get("other");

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

	test("answers has through its own method, never reading the secret", async () => {
		let native = stubNative({ "keychain.has": (args) => ({ value: args.account === "me" }) });
		STUB.native = native;
		let storage = keychain.createStorage();
		let found = await storage.has("me");
		let missing = await storage.has("other");

		expect([isSuccess(found) && found.data, isSuccess(missing) && missing.data]).toEqual([
			true,
			false,
		]);
		expect(native.calls.map((message) => message.method)).toEqual(["has", "has"]);
	});

	test("sends set, delete, keys and clear under the storage's service and label", async () => {
		let native = stubNative({
			"keychain.set": {},
			"keychain.delete": {},
			"keychain.accounts": { value: ["a", "b"] },
			"keychain.clear": {},
		});
		STUB.native = native;
		let storage = keychain.createStorage({ service: "svc", label: "Token" });
		await storage.set("me", "s3cret");
		await storage.delete("me");
		let accounts = await storage.keys();
		await storage.clear();

		expect(native.calls.map((message) => message.args)).toEqual([
			{ account: "me", secret: "s3cret", service: "svc", label: "Token" },
			{ account: "me", service: "svc" },
			{ service: "svc" },
			{ service: "svc" },
		]);
		expect(isSuccess(accounts) && accounts.data).toEqual(["a", "b"]);
	});

	test("answers a refused access as denied", async () => {
		STUB.native = stubNative({
			"keychain.has": { error: { code: "denied", message: "User canceled" } },
		});
		let result = await keychain.createStorage().has("me");

		expect(isFailure(result) && result.error.code).toBe("denied");
	});

	test("stores schema values as JSON and reads them back typed", async () => {
		let items = new Map<string, string>();
		let native = stubNative({
			"keychain.get": (args) => ({ value: items.get(String(args.account)) ?? null }),
			"keychain.set": (args) => {
				items.set(String(args.account), String(args.secret));
				return {};
			},
		});
		STUB.native = native;
		let storage = keychain.createStorage({
			schema: { session: s.object({ id: s.string(), expires: s.number() }) },
		});
		await storage.set("session", { id: "abc", expires: 10 });
		let read = await storage.get("session");

		expect(items.get("session")).toBe('{"id":"abc","expires":10}');
		expect(isSuccess(read) && read.data).toEqual({ id: "abc", expires: 10 });
	});

	test("refuses a value its schema rejects before writing it", async () => {
		let native = stubNative({ "keychain.set": {} });
		STUB.native = native;
		let storage = keychain.createStorage({ schema: { count: s.number() } });
		let wrong = await storage.set("count", "3" as unknown as number);

		expect(isFailure(wrong) && wrong.error.code).toBe("invalid");
		expect(native.calls).toEqual([]);
	});

	test("answers invalid for a stored value that is not JSON or fails its schema", async () => {
		STUB.native = stubNative({
			"keychain.get": (args) => ({ value: args.account === "count" ? '"three"' : "not json" }),
		});
		let storage = keychain.createStorage({ schema: { count: s.number(), other: s.string() } });
		let wrong = await storage.get("count");
		let broken = await storage.get("other");

		expect([isFailure(wrong) && wrong.error.code, isFailure(broken) && broken.error.code]).toEqual([
			"invalid",
			"invalid",
		]);
	});

	test("lists only the keys the schema declares", async () => {
		STUB.native = stubNative({ "keychain.accounts": { value: ["count", "stray"] } });
		let storage = keychain.createStorage({ schema: { count: s.number() } });
		let keys = await storage.keys();

		expect(isSuccess(keys) && keys.data).toEqual(["count"]);
	});

	test("clears only the keys the schema declares", async () => {
		let native = stubNative({ "keychain.clear": {} });
		STUB.native = native;
		await keychain.createStorage({ service: "svc", schema: { count: s.number() } }).clear();

		expect(native.calls[0]?.args).toEqual({ service: "svc", accounts: ["count"] });
	});

	test("files synced and grouped items under the storage's sync and group", async () => {
		let native = stubNative({
			"keychain.set": { error: { code: "unsupported", message: "Needs a profile" } },
		});
		STUB.native = native;
		let storage = keychain.createStorage({ sync: true, group: "TEAM.com.example.shared" });
		let saved = await storage.set("me", "s3cret");

		expect(native.calls[0]?.args).toEqual({
			account: "me",
			secret: "s3cret",
			sync: true,
			group: "TEAM.com.example.shared",
		});
		expect(isFailure(saved) && saved.error.code).toBe("unsupported");
	});

	test("confirms the user before reading a storage with auth", async () => {
		let native = stubNative({ "auth.verify": {}, "keychain.get": { value: "s3cret" } });
		STUB.native = native;
		let storage = keychain.createStorage({
			service: "svc",
			auth: { reason: "show your note", maxAge: 60_000 },
		});
		let read = await storage.get("note");

		expect(isSuccess(read) && read.data).toBe("s3cret");
		expect(native.calls.map((message) => `${message.module}.${message.method}`)).toEqual([
			"auth.verify",
			"keychain.get",
		]);
		expect(native.calls[0]?.args).toMatchObject({
			reason: "show your note",
			maxAge: 60_000,
			password: true,
			scope: "keychain:svc",
		});
	});

	test("reads nothing when the user cancels a storage's auth check", async () => {
		let native = stubNative({
			"auth.verify": { error: { code: "cancelled", message: "User canceled" } },
		});
		STUB.native = native;
		let storage = keychain.createStorage({ auth: { reason: "show your note" } });
		let read = await storage.get("note");

		expect(isFailure(read) && read.error.code).toBe("cancelled");
		expect(native.calls.map((message) => message.module)).toEqual(["auth"]);
	});
});
