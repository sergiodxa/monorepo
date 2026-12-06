/**
 * Tests for the widget extension build, run inside a one-command CLI through `invoke()`
 * with every compiler and signing call answered by the test, so they check the commands,
 * the generated Swift and the written bundle without Xcode.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { ExecOutput, ExecRequest } from "@sdxc/cli";

import { command, commands, createCLI, createCommand, ExecError, success } from "@sdxc/cli";
import { invoke } from "@sdxc/cli/test";
import { failure, success as ok } from "@sdxc/result";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import type { WidgetBuild } from "./build-widgets.js";
import type { AppConfig } from "./config.js";

import { appEntitlements, buildWidgets, widgetSource } from "./build-widgets.js";

/** The temporary folder holding `Notes.app`, and what the stubbed tools read while running. */
const FIXTURE = { dir: "", kinds: "", entitlements: "", fail: "" };

/** A config with one widget offered in two sizes. */
const CONFIG: AppConfig = {
	name: "Notes",
	identifier: "com.example.notes",
	urlSchemes: ["notes"],
	widgets: {
		recent: {
			title: "Recent notes",
			description: "Your latest notes",
			families: ["small", "medium"],
		},
	},
};

/** A one-command program that runs `buildWidgets` with the options a test sets. */
const PROGRAM = commands({
	description: "test",
	widgets: command({ description: "Build the widgets" }),
});

const STATE: { options?: WidgetBuild } = {};

const CLI = createCLI({ name: "test", commands: PROGRAM });

CLI.map(
	PROGRAM.widgets,
	createCommand(PROGRAM.widgets, async (ctx) => {
		if (STATE.options === undefined) return success();
		return (await buildWidgets(ctx, STATE.options)) ?? success();
	}),
);

beforeEach(async () => {
	FIXTURE.dir = await mkdtemp(join(tmpdir(), "sdxc-desktop-widgets-test-"));
	FIXTURE.kinds = "";
	FIXTURE.entitlements = "";
	FIXTURE.fail = "";
	await mkdir(join(FIXTURE.dir, "Notes.app", "Contents", "MacOS"), { recursive: true });
});

afterEach(async () => {
	STATE.options = undefined;
	await rm(FIXTURE.dir, { recursive: true, force: true });
});

/** The build options for `Notes.app` in the fixture, with `overrides` on top. */
function options(overrides: Partial<WidgetBuild> = {}): WidgetBuild {
	return {
		app: join(FIXTURE.dir, "Notes.app"),
		config: CONFIG,
		identifier: "com.example.notes",
		sdk: "/SDKs/MacOSX.sdk",
		architectures: ["arm64"],
		minimumSystemVersion: "14.0",
		identity: "-",
		...overrides,
	};
}

/** Runs the build, keeping the generated Swift and entitlements each tool was handed. */
function run(build: WidgetBuild) {
	STATE.options = build;
	return invoke(CLI, ["widgets"], {
		interactive: false,
		async exec(argv: readonly string[], _request: ExecRequest) {
			if (argv[0] === "swiftc") {
				let source = argv.find((arg) => arg.endsWith("Kinds.swift"));
				if (source !== undefined) FIXTURE.kinds = await readFile(source, "utf8");
			}
			if (argv[0] === "codesign") {
				let index = argv.indexOf("--entitlements");
				FIXTURE.entitlements = await readFile(argv[index + 1] ?? "", "utf8");
			}
			if (argv[0] === FIXTURE.fail) {
				return failure(new ExecError(`${argv[0]} exited with 1`, { command: argv, code: 1 }));
			}
			let output: ExecOutput = { code: 0, stdout: "", stderr: "", output: "" };
			return ok(output);
		},
	});
}

describe("buildWidgets", () => {
	test("does nothing for an app without widgets", async () => {
		let { code, exec } = await run(
			options({ config: { name: "Notes", identifier: "com.example.notes" } }),
		);

		expect(code).toBe(0);
		expect(exec).toEqual([]);
	});

	test("compiles the extension, writes its Info.plist and signs it sandboxed", async () => {
		let { code, exec } = await run(options());
		let appex = join(FIXTURE.dir, "Notes.app", "Contents", "PlugIns", "NotesWidgets.appex");

		expect(code).toBe(0);
		expect(exec.map((call) => call.command[0])).toEqual(["swiftc", "codesign"]);
		expect(exec[0]?.command).toEqual(
			expect.arrayContaining([
				"-application-extension",
				"-Xlinker",
				"-e",
				"-Xlinker",
				"_NSExtensionMain",
				"-parse-as-library",
				"arm64-apple-macosx14.0",
				"/SDKs/MacOSX.sdk",
				join(appex, "Contents", "MacOS", "NotesWidgets"),
				expect.stringMatching(/templates\/widget\/Widgets\.swift$/),
			]),
		);
		expect(exec[0]?.command.join(" ")).toContain("-Xlinker -e -Xlinker _NSExtensionMain");
		expect(exec[1]?.command).toEqual([
			"codesign",
			"--force",
			"--sign",
			"-",
			"--entitlements",
			expect.any(String),
			appex,
		]);

		let info = await readFile(join(appex, "Contents", "Info.plist"), "utf8");
		expect(info).toContain(
			"<key>CFBundleIdentifier</key>\n\t<string>com.example.notes.widgets</string>",
		);
		expect(info).toContain("<key>CFBundlePackageType</key>\n\t<string>XPC!</string>");
		expect(info).toContain("<key>CFBundleExecutable</key>\n\t<string>NotesWidgets</string>");
		expect(info).toContain("<string>com.apple.widgetkit-extension</string>");

		expect(FIXTURE.entitlements).toContain("<key>com.apple.security.app-sandbox</key>\n\t<true/>");
		expect(FIXTURE.entitlements).toContain(
			"<string>/Library/Application Support/com.example.notes/Widgets/</string>",
		);
		expect(FIXTURE.kinds).toContain('let widgetHost = "com.example.notes"');
		expect(FIXTURE.kinds).toContain('let widgetScheme = "notes"');
		expect(FIXTURE.kinds).toContain("families: [.systemSmall, .systemMedium]");
		expect(FIXTURE.kinds).toContain("ConfiguredWidget0()");
	});

	test("builds a universal binary and signs with hardened runtime for a real identity", async () => {
		let { code, exec } = await run(
			options({
				architectures: ["arm64", "x86_64"],
				identity: "Developer ID Application: Example (TEAM)",
			}),
		);

		expect(code).toBe(0);
		expect(exec.map((call) => call.command[0])).toEqual(["swiftc", "swiftc", "lipo", "codesign"]);
		expect(exec[1]?.command).toContain("x86_64-apple-macosx14.0");
		expect(exec[2]?.command.slice(0, 3)).toEqual(["lipo", "-create", "-output"]);
		expect(exec[3]?.command).toEqual(
			expect.arrayContaining([
				"--options",
				"runtime",
				"--timestamp",
				"Developer ID Application: Example (TEAM)",
			]),
		);
	});

	test("exits 2 for a kind that is not a plain file name", async () => {
		let config: AppConfig = {
			...CONFIG,
			widgets: { "../escape": { title: "Bad", description: "", families: ["small"] } },
		};
		let { code, stderr, exec } = await run(options({ config }));

		expect(code).toBe(2);
		expect(stderr).toContain("../escape");
		expect(exec).toEqual([]);
	});

	test("exits 1 naming the tool when compiling fails", async () => {
		FIXTURE.fail = "swiftc";
		let { code, stderr, exec } = await run(options());

		expect(code).toBe(1);
		expect(stderr).toContain("swiftc failed for the widgets");
		expect(exec.map((call) => call.command[0])).toEqual(["swiftc"]);
	});
});

describe("appEntitlements", () => {
	test("is empty without widgets", () => {
		expect(
			appEntitlements({ name: "Notes", identifier: "com.example.notes" }, "com.example.notes"),
		).toEqual({});
	});

	test("grants write access to the folder the extension reads", () => {
		expect(appEntitlements(CONFIG, "com.example.notes")).toEqual({
			"com.apple.security.temporary-exception.files.home-relative-path.read-write": [
				"/Library/Application Support/com.example.notes/Widgets/",
			],
		});
	});
});

describe("widgetSource", () => {
	test("escapes text into Swift literals and opens the identifier without a URL scheme", () => {
		let source = widgetSource(
			{
				name: "Notes",
				identifier: "com.example.notes",
				widgets: { stats: { title: 'Say "hi"\\', description: "two\nlines", families: [] } },
			},
			"com.example.notes",
		);

		expect(source).toContain('let widgetScheme = "com.example.notes"');
		expect(source).toContain('title: "Say \\"hi\\"\\\\"');
		expect(source).toContain('description: "two\\nlines"');
		expect(source).toContain("families: [.systemSmall, .systemMedium, .systemLarge]");
	});
});
