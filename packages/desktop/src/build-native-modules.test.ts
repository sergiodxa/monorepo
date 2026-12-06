/**
 * Tests for compiling an app's own Swift: finding its `NativeModule` classes, the generated
 * registration, and `build` passing the files and condition to `swiftc` or exiting 2 first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { ExecOutput } from "@sdxc/cli";
import type { Result } from "@sdxc/result";

import { invoke } from "@sdxc/cli/test";
import { success } from "@sdxc/result";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { appModulesSource, moduleClasses } from "./build-native-modules.js";
import { cli } from "./cli.js";

/** The directory each test runs in, and the generated registration `swiftc` was handed. */
const FIXTURE = { dir: "", generated: "" };

/** A module the app ships, beside a helper type and a commented-out draft. */
const TEMPO = `
import Foundation

/// Taps out a tempo.
final class TempoModule: NativeModule {
	let name = "tempo"
	func call(_ method: String, _ args: NativeArgs, _ reply: @escaping (NativeReply) -> Void) {
		reply(.done)
	}
}

struct Meter { let beats: Int }

// final class DraftModule: NativeModule {}

private final class HiddenModule: NativeModule {}
`;

beforeEach(async () => {
	FIXTURE.dir = await mkdtemp(join(tmpdir(), "sdxc-desktop-native-"));
	FIXTURE.generated = "";
	await writeFile(join(FIXTURE.dir, "server.ts"), "export {};\n");
	await mkdir(join(FIXTURE.dir, "config", "native"), { recursive: true });
	await writeFile(join(FIXTURE.dir, "config", "app.ts"), "export default {};\n");
	await writeFile(join(FIXTURE.dir, "config", "native", "Tempo.swift"), TEMPO);
	await writeFile(join(FIXTURE.dir, "config", "native", "Meter.swift"), "struct Beat {}\n");
});

afterEach(async () => {
	await rm(FIXTURE.dir, { recursive: true, force: true });
});

/** Runs `build` with `sources` as the config's `native.sources`, every tool succeeding. */
function build(sources: string[]) {
	let config = { name: "Notes", identifier: "com.example.notes", native: { sources } };
	return invoke(cli, ["build", "server.ts", "--config", "config/app.ts", "--sign", "-"], {
		cwd: FIXTURE.dir,
		interactive: false,
		async exec(command: readonly string[]): Promise<Result<ExecOutput, never>> {
			let stdout = "";
			if (command[0] === "xcrun") stdout = "/SDKs/MacOSX.sdk\n";
			if (command[0] === "bun" && command[1] === "-e") stdout = JSON.stringify(config);
			let generated = command.find((arg) => arg.endsWith("AppNativeModules.swift"));
			if (command[0] === "swiftc" && generated !== undefined) {
				FIXTURE.generated = await readFile(generated, "utf8");
			}
			return success({ code: 0, stdout, stderr: "", output: stdout });
		},
	});
}

describe("moduleClasses", () => {
	test("finds the classes adopting NativeModule that another file can create", () => {
		expect(moduleClasses(TEMPO)).toEqual(["TempoModule"]);
	});

	test("reads NativeModule anywhere in the inheritance clause", () => {
		let source = "class Player: NSObject, NativeModule, AVAudioPlayerDelegate {\n}";

		expect(moduleClasses(source)).toEqual(["Player"]);
		expect(moduleClasses("final class Store: NSObject {}")).toEqual([]);
	});
});

describe("appModulesSource", () => {
	test("hands every class to the registry", () => {
		expect(appModulesSource(["TempoModule", "Player"])).toContain(
			"func appNativeModules() -> [NativeModule] {\n\t[\n\t\tTempoModule(),\n\t\tPlayer(),\n\t]\n}",
		);
	});
});

describe("sdxc-desktop build with native.sources", () => {
	test("compiles the app's Swift and its registration into the host", async () => {
		let { code, exec } = await build(["native/Tempo.swift", "native/Meter.swift"]);
		let swiftc = exec.find((call) => call.command[0] === "swiftc")?.command ?? [];

		expect(code).toBe(0);
		expect(swiftc).toContain(join(FIXTURE.dir, "config", "native", "Tempo.swift"));
		expect(swiftc).toContain(join(FIXTURE.dir, "config", "native", "Meter.swift"));
		expect(swiftc.join(" ")).toContain("-D DESKTOP_APP_MODULES");
		expect(FIXTURE.generated).toContain("\t\tTempoModule(),\n");
	});

	test("compiles no app Swift without native.sources", async () => {
		let { exec } = await build([]);
		let swiftc = exec.find((call) => call.command[0] === "swiftc")?.command ?? [];

		expect(swiftc).not.toContain("DESKTOP_APP_MODULES");
		expect(swiftc.some((arg) => arg.endsWith("AppNativeModules.swift"))).toBe(false);
	});

	test.each([
		["a missing file", ["native/Missing.swift"], "Cannot read"],
		["files without a module class", ["native/Meter.swift"], "no class adopting NativeModule"],
		["a name a host file uses", ["native/Config.swift"], "shares the name Config.swift"],
	])("exits 2 before compiling for %s", async (_case, sources, message) => {
		await writeFile(join(FIXTURE.dir, "config", "native", "Config.swift"), TEMPO);
		let { code, exec, stderr } = await build(sources);

		expect(code).toBe(2);
		expect(stderr).toContain(message);
		expect(exec.some((call) => call.command[0] === "swiftc")).toBe(false);
	});
});
