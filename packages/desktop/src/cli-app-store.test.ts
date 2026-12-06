/**
 * Tests for distribution: `build --app-store`, `--profile` and `capabilities` on direct
 * builds, `sandbox` and `permissions`, `package --pkg` and `upload`, through `invoke()`
 * with `security`, `plutil`, `codesign`, `productbuild` and `altool` answered by the test.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { ExecOutput } from "@sdxc/cli";
import type { Result } from "@sdxc/result";

import { ExecError } from "@sdxc/cli";
import { invoke } from "@sdxc/cli/test";
import { failure, success } from "@sdxc/result";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { cli } from "./cli.js";

/** The directory each test runs in, and the entitlements the last `codesign --force` was handed. */
const FIXTURE = { dir: "", entitlements: "" };

/** The SHA-1 of the Apple Distribution certificate in {@link KEYCHAIN}. */
const DISTRIBUTION_HASH = "3333333333333333333333333333333333333333";

/** `security find-identity -v` output with development, distribution and installer certificates. */
const KEYCHAIN = [
	'  1) 1111111111111111111111111111111111111111 "Apple Development: Jane Doe (ABCDE12345)"',
	`  2) ${DISTRIBUTION_HASH} "Apple Distribution: Example Inc. (ABCDE12345)"`,
	'  3) 4444444444444444444444444444444444444444 "3rd Party Mac Developer Installer: Example Inc. (ABCDE12345)"',
	"     3 valid identities found",
	"",
].join("\n");

/** A config an App Store build accepts: a category and two declared permissions. */
const CONFIG = {
	name: "Notes",
	identifier: "com.example.notes",
	version: "1.0.0",
	category: "public.app-category.productivity",
	permissions: { camera: "Attach photos to notes.", location: "Tag notes with a place." },
};

/** The entitlements `plutil -extract Entitlements json` reads from the profile. */
const PROFILE = {
	"com.apple.application-identifier": "ABCDE12345.com.example.notes",
	"com.apple.developer.team-identifier": "ABCDE12345",
	"keychain-access-groups": ["ABCDE12345.*"],
};

beforeEach(async () => {
	FIXTURE.dir = await mkdtemp(join(tmpdir(), "sdxc-desktop-app-store-"));
	FIXTURE.entitlements = "";
	await writeFile(join(FIXTURE.dir, "server.ts"), "export {};\n");
	await writeFile(join(FIXTURE.dir, "app.ts"), "export default {};\n");
	await writeFile(join(FIXTURE.dir, "Notes.provisionprofile"), "signed profile");
	await mkdir(join(FIXTURE.dir, "dist", "Notes.app", "Contents"), { recursive: true });
	await writeFile(join(FIXTURE.dir, "dist", "Notes.app", "Contents", "Info.plist"), "<plist/>");
	await writeFile(join(FIXTURE.dir, "Notes-1.0.0.pkg"), "pkg");
});

afterEach(async () => {
	await rm(FIXTURE.dir, { recursive: true, force: true });
});

/** How a fake tool answers: stdout text, or an exit code for a failing tool. */
type Answer = string | { code: number };

/** What a run overrides: the config `bun -e` prints, the profile, the keychain, the environment. */
interface RunOptions {
	config?: unknown;
	profile?: unknown;
	expires?: string;
	keychain?: string;
	env?: Record<string, string>;
	answer?: (command: readonly string[]) => Answer | undefined;
}

/** Runs `sdxc-desktop`, keeping the entitlements each `codesign --force` was handed. */
function run(argv: string[], options: RunOptions = {}) {
	return invoke(cli, argv, {
		cwd: FIXTURE.dir,
		interactive: false,
		env: options.env ?? {},
		async exec(command: readonly string[]) {
			if (command[0] === "codesign" && command[1] === "--force") {
				let index = command.indexOf("--entitlements");
				FIXTURE.entitlements = await readFile(command[index + 1] ?? "", "utf8");
			}
			return reply(command, options.answer?.(command) ?? defaultAnswer(command, options));
		},
	});
}

/** The answer a tool gives when the test does not override it. */
function defaultAnswer(command: readonly string[], options: RunOptions): Answer {
	if (command[0] === "xcrun" && command[1] === "--sdk") return "/SDKs/MacOSX.sdk\n";
	if (command[0] === "bun" && command[1] === "-e") return JSON.stringify(options.config ?? CONFIG);
	if (command[0] === "security" && command[1] === "find-identity") {
		return options.keychain ?? KEYCHAIN;
	}
	if (command[0] === "plutil" && command[2] === "Entitlements") {
		return JSON.stringify(options.profile ?? PROFILE);
	}
	if (command[0] === "plutil" && command[2] === "ExpirationDate") {
		return `${options.expires ?? "2099-01-01T00:00:00Z"}\n`;
	}
	if (command[0] === "plutil" && command[2] === "CFBundleShortVersionString") return "1.0.0\n";
	return "";
}

function reply(command: readonly string[], answer: Answer): Result<ExecOutput, ExecError> {
	if (typeof answer === "string") {
		return success({ code: 0, stdout: answer, stderr: "", output: answer });
	}
	return failure(
		new ExecError(`exited ${answer.code}`, { command, code: answer.code, stderr: "boom" }),
	);
}

/** `<key>name</key>` followed by `<true/>`, as the entitlements list a granted capability. */
function granted(name: string): string {
	return `<key>${name}</key>\n\t<true/>`;
}

/** The arguments of an App Store build with the config and profile above. */
const APP_STORE_BUILD = [
	"build",
	"server.ts",
	"--config",
	"app.ts",
	"--app-store",
	"--profile",
	"Notes.provisionprofile",
];

describe("sdxc-desktop build --app-store", () => {
	test("sandboxes the app, embeds the profile and signs with the distribution certificate", async () => {
		let { code, exec } = await run(APP_STORE_BUILD);
		let contents = join(FIXTURE.dir, "dist", "Notes.app", "Contents");
		let codesign = exec.find((call) => call.command[0] === "codesign");

		expect(code).toBe(0);
		expect(exec.slice(0, 4).map((call) => call.command.slice(0, 3))).toEqual([
			["bun", "-e", expect.any(String)],
			["security", "cms", "-D"],
			["plutil", "-extract", "Entitlements"],
			["plutil", "-extract", "ExpirationDate"],
		]);
		expect(codesign?.command.slice(-2)).toEqual([
			DISTRIBUTION_HASH,
			join(FIXTURE.dir, "dist", "Notes.app"),
		]);
		expect(await readFile(join(contents, "embedded.provisionprofile"), "utf8")).toBe(
			"signed profile",
		);
		for (let name of [
			"com.apple.security.app-sandbox",
			"com.apple.security.network.client",
			"com.apple.security.files.user-selected.read-write",
			"com.apple.security.files.downloads.read-write",
			"com.apple.security.device.camera",
			"com.apple.security.personal-information.location",
		]) {
			expect(FIXTURE.entitlements).toContain(granted(name));
		}
		expect(FIXTURE.entitlements).toContain(
			"<key>com.apple.application-identifier</key>\n\t<string>ABCDE12345.com.example.notes</string>",
		);
		expect(FIXTURE.entitlements).toContain(
			"<key>com.apple.developer.team-identifier</key>\n\t<string>ABCDE12345</string>",
		);
		expect(FIXTURE.entitlements).not.toContain("keychain-access-groups");
		let info = await readFile(join(contents, "Info.plist"), "utf8");
		expect(info).toContain(
			"<key>NSCameraUsageDescription</key>\n\t<string>Attach photos to notes.</string>",
		);
		expect(info).toContain("<key>NSLocationWhenInUseUsageDescription</key>");
	});

	test("accepts a wildcard profile for the team", async () => {
		let { code } = await run(APP_STORE_BUILD, {
			profile: { ...PROFILE, "com.apple.application-identifier": "ABCDE12345.*" },
		});

		expect(code).toBe(0);
		expect(FIXTURE.entitlements).toContain("<string>ABCDE12345.com.example.notes</string>");
	});

	test.each([
		["no profile", APP_STORE_BUILD.slice(0, -2), {}, "--app-store needs --profile"],
		[
			"a config without a category",
			APP_STORE_BUILD,
			{ config: { ...CONFIG, category: undefined } },
			"category",
		],
		[
			"widgets",
			APP_STORE_BUILD,
			{
				config: {
					...CONFIG,
					widgets: { recent: { title: "Recent", description: "", families: [] } },
				},
			},
			"widgets",
		],
		[
			"an update feed",
			APP_STORE_BUILD,
			{ config: { ...CONFIG, updateFeed: "https://example.com/feed.json" } },
			"remove updateFeed",
		],
		[
			"a profile for another app",
			APP_STORE_BUILD,
			{
				profile: { ...PROFILE, "com.apple.application-identifier": "ABCDE12345.com.example.other" },
			},
			"is for ABCDE12345.com.example.other, not ABCDE12345.com.example.notes",
		],
		[
			"an expired profile",
			APP_STORE_BUILD,
			{ expires: "2020-01-01T00:00:00Z" },
			"expired on 2020-01-01",
		],
		[
			"a keychain without a distribution certificate",
			APP_STORE_BUILD,
			{
				keychain:
					'  1) 1111111111111111111111111111111111111111 "Apple Development: Jane Doe (ABCDE12345)"\n',
			},
			"no Apple Distribution certificate",
		],
		["an ad hoc signature", [...APP_STORE_BUILD, "--sign", "-"], {}, "cannot sign ad hoc"],
	] satisfies [string, string[], RunOptions, string][])(
		"exits 2 before writing anything for %s",
		async (_case, argv, options, message) => {
			let { code, exec, stderr } = await run(argv, options);

			expect(code).toBe(2);
			expect(stderr).toContain(message);
			expect(exec.some((call) => call.command[0] === "swiftc")).toBe(false);
		},
	);

	test("checks the config's capabilities against the App Store profile", async () => {
		let { code, stderr } = await run(APP_STORE_BUILD, {
			config: { ...CONFIG, capabilities: ["weatherkit"] },
		});

		expect(code).toBe(2);
		expect(stderr).toContain("does not grant WeatherKit");
	});
});

/** A direct build signed with a Developer ID certificate, embedding a profile. */
const DIRECT_BUILD = [
	"build",
	"server.ts",
	"--config",
	"app.ts",
	"--sign",
	"Developer ID Application: Example Inc. (ABCDE12345)",
	"--profile",
	"Notes.provisionprofile",
];

describe("sdxc-desktop build --profile on a direct build", () => {
	test("embeds the profile and repeats its identifiers without sandboxing", async () => {
		let { code, exec } = await run(DIRECT_BUILD);
		let contents = join(FIXTURE.dir, "dist", "Notes.app", "Contents");

		expect(code).toBe(0);
		expect(exec.find((call) => call.command[0] === "codesign")?.command).toContain(
			"Developer ID Application: Example Inc. (ABCDE12345)",
		);
		expect(await readFile(join(contents, "embedded.provisionprofile"), "utf8")).toBe(
			"signed profile",
		);
		expect(FIXTURE.entitlements).toContain(
			"<key>com.apple.application-identifier</key>\n\t<string>ABCDE12345.com.example.notes</string>",
		);
		expect(FIXTURE.entitlements).not.toContain("com.apple.security.app-sandbox");
	});

	test("grants and compiles the capabilities the profile enables", async () => {
		let { code, exec } = await run(DIRECT_BUILD, {
			config: {
				...CONFIG,
				capabilities: ["weatherkit", "shazamkit", "musickit"],
				permissions: { ...CONFIG.permissions, appleMusic: "Play songs from notes." },
			},
			profile: { ...PROFILE, "com.apple.developer.weatherkit": true },
		});
		let swiftc = exec.find((call) => call.command[0] === "swiftc")?.command.join(" ");

		expect(code).toBe(0);
		expect(FIXTURE.entitlements).toContain(granted("com.apple.developer.weatherkit"));
		expect(swiftc).toContain("-D DESKTOP_WEATHERKIT -D DESKTOP_SHAZAMKIT -D DESKTOP_MUSICKIT");
		let info = await readFile(
			join(FIXTURE.dir, "dist", "Notes.app", "Contents", "Info.plist"),
			"utf8",
		);
		expect(info).toContain(
			"<key>NSAppleMusicUsageDescription</key>\n\t<string>Play songs from notes.</string>",
		);
	});

	test.each([
		[
			"a profile that lacks the WeatherKit entitlement",
			DIRECT_BUILD,
			{ config: { ...CONFIG, capabilities: ["weatherkit"] } },
			"Notes.provisionprofile does not grant WeatherKit",
		],
		[
			"MusicKit without the Apple Music reason",
			DIRECT_BUILD,
			{ config: { ...CONFIG, capabilities: ["musickit"] } },
			"needs permissions.appleMusic",
		],
		[
			"a profile for another app",
			DIRECT_BUILD,
			{
				profile: { ...PROFILE, "com.apple.application-identifier": "ABCDE12345.com.example.other" },
			},
			"is for ABCDE12345.com.example.other",
		],
		[
			"an ad hoc signature",
			[
				"build",
				"server.ts",
				"--config",
				"app.ts",
				"--sign",
				"-",
				"--profile",
				"Notes.provisionprofile",
			],
			{},
			"--profile cannot sign ad hoc",
		],
	] satisfies [string, string[], RunOptions, string][])(
		"exits 2 before compiling for %s",
		async (_case, argv, options, message) => {
			let { code, exec, stderr } = await run(argv, options);

			expect(code).toBe(2);
			expect(stderr).toContain(message);
			expect(exec.some((call) => call.command[0] === "swiftc")).toBe(false);
		},
	);
});

describe("sdxc-desktop build entitlements", () => {
	test("a direct build grants only the declared permissions' resource access", async () => {
		let { code } = await run(["build", "server.ts", "--config", "app.ts", "--sign", "-"]);

		expect(code).toBe(0);
		expect(FIXTURE.entitlements).toContain(granted("com.apple.security.device.camera"));
		expect(FIXTURE.entitlements).not.toContain("com.apple.security.app-sandbox");
		expect(FIXTURE.entitlements).not.toContain("com.apple.application-identifier");
	});

	test("a config with sandbox runs a direct build in the App Sandbox", async () => {
		let { code } = await run(["build", "server.ts", "--config", "app.ts", "--sign", "-"], {
			config: { ...CONFIG, sandbox: true },
		});

		expect(code).toBe(0);
		expect(FIXTURE.entitlements).toContain(granted("com.apple.security.app-sandbox"));
		expect(FIXTURE.entitlements).toContain(granted("com.apple.security.network.client"));
		expect(FIXTURE.entitlements).toContain(granted("com.apple.security.network.server"));
		expect(FIXTURE.entitlements).not.toContain("com.apple.application-identifier");
	});
});

describe("sdxc-desktop package --pkg", () => {
	test("writes an installer package signed with the keychain's App Store installer certificate", async () => {
		let { code, exec, stdout } = await run(["package", "dist/Notes.app", "--pkg", "--json"]);
		let app = join(FIXTURE.dir, "dist", "Notes.app");
		let pkg = join(FIXTURE.dir, "dist", "Notes-1.0.0.pkg");

		expect(code).toBe(0);
		expect(exec.find((call) => call.command[0] === "security")?.command).toEqual([
			"security",
			"find-identity",
			"-v",
		]);
		expect(exec.find((call) => call.command[0] === "productbuild")?.command).toEqual([
			"productbuild",
			"--component",
			app,
			"/Applications",
			"--sign",
			"3rd Party Mac Developer Installer: Example Inc. (ABCDE12345)",
			pkg,
		]);
		expect(exec.some((call) => call.command[0] === "hdiutil")).toBe(false);
		expect(JSON.parse(stdout)).toEqual({ app, name: "Notes", version: "1.0.0", pkg });
	});

	test("signs with --installer-sign without reading the keychain", async () => {
		let { code, exec } = await run([
			"package",
			"dist/Notes.app",
			"--pkg",
			"--installer-sign",
			"Developer ID Installer: Example Inc. (ABCDE12345)",
		]);

		expect(code).toBe(0);
		expect(exec.some((call) => call.command[0] === "security")).toBe(false);
		expect(exec.find((call) => call.command[0] === "productbuild")?.command).toContain(
			"Developer ID Installer: Example Inc. (ABCDE12345)",
		);
	});

	test("exits 2 when the keychain has no installer certificate", async () => {
		let { code, stderr } = await run(["package", "dist/Notes.app", "--pkg"], { keychain: "" });

		expect(code).toBe(2);
		expect(stderr).toContain("no installer certificate");
	});

	test("exits 1 when productbuild fails", async () => {
		let { code } = await run(["package", "dist/Notes.app", "--pkg"], {
			answer: (command) => (command[0] === "productbuild" ? { code: 1 } : undefined),
		});

		expect(code).toBe(1);
	});
});

describe("sdxc-desktop upload", () => {
	test("uploads with an API key", async () => {
		let { code, exec, stdout } = await run([
			"upload",
			"Notes-1.0.0.pkg",
			"--api-key",
			"ABC123",
			"--api-issuer",
			"issuer-1",
			"--json",
		]);
		let pkg = join(FIXTURE.dir, "Notes-1.0.0.pkg");

		expect(code).toBe(0);
		expect(exec.map((call) => call.command)).toEqual([
			[
				"xcrun",
				"altool",
				"--upload-app",
				"-f",
				pkg,
				"-t",
				"macos",
				"--api-key",
				"ABC123",
				"--api-issuer",
				"issuer-1",
			],
		]);
		expect(JSON.parse(stdout)).toEqual({ file: pkg, uploaded: true });
	});

	test("hands altool the password's variable name, never its value", async () => {
		let { code, exec } = await run(
			[
				"upload",
				"Notes-1.0.0.pkg",
				"--apple-id",
				"me@example.com",
				"--password-env",
				"ASC_PASSWORD",
			],
			{ env: { ASC_PASSWORD: "secret-value" } },
		);
		let command = exec[0]?.command ?? [];

		expect(code).toBe(0);
		expect(command.slice(-4)).toEqual(["-u", "me@example.com", "-p", "@env:ASC_PASSWORD"]);
		expect(command.join(" ")).not.toContain("secret-value");
	});

	test("reads the password from a keychain item", async () => {
		let { exec } = await run([
			"upload",
			"Notes-1.0.0.pkg",
			"--apple-id",
			"me@example.com",
			"--keychain-item",
			"ASC",
		]);

		expect(exec[0]?.command.slice(-2)).toEqual(["-p", "@keychain:ASC"]);
	});

	test.each([
		[
			"an empty password variable",
			["--apple-id", "a@b.com", "--password-env", "MISSING"],
			"MISSING is empty",
		],
		["no credentials", [], "Pass --api-key"],
		["an API key without its issuer", ["--api-key", "ABC123"], "--api-issuer"],
	])("exits 2 for %s", async (_case, flags, message) => {
		let { code, exec, stderr } = await run(["upload", "Notes-1.0.0.pkg", ...flags]);

		expect(code).toBe(2);
		expect(stderr).toContain(message);
		expect(exec).toEqual([]);
	});

	test("exits 2 for a file that is no installer package", async () => {
		let { code } = await run(["upload", "dist/Notes.app", "--api-key", "A", "--api-issuer", "B"]);

		expect(code).toBe(2);
	});

	test("exits 1 when altool rejects the upload", async () => {
		let { code } = await run(["upload", "Notes-1.0.0.pkg", "--api-key", "A", "--api-issuer", "B"], {
			answer: (command) => (command[1] === "altool" ? { code: 1 } : undefined),
		});

		expect(code).toBe(1);
	});
});
