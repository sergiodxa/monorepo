/**
 * Tests for `sdxc-desktop build`, driven through `invoke()` with every bundler, compiler,
 * image tool and signer answered by the test, so they check which commands a build runs
 * and what it writes without needing bun, Xcode or macOS.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readFileSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { ExecOutput, ExecRequest } from "@sdxc/cli";
import type { Result } from "@sdxc/result";

import { ExecError } from "@sdxc/cli";
import { invoke } from "@sdxc/cli/test";
import { failure, success } from "@sdxc/result";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { cli } from "./cli.js";

/** The directory each test runs in, holding a server entry, a client entry and a stylesheet. */
const FIXTURE = { dir: "" };

/** A config module's default export, as `bun -e` prints it. */
const CONFIG = {
	name: "Notes",
	identifier: "com.example.notes",
	version: "2.1.0",
	icon: "icon.png",
	urlSchemes: ["notes"],
	fileTypes: [{ name: "Note", extensions: ["note"], role: "editor" }],
	copyright: "© 2026 Example",
	category: "public.app-category.productivity",
	menuBarOnly: true,
	menus: [
		{ label: "File", items: [{ type: "submenu", label: "New", items: [{ type: "separator" }] }] },
	],
};

beforeEach(async () => {
	FIXTURE.dir = await mkdtemp(join(tmpdir(), "sdxc-desktop-"));
	await writeFile(join(FIXTURE.dir, "server.ts"), "export {};\n");
	await writeFile(join(FIXTURE.dir, "browser.ts"), "export {};\n");
	await writeFile(join(FIXTURE.dir, "app.css"), "body {}\n");
	await mkdir(join(FIXTURE.dir, "public"));
	await writeFile(join(FIXTURE.dir, "public", "icon.svg"), "<svg/>");
	await mkdir(join(FIXTURE.dir, "config"));
	await writeFile(join(FIXTURE.dir, "config", "app.ts"), "export default {};\n");
	await writeFile(join(FIXTURE.dir, "config", "icon.png"), "png");
});

afterEach(async () => {
	await rm(FIXTURE.dir, { recursive: true, force: true });
});

/** The SHA-1 of the Apple Development certificate in {@link KEYCHAIN}. */
const DEVELOPMENT_HASH = "1111111111111111111111111111111111111111";

/** `security find-identity` output listing a Developer ID and an Apple Development certificate. */
const KEYCHAIN = [
	'  1) 2222222222222222222222222222222222222222 "Developer ID Application: Example Inc. (ABCDE12345)"',
	`  2) ${DEVELOPMENT_HASH} "Apple Development: Jane Doe (ABCDE12345)"`,
	"     2 valid identities found",
	"",
].join("\n");

/** How the fake tools answer: stdout text, or an exit code for a failing tool. */
type Answer = string | { code: number };

/**
 * Runs `sdxc-desktop`, answering `xcrun` with an SDK path, `bun -e` with `config`, `sips -g`
 * with a 1024px PNG, and everything else with success, unless `answers` says otherwise.
 */
function run(
	argv: string[],
	options: { config?: unknown; answer?: (command: readonly string[]) => Answer | undefined } = {},
) {
	return invoke(cli, argv, {
		cwd: FIXTURE.dir,
		interactive: false,
		async exec(command: readonly string[], _request: ExecRequest) {
			let answer = options.answer?.(command) ?? defaultAnswer(command, options.config ?? CONFIG);
			return reply(command, answer);
		},
	});
}

/** The answer a tool gives when the test does not override it. */
function defaultAnswer(command: readonly string[], config: unknown): Answer {
	if (command[0] === "xcrun") return "/SDKs/MacOSX.sdk\n";
	if (command[0] === "bun" && command[1] === "-e") return JSON.stringify(config);
	if (command[0] === "sips" && command[1] === "-g") {
		return "/icon.png\n  format: png\n  pixelWidth: 1024\n  pixelHeight: 1024\n";
	}
	return "";
}

/** An `Exec` result for `answer`. */
function reply(command: readonly string[], answer: Answer): Result<ExecOutput, ExecError> {
	if (typeof answer === "string") {
		return success({ code: 0, stdout: answer, stderr: "", output: answer });
	}
	return failure(
		new ExecError(`exited ${answer.code}`, { command, code: answer.code, stderr: "boom" }),
	);
}

/** `<dir>/dist/<name>.app`, or a path inside it. */
function appPath(name: string, ...parts: string[]) {
	return join(FIXTURE.dir, "dist", `${name}.app`, ...parts);
}

describe("sdxc-desktop build", () => {
	test("bundles the server, the client and the stylesheet, compiles the host, then signs", async () => {
		let { code, exec, stderr } = await run([
			"build",
			"server.ts",
			"--name",
			"Notes",
			"--client",
			"browser.ts",
			"--stylesheet",
			"app.css",
		]);
		let resources = appPath("Notes", "Contents", "Resources");

		expect(code).toBe(0);
		expect(stderr).toContain(`Built ${appPath("Notes")}`);
		expect(exec.map((call) => call.command.slice(0, 3))).toEqual([
			[
				"bun",
				expect.stringMatching(/\/server-build\.ts$/),
				expect.stringMatching(/"entry":"[^"]*sdxc-desktop-server-[^/"]+\/server\.ts","outdir"/),
			],
			["bun", "build", join(FIXTURE.dir, "browser.ts")],
			["bun", "build", join(FIXTURE.dir, "app.css")],
			["xcrun", "--sdk", "macosx"],
			["security", "find-identity", "-v"],
			["swiftc", "-target", expect.stringMatching(/-apple-macosx14\.0$/)],
			["codesign", "--force", "--entitlements"],
			["codesign", "--verify", "--deep"],
		]);
		expect(JSON.parse(exec[0]?.command[2] ?? "{}")).toMatchObject({
			outdir: join(resources, "server"),
			asyncContext: true,
		});
		expect(exec[1]?.command).toContain(`--outdir=${join(resources, "assets")}`);
		expect(exec[5]?.command).toContain("/SDKs/MacOSX.sdk");
		expect(exec[5]?.command).toContain(appPath("Notes", "Contents", "MacOS", "Notes"));
		expect(exec[6]?.command.slice(-3)).toEqual(["--sign", "-", appPath("Notes")]);
		expect(await readFile(join(resources, "server", "index.html"), "utf8")).toContain(
			"<title>Server</title>",
		);
	});

	test("writes Info.plist with the name, executable and a default identifier", async () => {
		await run(["build", "server.ts", "--name", "My Notes"]);
		let plist = await readFile(appPath("My Notes", "Contents", "Info.plist"), "utf8");

		expect(plist).toContain("<key>CFBundleName</key>\n\t<string>My Notes</string>");
		expect(plist).toContain("<key>CFBundleExecutable</key>\n\t<string>My Notes</string>");
		expect(plist).toContain("<string>dev.sdxc.desktop.my-notes</string>");
		expect(plist).toContain("<key>CFBundleShortVersionString</key>\n\t<string>0.0.1</string>");
	});

	test("copies the public folder into the assets", async () => {
		await run(["build", "server.ts", "--name", "Notes", "--public", "public", "--out", "build"]);

		expect(
			await readFile(
				join(FIXTURE.dir, "build", "Notes.app", "Contents", "Resources", "assets", "icon.svg"),
				"utf8",
			),
		).toBe("<svg/>");
	});

	test("prints the result as JSON with --json", async () => {
		let { code, stdout } = await run([
			"build",
			"server.ts",
			"--name",
			"Notes",
			"--identifier",
			"com.example.notes",
			"--json",
		]);

		expect(code).toBe(0);
		expect(JSON.parse(stdout)).toEqual({
			app: appPath("Notes"),
			executable: appPath("Notes", "Contents", "MacOS", "Notes"),
			name: "Notes",
			identifier: "com.example.notes",
			version: "0.0.1",
		});
	});

	test("exits 2 for a missing input before running anything", async () => {
		let { code, exec, stderr } = await run(["build", "missing.ts", "--name", "Notes"]);

		expect(code).toBe(2);
		expect(stderr).toContain("Cannot read");
		expect(exec).toEqual([]);
	});

	test("exits 2 for a name macOS cannot use", async () => {
		let { code } = await run(["build", "server.ts", "--name", "../Notes"]);

		expect(code).toBe(2);
	});

	test("exits 2 without --name or --config", async () => {
		let { code, stderr } = await run(["build", "server.ts"]);

		expect(code).toBe(2);
		expect(stderr).toContain("--name is required without --config");
	});

	test("exits 1 when a build step fails", async () => {
		let { code, stderr } = await invoke(cli, ["build", "server.ts", "--name", "Notes"], {
			cwd: FIXTURE.dir,
			interactive: false,
			exec: { [`bun build ${join(FIXTURE.dir, "server.ts")}`]: { code: 1 } },
		});

		expect(code).toBe(1);
		expect(stderr).toMatch(/bun \S+\/server-build\.ts failed/);
	});
});

describe("sdxc-desktop build --config", () => {
	test("reads the config by running it with bun from its folder", async () => {
		let { code, exec } = await run(["build", "server.ts", "--config", "config/app.ts"]);

		expect(code).toBe(0);
		expect(exec[0]?.command.slice(0, 2)).toEqual(["bun", "-e"]);
		expect(exec[0]?.command[2]).toContain(`file://${join(FIXTURE.dir, "config", "app.ts")}`);
		expect(exec[0]?.cwd).toBe(join(FIXTURE.dir, "config"));
	});

	test("writes the config to app.json with the flags applied over it", async () => {
		await run([
			"build",
			"server.ts",
			"--config",
			"config/app.ts",
			"--identifier",
			"com.example.beta",
		]);
		let written: unknown = JSON.parse(
			await readFile(appPath("Notes", "Contents", "Resources", "app.json"), "utf8"),
		);

		expect(written).toEqual({ ...CONFIG, identifier: "com.example.beta" });
	});

	test("writes each language's app.json and tables for a localized config", async () => {
		let localization = {
			source: "en",
			messages: { en: { file: "File", new: "New" }, es: { file: "Archivo", new: "Nuevo" } },
		};
		let menus = [
			{ label: "file", items: [{ type: "submenu", label: "new", items: [{ type: "separator" }] }] },
		];
		await run(["build", "server.ts", "--config", "config/app.ts"], {
			config: { ...CONFIG, fileTypes: [], localization, menus },
		});
		let resources = appPath("Notes", "Contents", "Resources");
		let spanish: unknown = JSON.parse(
			await readFile(join(resources, "es.lproj", "app.json"), "utf8"),
		);
		let plist = await readFile(appPath("Notes", "Contents", "Info.plist"), "utf8");

		expect(spanish).toMatchObject({
			menus: [{ label: "Archivo", items: [{ label: "Nuevo" }] }],
		});
		expect(spanish).not.toHaveProperty("localization");
		expect(await readFile(join(resources, "es.lproj", "DesktopHost.strings"), "utf8")).toContain(
			'"Edit" = "Edición";',
		);
		expect(plist).toContain(
			"<key>CFBundleLocalizations</key>\n\t<array>\n\t\t<string>en</string>\n\t\t<string>es</string>",
		);
		await expect(readFile(join(resources, "app.json"), "utf8")).rejects.toThrow();
	});

	test("refuses a localized config whose language lacks a key, before building", async () => {
		let localization = { source: "en", messages: { en: { file: "File" }, es: {} } };
		let result = await run(["build", "server.ts", "--config", "config/app.ts"], {
			config: { ...CONFIG, localization, menus: [{ label: "file", items: [] }] },
		});

		expect(result.code).toBe(2);
		expect(result.stderr).toContain("menus.0.label: es has no message file");
	});

	test("keeps keys the schema does not know, so newer config fields reach the host", async () => {
		await run(["build", "server.ts", "--config", "config/app.ts"], {
			config: { name: "Notes", identifier: "com.example.notes", future: { on: true } },
		});
		let written: unknown = JSON.parse(
			await readFile(appPath("Notes", "Contents", "Resources", "app.json"), "utf8"),
		);

		expect(written).toMatchObject({ future: { on: true }, version: "0.0.1" });
	});

	test("fills Info.plist from the config", async () => {
		await run(["build", "server.ts", "--config", "config/app.ts"]);
		let plist = await readFile(appPath("Notes", "Contents", "Info.plist"), "utf8");

		expect(plist).toContain("<key>CFBundleIdentifier</key>\n\t<string>com.example.notes</string>");
		expect(plist).toContain("<key>CFBundleShortVersionString</key>\n\t<string>2.1.0</string>");
		expect(plist).toContain(
			"<key>CFBundleURLSchemes</key>\n\t\t\t<array>\n\t\t\t\t<string>notes</string>",
		);
		expect(plist).toContain("<key>CFBundleTypeExtensions</key>");
		expect(plist).toContain("<key>CFBundleIconFile</key>\n\t<string>AppIcon</string>");
		expect(plist).toContain(
			"<key>NSHumanReadableCopyright</key>\n\t<string>© 2026 Example</string>",
		);
		expect(plist).toContain("<key>LSApplicationCategoryType</key>");
		expect(plist).toContain("<key>LSUIElement</key>\n\t<true/>");
	});

	test("makes the config's icon, relative to the config file, into AppIcon.icns", async () => {
		let { code, exec } = await run(["build", "server.ts", "--config", "config/app.ts"]);
		let icon = join(FIXTURE.dir, "config", "icon.png");

		expect(code).toBe(0);
		let sips = exec.filter((call) => call.command[0] === "sips");
		expect(sips[0]?.command.at(-1)).toBe(icon);
		expect(sips.slice(1).map((call) => call.command.slice(1, 4))).toEqual([
			["-z", "16", "16"],
			["-z", "32", "32"],
			["-z", "32", "32"],
			["-z", "64", "64"],
			["-z", "128", "128"],
			["-z", "256", "256"],
			["-z", "256", "256"],
			["-z", "512", "512"],
			["-z", "512", "512"],
			["-z", "1024", "1024"],
		]);
		let iconutil = exec.find((call) => call.command[0] === "iconutil");
		expect(iconutil?.command.slice(0, 3)).toEqual(["iconutil", "-c", "icns"]);
		expect(iconutil?.command.at(-1)).toBe(
			appPath("Notes", "Contents", "Resources", "AppIcon.icns"),
		);
	});

	test("exits 2 for an icon smaller than 1024px", async () => {
		let { code, stderr } = await run(["build", "server.ts", "--config", "config/app.ts"], {
			answer: (command) =>
				command[0] === "sips" && command[1] === "-g"
					? "format: png\n  pixelWidth: 512\n  pixelHeight: 512\n"
					: undefined,
		});

		expect(code).toBe(2);
		expect(stderr).toContain("square PNG of at least 1024px");
	});

	test("exits 2 for a config whose export is not an app config, naming each problem", async () => {
		let { code, exec, stderr } = await run(["build", "server.ts", "--config", "config/app.ts"], {
			config: { name: 42, menus: [{ label: "File", items: [{ type: "nope" }] }] },
		});

		expect(code).toBe(2);
		expect(stderr).toContain("does not default-export an app config");
		expect(stderr).toContain("name:");
		expect(stderr).toContain("identifier:");
		expect(exec).toHaveLength(1);
	});

	test("exits 2 for a context menu entry or a shortcut of the wrong shape", async () => {
		let { code, stderr } = await run(["build", "server.ts", "--config", "config/app.ts"], {
			config: {
				name: "Notes",
				identifier: "com.example.notes",
				commands: { capture: { label: "Capture", shortcut: "hyper+x" } },
				contextMenus: { note: [{ type: "nope" }] },
			},
		});

		expect(code).toBe(2);
		expect(stderr).toContain("commands.capture.shortcut:");
		expect(stderr).toContain("contextMenus.note.0");
	});

	test("exits 2 for a config bun cannot run", async () => {
		let { code, stderr } = await run(["build", "server.ts", "--config", "config/app.ts"], {
			answer: (command) => (command[1] === "-e" ? { code: 1 } : undefined),
		});

		expect(code).toBe(2);
		expect(stderr).toContain("Cannot run");
	});

	test("builds and signs the widgets extension before signing the app", async () => {
		let { code, exec } = await run(["build", "server.ts", "--config", "config/app.ts"], {
			config: {
				name: "Notes",
				identifier: "com.example.notes",
				widgets: { recent: { title: "Recent", description: "Recent notes", families: ["small"] } },
			},
		});
		let signed = exec
			.filter((call) => call.command[0] === "codesign" && call.command[1] === "--force")
			.map((call) => call.command.at(-1));

		expect(code).toBe(0);
		expect(signed).toHaveLength(2);
		expect(signed[0]).toContain(join("Contents", "PlugIns"));
		expect(signed[1]).toBe(appPath("Notes"));
	});

	test("exits 2 for a missing config file", async () => {
		let { code, exec } = await run(["build", "server.ts", "--config", "missing.ts"]);

		expect(code).toBe(2);
		expect(exec).toEqual([]);
	});
});

describe("sdxc-desktop build --universal and --sign", () => {
	test("compiles one slice per architecture and joins them with lipo", async () => {
		let { code, exec } = await run(["build", "server.ts", "--name", "Notes", "--universal"]);
		let swiftc = exec.filter((call) => call.command[0] === "swiftc");
		let lipo = exec.find((call) => call.command[0] === "lipo");

		expect(code).toBe(0);
		expect(swiftc.map((call) => call.command[2])).toEqual([
			"arm64-apple-macosx14.0",
			"x86_64-apple-macosx14.0",
		]);
		expect(lipo?.command.slice(0, 2)).toEqual(["lipo", "-create"]);
		expect(lipo?.command.slice(-2)).toEqual([
			"-output",
			appPath("Notes", "Contents", "MacOS", "Notes"),
		]);
	});

	test("compiles the bun runtime's server into a helper signed with allow-jit before the app", async () => {
		let entitlements = "";
		let { code, exec } = await run(
			["build", "server.ts", "--config", "config/app.ts", "--sign", "Developer ID Application: X"],
			{
				config: { name: "Notes", identifier: "com.example.notes", runtime: "bun" },
				answer(command) {
					let file = command[command.indexOf("--entitlements") + 1];
					if (command[0] === "codesign" && file?.endsWith("helper.entitlements")) {
						entitlements = readFileSync(file, "utf8");
					}
					return undefined;
				},
			},
		);
		let helper = appPath("Notes", "Contents", "Helpers", "Notes Server");
		let compile = exec.find((call) => call.command.includes("--compile"));
		let signed = exec
			.filter((call) => call.command[0] === "codesign" && call.command[1] === "--force")
			.map((call) => call.command.at(-1));
		let written = JSON.parse(
			await readFile(appPath("Notes", "Contents", "Resources", "app.json"), "utf8"),
		);

		expect(code).toBe(0);
		expect(compile?.command).toContain(`--outfile=${helper}`);
		expect(compile?.command.some((arg) => arg.startsWith("--target=bun-darwin-"))).toBe(true);
		expect(exec.some((call) => call.command.includes("--entry-naming=server.[ext]"))).toBe(false);
		expect(signed).toEqual([helper, appPath("Notes")]);
		expect(entitlements).toContain("com.apple.security.cs.allow-jit");
		expect(entitlements).not.toContain("com.apple.security.inherit");
		expect(Reflect.get(Object(written), "runtime")).toBe("bun");
	});

	test("compiles a universal bun helper per architecture and joins it with lipo", async () => {
		let { code, exec } = await run(
			["build", "server.ts", "--config", "config/app.ts", "--universal"],
			{ config: { name: "Notes", identifier: "com.example.notes", runtime: "bun" } },
		);
		let targets = exec
			.filter((call) => call.command.includes("--compile"))
			.map((call) => call.command.find((arg) => arg.startsWith("--target=")));
		let lipos = exec
			.filter((call) => call.command[0] === "lipo")
			.map((call) => call.command.at(-1));

		expect(code).toBe(0);
		expect(targets).toEqual(["--target=bun-darwin-arm64", "--target=bun-darwin-x64"]);
		expect(lipos).toContain(appPath("Notes", "Contents", "Helpers", "Notes Server"));
	});

	test("signs a sandboxed app's bun helper to inherit the sandbox", async () => {
		let entitlements = "";
		let { code } = await run(["build", "server.ts", "--config", "config/app.ts", "--sign", "-"], {
			config: { name: "Notes", identifier: "com.example.notes", runtime: "bun", sandbox: true },
			answer(command) {
				let file = command[command.indexOf("--entitlements") + 1];
				if (command[0] === "codesign" && file?.endsWith("helper.entitlements")) {
					entitlements = readFileSync(file, "utf8");
				}
				return undefined;
			},
		});

		expect(code).toBe(0);
		expect(entitlements).toContain("com.apple.security.inherit");
		expect(entitlements).toContain("com.apple.security.app-sandbox");
	});

	test("signs with a real identity using a timestamp and the hardened runtime", async () => {
		let { exec } = await run([
			"build",
			"server.ts",
			"--name",
			"Notes",
			"--sign",
			"Developer ID Application: Example (TEAM)",
		]);
		let codesign = exec.find((call) => call.command[0] === "codesign");

		expect(codesign?.command.slice(0, 5)).toEqual([
			"codesign",
			"--force",
			"--timestamp",
			"--options",
			"runtime",
		]);
		expect(codesign?.command.slice(-2)).toEqual([
			"Developer ID Application: Example (TEAM)",
			appPath("Notes"),
		]);
	});

	test("signs the app and its widgets with the keychain's Apple Development certificate by default", async () => {
		let { code, exec, stderr } = await run(["build", "server.ts", "--config", "config/app.ts"], {
			config: {
				name: "Notes",
				identifier: "com.example.notes",
				widgets: { recent: { title: "Recent", description: "Recent notes", families: ["small"] } },
			},
			answer: (command) => (command[0] === "security" ? KEYCHAIN : undefined),
		});
		let signed = exec
			.filter((call) => call.command[0] === "codesign" && call.command[1] === "--force")
			.map((call) => call.command[call.command.indexOf("--sign") + 1]);

		expect(code).toBe(0);
		expect(signed).toEqual([DEVELOPMENT_HASH, DEVELOPMENT_HASH]);
		expect(stderr).toContain("Signing with Apple Development: Jane Doe (ABCDE12345)");
	});

	test("signs ad hoc with --sign - even when the keychain has a certificate", async () => {
		let { exec } = await run(["build", "server.ts", "--name", "Notes", "--sign", "-"], {
			answer: (command) => (command[0] === "security" ? KEYCHAIN : undefined),
		});

		expect(exec.some((call) => call.command[0] === "security")).toBe(false);
		expect(exec.find((call) => call.command[0] === "codesign")?.command).toContain("-");
	});

	test("signs ad hoc when the keychain cannot be read", async () => {
		let { code, exec, stderr } = await run(["build", "server.ts", "--name", "Notes"], {
			answer: (command) => (command[0] === "security" ? { code: 1 } : undefined),
		});

		expect(code).toBe(0);
		expect(exec.find((call) => call.command[0] === "codesign")?.command.slice(-2)).toEqual([
			"-",
			appPath("Notes"),
		]);
		expect(stderr).toContain("Signing ad hoc");
	});

	test("exits 1 when the signature does not verify", async () => {
		let { code, stderr } = await run(["build", "server.ts", "--name", "Notes"], {
			answer: (command) => (command[1] === "--verify" ? { code: 3 } : undefined),
		});

		expect(code).toBe(1);
		expect(stderr).toContain("codesign --verify failed");
	});
});

/** A config declaring one service and one intent. */
const NATIVE_CONFIG = {
	name: "Notes",
	identifier: "com.example.notes",
	services: { "save-as-note": { label: "New Note From Selection", sendTypes: ["text"] } },
	intents: {
		"add-note": {
			title: "Add Note",
			parameters: { text: { title: "Text", type: "string" } },
			phrases: ["Add a note in {app}"],
		},
	},
};

describe("sdxc-desktop build with services and intents", () => {
	test("writes NSServices into Info.plist", async () => {
		let { code } = await run(["build", "server.ts", "--config", "config/app.ts"], {
			config: NATIVE_CONFIG,
		});
		let plist = await readFile(appPath("Notes", "Contents", "Info.plist"), "utf8");

		expect(code).toBe(0);
		expect(plist).toContain("<string>New Note From Selection</string>");
		expect(plist).toContain("<string>sdxcService</string>");
	});

	test("compiles the generated intents with constant values, then extracts their metadata", async () => {
		let { code, exec } = await run(
			["build", "server.ts", "--config", "config/app.ts", "--universal"],
			{
				config: NATIVE_CONFIG,
				answer: (command) => {
					if (command[1] === "--find") return "/Toolchains/Xcode.xctoolchain/usr/bin/swiftc\n";
					if (command[0] === "xcodebuild") return "Xcode 27.2\nBuild version 27B52\n";
					return undefined;
				},
			},
		);
		let swiftc = exec.filter((call) => call.command[0] === "swiftc");
		let processor = exec.find((call) => call.command[1] === "appintentsmetadataprocessor");
		let order = exec.map((call) =>
			call.command[0] === "xcrun" ? call.command[1] : call.command[0],
		);

		expect(code).toBe(0);
		expect(swiftc[0]?.command).toContain("-emit-const-values-path");
		expect(swiftc[0]?.command).toContain("-const-gather-protocols-file");
		expect(swiftc[1]?.command).not.toContain("-emit-const-values-path");
		for (let call of swiftc) {
			expect(call.command.join(" ")).toContain("-module-name DesktopHost");
			expect(call.command.at(-1)).toMatch(/Intents\.swift$/);
		}
		expect(processor?.command).toEqual(
			expect.arrayContaining([
				"--output",
				appPath("Notes", "Contents", "Resources"),
				"--toolchain-dir",
				"/Toolchains/Xcode.xctoolchain",
				"--module-name",
				"DesktopHost",
				"--xcode-version",
				"27B52",
				"--target-triple",
				"arm64-apple-macosx14.0",
			]),
		);
		expect(order.indexOf("appintentsmetadataprocessor")).toBeGreaterThan(order.indexOf("lipo"));
		expect(order.indexOf("appintentsmetadataprocessor")).toBeLessThan(order.indexOf("codesign"));
	});

	test("compiles the host without intent flags when the config declares no intents", async () => {
		let { exec } = await run(["build", "server.ts", "--config", "config/app.ts"]);
		let swiftc = exec.find((call) => call.command[0] === "swiftc");

		expect(swiftc?.command).not.toContain("-module-name");
		expect(exec.some((call) => call.command[1] === "appintentsmetadataprocessor")).toBe(false);
	});

	test("exits 2 before building for an intent phrase that does not name the app", async () => {
		let { code, exec, stderr } = await run(["build", "server.ts", "--config", "config/app.ts"], {
			config: {
				...NATIVE_CONFIG,
				intents: { "add-note": { title: "Add", phrases: ["Add a note"] } },
			},
		});

		expect(code).toBe(2);
		expect(stderr).toContain("{app}");
		expect(exec.map((call) => call.command[0])).toEqual(["bun"]);
	});

	test("exits 1 when the metadata processor fails", async () => {
		let { code, stderr } = await run(["build", "server.ts", "--config", "config/app.ts"], {
			config: NATIVE_CONFIG,
			answer: (command) => (command[1] === "appintentsmetadataprocessor" ? { code: 1 } : undefined),
		});

		expect(code).toBe(1);
		expect(stderr).toContain("appintentsmetadataprocessor failed");
	});
});
