/**
 * Tests for the os wrappers: the fixed facts read from Swift once and shaped like
 * `node:os`, and the live readings sent on every call.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test, vi } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

/** The fixed facts the stub answers for `os.info`. */
const INFO = {
	release: "24.2.0",
	version: "Darwin Kernel Version 24.2.0",
	macosVersion: "15.2.0",
	machine: "x86_64",
	model: "Mac15,8",
	availableParallelism: 12,
	totalmem: 36e9,
	homedir: "/Users/me/Library/Containers/com.example/Data",
	tmpdir: "/var/folders/xy/T",
	userInfo: { username: "me", uid: 501, gid: 20, shell: "/bin/zsh", homedir: "/Users/me" },
};

afterEach(() => STUB.native?.restore());

/** A fresh copy of the module, so no test sees another's cached facts. */
async function load() {
	vi.resetModules();
	return import("./os.js");
}

describe("os", () => {
	test("fixed facts come from one read of Swift", async () => {
		let os = await load();
		STUB.native = stubNative({ "os.info": { value: INFO } });

		let [platform, type, release, macos, model, cpus, memory, home, temp, user] = await Promise.all(
			[
				os.platform(),
				os.type(),
				os.release(),
				os.macosVersion(),
				os.model(),
				os.availableParallelism(),
				os.totalmem(),
				os.homedir(),
				os.tmpdir(),
				os.userInfo(),
			],
		);

		expect(isSuccess(platform) && platform.data).toBe("darwin");
		expect(isSuccess(type) && type.data).toBe("Darwin");
		expect(isSuccess(release) && release.data).toBe("24.2.0");
		expect(isSuccess(macos) && macos.data).toBe("15.2.0");
		expect(isSuccess(model) && model.data).toBe("Mac15,8");
		expect(isSuccess(cpus) && cpus.data).toBe(12);
		expect(isSuccess(memory) && memory.data).toBe(36e9);
		expect(isSuccess(home) && home.data).toBe(INFO.homedir);
		expect(isSuccess(temp) && temp.data).toBe("/var/folders/xy/T");
		expect(isSuccess(user) && user.data).toEqual(INFO.userInfo);
		expect(STUB.native.calls).toEqual([{ module: "os", method: "info", args: {} }]);
	});

	test("arch names an Intel machine x64, as node:os does", async () => {
		let os = await load();
		STUB.native = stubNative({ "os.info": { value: INFO } });

		let [arch, machine] = await Promise.all([os.arch(), os.machine()]);

		expect(isSuccess(arch) && arch.data).toBe("x64");
		expect(isSuccess(machine) && machine.data).toBe("x86_64");
	});

	test("live readings ask Swift on every call", async () => {
		let os = await load();
		let cpu = {
			model: "Apple M3 Pro",
			speed: 0,
			times: { user: 10, nice: 0, sys: 5, idle: 100, irq: 0 },
		};
		STUB.native = stubNative({
			"os.hostname": { value: "studio.local" },
			"os.computerName": { value: "Studio" },
			"os.cpus": { value: [cpu] },
			"os.freemem": { value: 12e9 },
			"os.uptime": { value: 3600 },
			"os.loadavg": { value: [1, 2, 3] },
		});

		let hostname = await os.hostname();
		let computer = await os.computerName();
		let cpus = await os.cpus();
		let free = await os.freemem();
		let uptime = await os.uptime();
		let load1 = await os.loadavg();
		await os.uptime();

		expect(isSuccess(hostname) && hostname.data).toBe("studio.local");
		expect(isSuccess(computer) && computer.data).toBe("Studio");
		expect(isSuccess(cpus) && cpus.data).toEqual([cpu]);
		expect(isSuccess(free) && free.data).toBe(12e9);
		expect(isSuccess(uptime) && uptime.data).toBe(3600);
		expect(isSuccess(load1) && load1.data).toEqual([1, 2, 3]);
		expect(STUB.native.calls.map((message) => message.method)).toEqual([
			"hostname",
			"computerName",
			"cpus",
			"freemem",
			"uptime",
			"loadavg",
			"uptime",
		]);
	});

	test("fails as unavailable outside the app and reads again once inside", async () => {
		let os = await load();
		let outside = await os.platform();
		STUB.native = stubNative({ "os.info": { value: INFO } });
		let inside = await os.platform();

		expect(isFailure(outside) && outside.error.code).toBe("unavailable");
		expect(isSuccess(inside) && inside.data).toBe("darwin");
	});
});
