/**
 * Tests for the env wrappers: one read from Swift shared by every later call, reads
 * shaped like a `Map`, a fallback for an unset variable, and a schema-typed copy.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test, vi } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import type { StandardSchema } from "./keychain.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

/** The launch environment the stub answers. */
const VARIABLES = { HOME: "/Users/me", PORT: "8080", EMPTY: "" };

afterEach(() => STUB.native?.restore());

/** A fresh copy of the module, so no test sees another's cached variables. */
async function load() {
	vi.resetModules();
	return import("./env.js");
}

/** A Standard Schema that reads `PORT` as a number, rejecting a missing one. */
const PORT_SCHEMA: StandardSchema<{ PORT: number }> = {
	"~standard": {
		version: 1,
		vendor: "test",
		validate(value) {
			let port = Number(Reflect.get(Object(value), "PORT"));
			if (Number.isNaN(port)) return { issues: [{ message: "PORT is not a number" }] };
			return { value: { PORT: port } };
		},
	},
};

describe("env", () => {
	test("reads Swift once and answers every later call from memory", async () => {
		let env = await load();
		STUB.native = stubNative({ "env.all": { value: VARIABLES } });

		let [home, port] = await Promise.all([env.get("HOME"), env.get("PORT")]);
		let has = await env.has("EMPTY");

		expect(isSuccess(home) && home.data).toBe("/Users/me");
		expect(isSuccess(port) && port.data).toBe("8080");
		expect(isSuccess(has) && has.data).toBe(true);
		expect(STUB.native.calls).toEqual([{ module: "env", method: "all", args: {} }]);
	});

	test("get answers undefined for an unset variable, or the fallback", async () => {
		let env = await load();
		STUB.native = stubNative({ "env.all": { value: VARIABLES } });

		let unset = await env.get("NOPE");
		let fallback = await env.get("NOPE", "default");
		let empty = await env.get("EMPTY", "default");

		expect(isSuccess(unset) && unset.data).toBeUndefined();
		expect(isSuccess(fallback) && fallback.data).toBe("default");
		expect(isSuccess(empty) && empty.data).toBe("");
	});

	test("keys, values, entries and size read like a Map", async () => {
		let env = await load();
		STUB.native = stubNative({ "env.all": { value: VARIABLES } });

		let [keys, values, entries, size] = await Promise.all([
			env.keys(),
			env.values(),
			env.entries(),
			env.size(),
		]);

		expect(isSuccess(keys) && keys.data).toEqual(["HOME", "PORT", "EMPTY"]);
		expect(isSuccess(values) && values.data).toEqual(["/Users/me", "8080", ""]);
		expect(isSuccess(entries) && Object.fromEntries(entries.data)).toEqual(VARIABLES);
		expect(isSuccess(size) && size.data).toBe(3);
	});

	test("parse answers a typed copy of what the schema outputs", async () => {
		let env = await load();
		STUB.native = stubNative({ "env.all": { value: VARIABLES } });

		let result = await env.parse(PORT_SCHEMA);
		if (!isSuccess(result)) throw new Error("expected a parsed environment");
		let port: number = result.data.get("PORT");

		expect(port).toBe(8080);
		expect(result.data.has("PORT")).toBe(true);
		expect(result.data.has("HOME")).toBe(false);
		expect(result.data.entries()).toEqual([["PORT", 8080]]);
		expect(result.data.size).toBe(1);
	});

	test("parse fails as invalid when the schema rejects the environment", async () => {
		let env = await load();
		STUB.native = stubNative({ "env.all": { value: { HOME: "/Users/me" } } });

		let result = await env.parse(PORT_SCHEMA);

		expect(isFailure(result) && result.error.code).toBe("invalid");
		expect(isFailure(result) && result.error.message).toContain("PORT is not a number");
	});

	test("fails as unavailable outside the app and reads again once inside", async () => {
		let env = await load();
		let outside = await env.get("HOME");
		STUB.native = stubNative({ "env.all": { value: VARIABLES } });
		let inside = await env.get("HOME");

		expect(isFailure(outside) && outside.error.code).toBe("unavailable");
		expect(isSuccess(inside) && inside.data).toBe("/Users/me");
	});
});
