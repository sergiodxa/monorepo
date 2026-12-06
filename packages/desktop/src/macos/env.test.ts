/**
 * Tests for the env and os wrappers: the messages they send and the shapes they answer,
 * an unset variable included.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as env from "./env.js";
import * as os from "./os.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("env", () => {
	test("get answers a variable or null", async () => {
		STUB.native = stubNative({
			"env.get": (args) => ({ value: args.name === "HOME" ? "/Users/me" : null }),
		});
		let home = await env.get("HOME");
		let unset = await env.get("NOPE");

		expect(isSuccess(home) && home.data).toBe("/Users/me");
		expect(isSuccess(unset) && unset.data).toBeNull();
		expect(STUB.native.calls[0]?.args).toEqual({ name: "HOME" });
	});

	test("all answers every variable", async () => {
		STUB.native = stubNative({ "env.all": { value: { PATH: "/usr/bin:/bin" } } });
		let result = await env.all();

		expect(isSuccess(result) && result.data).toEqual({ PATH: "/usr/bin:/bin" });
	});

	test("fails as unavailable outside the app", async () => {
		let result = await env.get("HOME");

		expect(isFailure(result) && result.error.code).toBe("unavailable");
	});
});

describe("os", () => {
	test("info answers the Mac's facts", async () => {
		let reading: os.OSInfo = {
			platform: "darwin",
			version: "15.2.0",
			arch: "arm64",
			hostname: "studio.local",
			cpus: 12,
			cpuModel: "Apple M3 Pro",
			memory: { total: 36e9, free: 1e9, available: 12e9 },
			uptime: 3600,
			locale: "en-US",
			timeZone: "Europe/Madrid",
			homeDir: "/Users/me",
			tempDir: "/var/folders/xy/T",
			userName: "me",
			sandboxed: false,
		};
		STUB.native = stubNative({ "os.info": { value: reading } });
		let result = await os.info();

		expect(isSuccess(result) && result.data).toEqual(reading);
		expect(STUB.native.calls[0]).toEqual({ module: "os", method: "info", args: {} });
	});
});
