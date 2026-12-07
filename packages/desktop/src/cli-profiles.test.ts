/**
 * Tests for finding an installed provisioning profile when a config declares capabilities
 * and `build` gets no `--profile`: the profile folders live in a temporary home, and
 * `security`, `plutil` and `system_profiler` answer from the profiles the test installs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";

import type { ExecOutput } from "@sdxc/cli";
import type { Result } from "@sdxc/result";

import { ExecError } from "@sdxc/cli";
import { invoke } from "@sdxc/cli/test";
import { failure, success } from "@sdxc/result";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { cli } from "./cli.js";

/** The test's working directory and home, and which profile each decoded file came from. */
const FIXTURE = { dir: "", home: "", decoded: new Map<string, string>() };

/** The bytes of each certificate, standing in for the DER data a profile lists. */
const CERTIFICATES = {
	developerId: "developer-id-cert",
	development: "development-cert",
	distribution: "distribution-cert",
};

/** The SHA-1 `security find-identity` prints for a certificate's bytes. */
function hash(bytes: string): string {
	return createHash("sha1").update(bytes).digest("hex").toUpperCase();
}

/** Each identity's name and the certificate bytes the keychain holds under it. */
const IDENTITIES = [
	{ name: "Apple Development: Jane Doe (ZYXWV98765)", bytes: CERTIFICATES.development },
	{ name: "Developer ID Application: Example Inc. (ABCDE12345)", bytes: CERTIFICATES.developerId },
	{ name: "Apple Distribution: Example Inc. (ABCDE12345)", bytes: CERTIFICATES.distribution },
];

/** Certificates the keychain holds beside the identities, such as an expired one renewed under the same name. */
const EXTRA_CERTIFICATES: { name: string; bytes: string }[] = [];

/** `security find-certificate -a -Z -p -c <name>` output: every certificate with that name. */
function findCertificate(name: string): string {
	return [...EXTRA_CERTIFICATES, ...IDENTITIES]
		.filter((entry) => entry.name === name)
		.map(
			(entry) =>
				`SHA-256 hash: ${"0".repeat(64)}\nSHA-1 hash: ${hash(entry.bytes)}\n-----BEGIN CERTIFICATE-----\n${Buffer.from(entry.bytes).toString("base64")}\n-----END CERTIFICATE-----\n`,
		)
		.join("");
}

/** `security find-identity -v` output listing all three certificates. */
const KEYCHAIN = [
	`  1) ${hash(CERTIFICATES.development)} "Apple Development: Jane Doe (ZYXWV98765)"`,
	`  2) ${hash(CERTIFICATES.developerId)} "Developer ID Application: Example Inc. (ABCDE12345)"`,
	`  3) ${hash(CERTIFICATES.distribution)} "Apple Distribution: Example Inc. (ABCDE12345)"`,
	"     3 valid identities found",
	"",
].join("\n");

/** This Mac's provisioning UDID, as `system_profiler` prints it. */
const THIS_MAC = "00008103-000A1B2C3D4E5F60";

/** A config declaring every capability, with the reasons they need. */
const CONFIG = {
	name: "Notes",
	identifier: "com.example.notes",
	category: "public.app-category.productivity",
	capabilities: ["musickit", "shazamkit", "weatherkit"],
	permissions: { microphone: "Recognize songs.", appleMusic: "Play songs." },
};

/** What a test installs: one decoded profile's keys, absent ones failing to extract. */
interface FakeProfile {
	Name: string;
	Platform?: string[];
	ExpirationDate?: string;
	Entitlements?: Record<string, unknown>;
	DeveloperCertificates?: string[];
	ProvisionsAllDevices?: boolean;
	ProvisionedDevices?: string[];
}

/** The profiles installed in the current test, by file name. */
const INSTALLED = new Map<string, FakeProfile>();

/** A macOS profile for the app, granting WeatherKit, valid until 2099. */
function profile(name: string, overrides: Partial<FakeProfile> = {}): FakeProfile {
	return {
		Name: name,
		Platform: ["OSX"],
		ExpirationDate: "2099-01-01T00:00:00Z",
		Entitlements: {
			"com.apple.application-identifier": "ABCDE12345.com.example.notes",
			"com.apple.developer.team-identifier": "ABCDE12345",
			"com.apple.developer.weatherkit": true,
		},
		DeveloperCertificates: [CERTIFICATES.developerId],
		ProvisionsAllDevices: true,
		...overrides,
	};
}

/** Installs `fake` as `file` in Xcode's profile folder, or the older one with `legacy`. */
async function install(file: string, fake: FakeProfile, legacy = false): Promise<void> {
	let folder = legacy
		? join(FIXTURE.home, "Library", "MobileDevice", "Provisioning Profiles")
		: join(FIXTURE.home, "Library", "Developer", "Xcode", "UserData", "Provisioning Profiles");
	await mkdir(folder, { recursive: true });
	await writeFile(join(folder, file), `signed ${file}`);
	INSTALLED.set(file, fake);
}

beforeEach(async () => {
	FIXTURE.dir = await mkdtemp(join(tmpdir(), "sdxc-desktop-profiles-"));
	FIXTURE.home = join(FIXTURE.dir, "home");
	FIXTURE.decoded.clear();
	INSTALLED.clear();
	EXTRA_CERTIFICATES.length = 0;
	await writeFile(join(FIXTURE.dir, "server.ts"), "export {};\n");
	await writeFile(join(FIXTURE.dir, "app.ts"), "export default {};\n");
});

afterEach(async () => {
	await rm(FIXTURE.dir, { recursive: true, force: true });
});

/** A tool's answer: stdout, or a failing exit. */
type Answer = string | { code: number };

/** Runs `sdxc-desktop` with the temporary home and the installed profiles. */
function run(argv: string[], config: unknown = CONFIG) {
	return invoke(cli, argv, {
		cwd: FIXTURE.dir,
		interactive: false,
		env: { HOME: FIXTURE.home },
		async exec(command: readonly string[]) {
			return reply(command, answer(command, config));
		},
	});
}

/** How each fake tool answers `command`. */
function answer(command: readonly string[], config: unknown): Answer {
	let [tool, first, second] = command;
	if (tool === "xcrun") return "/SDKs/MacOSX.sdk\n";
	if (tool === "bun" && first === "-e") return JSON.stringify(config);
	if (tool === "security" && first === "find-identity") return KEYCHAIN;
	if (tool === "security" && first === "find-certificate")
		return findCertificate(command.at(-1) ?? "");
	if (tool === "system_profiler") return `Hardware:\n      Provisioning UDID: ${THIS_MAC}\n`;
	if (tool === "security" && first === "cms") {
		FIXTURE.decoded.set(command[6] ?? "", basename(command[4] ?? ""));
		return "";
	}
	if (tool === "plutil" && first === "-extract") {
		let fake = INSTALLED.get(FIXTURE.decoded.get(command.at(-1) ?? "") ?? "");
		return fake === undefined ? { code: 1 } : extract(fake, second ?? "");
	}
	return "";
}

/** One key of `fake` as `plutil -extract` prints it in the format `build` asks for. */
function extract(fake: FakeProfile, key: string): Answer {
	let value = fake[key as keyof FakeProfile];
	if (value === undefined) return { code: 1 };
	if (key === "DeveloperCertificates") {
		let items = (value as string[]).map(
			(bytes) => `<data>${Buffer.from(bytes).toString("base64")}</data>`,
		);
		return `<plist><array>${items.join("")}</array></plist>`;
	}
	if (typeof value === "string" || typeof value === "boolean") return `${String(value)}\n`;
	return JSON.stringify(value);
}

function reply(command: readonly string[], answer: Answer): Result<ExecOutput, ExecError> {
	if (typeof answer === "string")
		return success({ code: 0, stdout: answer, stderr: "", output: answer });
	return failure(
		new ExecError(`exited ${answer.code}`, { command, code: answer.code, stderr: "" }),
	);
}

/** The built app's `Contents`, or a path inside it. */
function contents(...parts: string[]): string {
	return join(FIXTURE.dir, "dist", "Notes.app", "Contents", ...parts);
}

/** Every flag `swiftc` was handed, joined. */
function swiftcFlags(exec: { command: readonly string[] }[]): string {
	return exec.find((call) => call.command[0] === "swiftc")?.command.join(" ") ?? "";
}

/** A build signed with the Developer ID certificate. */
const DEVELOPER_ID_BUILD = [
	"build",
	"server.ts",
	"--config",
	"app.ts",
	"--sign",
	"Developer ID Application: Example Inc. (ABCDE12345)",
];

describe("sdxc-desktop build finding an installed profile", () => {
	test("picks the Developer ID profile that fits, past the ones that do not", async () => {
		await install("a-ios.provisionprofile", profile("iOS", { Platform: ["iOS"] }));
		await install(
			"b-expired.provisionprofile",
			profile("Expired", { ExpirationDate: "2020-01-01T00:00:00Z" }),
		);
		await install(
			"c-no-weather.provisionprofile",
			profile("No Weather", {
				Entitlements: {
					"com.apple.application-identifier": "ABCDE12345.com.example.notes",
					"com.apple.developer.team-identifier": "ABCDE12345",
				},
			}),
		);
		await install(
			"d-other-app.provisionprofile",
			profile("Other App", {
				Entitlements: {
					"com.apple.application-identifier": "ABCDE12345.com.example.other",
					"com.apple.developer.team-identifier": "ABCDE12345",
					"com.apple.developer.weatherkit": true,
				},
			}),
		);
		await install(
			"e-other-cert.provisionprofile",
			profile("Other Certificate", { DeveloperCertificates: ["someone-else"] }),
		);
		await install("f-notes.provisionprofile", profile("Notes Developer ID"), true);
		await writeFile(join(FIXTURE.dir, "home", "ignored.mobileprovision"), "");
		let { code, exec, stderr } = await run(DEVELOPER_ID_BUILD);

		expect(code).toBe(0);
		expect(stderr).toContain("Using the provisioning profile Notes Developer ID\n");
		expect(stderr).not.toContain("ABCDE12345");
		expect(await readFile(contents("embedded.provisionprofile"), "utf8")).toBe(
			"signed f-notes.provisionprofile",
		);
		expect(swiftcFlags(exec)).toContain(
			"-D DESKTOP_MUSICKIT -D DESKTOP_SHAZAMKIT -D DESKTOP_WEATHERKIT",
		);
	});

	test("passes over a profile made for a renewed certificate with the same name", async () => {
		EXTRA_CERTIFICATES.push({
			name: "Developer ID Application: Example Inc. (ABCDE12345)",
			bytes: "expired-developer-id-cert",
		});
		await install(
			"a-expired-cert.provisionprofile",
			profile("Expired Certificate", { DeveloperCertificates: ["expired-developer-id-cert"] }),
		);
		await install("b-notes.provisionprofile", profile("Notes Developer ID"));
		let { code, stderr } = await run(DEVELOPER_ID_BUILD);

		expect(code).toBe(0);
		expect(stderr).toContain("Using the provisioning profile Notes Developer ID\n");
	});

	test("accepts a wildcard profile for the team", async () => {
		await install(
			"notes.provisionprofile",
			profile("Team Wildcard", {
				Entitlements: {
					"com.apple.application-identifier": "ABCDE12345.*",
					"com.apple.developer.team-identifier": "ABCDE12345",
					"com.apple.developer.weatherkit": true,
				},
			}),
		);
		let { code, stderr } = await run(DEVELOPER_ID_BUILD);

		expect(code).toBe(0);
		expect(stderr).toContain("Using the provisioning profile Team Wildcard");
	});

	test("signs with Apple Development using a development profile that lists this Mac", async () => {
		let development = {
			DeveloperCertificates: [CERTIFICATES.development],
			ProvisionsAllDevices: undefined,
		};
		await install(
			"a.provisionprofile",
			profile("Other Macs", { ...development, ProvisionedDevices: ["00008103-FFFF"] }),
		);
		await install(
			"b.provisionprofile",
			profile("Developer ID", { DeveloperCertificates: [CERTIFICATES.development] }),
		);
		await install(
			"c.provisionprofile",
			profile("This Mac", { ...development, ProvisionedDevices: [THIS_MAC] }),
		);
		let { code, exec, stderr } = await run(["build", "server.ts", "--config", "app.ts"]);

		expect(code).toBe(0);
		expect(stderr).toContain("Using the provisioning profile This Mac");
		expect(exec.find((call) => call.command[0] === "codesign")?.command).toContain(
			hash(CERTIFICATES.development),
		);
	});

	test("warns and compiles the capabilities out when no installed profile grants them", async () => {
		await install(
			"notes.provisionprofile",
			profile("Expired", { ExpirationDate: "2020-01-01T00:00:00Z" }),
		);
		let { code, exec, stderr } = await run(DEVELOPER_ID_BUILD);
		let written: unknown = JSON.parse(await readFile(contents("Resources", "app.json"), "utf8"));

		expect(code).toBe(0);
		expect(stderr).toContain(
			"Built without musickit, shazamkit, weatherkit: no installed provisioning profile grants them for com.example.notes",
		);
		expect(swiftcFlags(exec)).not.toContain("DESKTOP_WEATHERKIT");
		expect(written).toMatchObject({ capabilities: [] });
		expect(await stat(contents("embedded.provisionprofile")).catch(() => null)).toBeNull();
	});

	test("warns for an ad hoc build, which cannot carry a profile", async () => {
		await install("notes.provisionprofile", profile("Notes Developer ID"));
		let { code, stderr } = await run(["build", "server.ts", "--config", "app.ts", "--sign", "-"]);

		expect(code).toBe(0);
		expect(stderr).toContain("Built without musickit, shazamkit, weatherkit");
	});

	test("an App Store build finds its App Store profile", async () => {
		let appStore = {
			DeveloperCertificates: [CERTIFICATES.distribution],
			ProvisionsAllDevices: undefined,
		};
		await install("a.provisionprofile", profile("Notes Developer ID"));
		await install("b.provisionprofile", profile("Notes App Store", appStore));
		let { code, stderr } = await run(["build", "server.ts", "--config", "app.ts", "--app-store"]);

		expect(code).toBe(0);
		expect(stderr).toContain("Using the provisioning profile Notes App Store");
		expect(await readFile(contents("embedded.provisionprofile"), "utf8")).toBe(
			"signed b.provisionprofile",
		);
	});

	test("an App Store build without a fitting profile exits 2", async () => {
		await install("a.provisionprofile", profile("Notes Developer ID"));
		let { code, stderr } = await run(["build", "server.ts", "--config", "app.ts", "--app-store"]);

		expect(code).toBe(2);
		expect(stderr).toContain(
			"--app-store needs --profile <file>; no installed Mac App Store profile covers com.example.notes",
		);
	});

	test("searches nothing when the config declares no capabilities", async () => {
		await install("notes.provisionprofile", profile("Notes Developer ID"));
		let { code, exec } = await run(DEVELOPER_ID_BUILD, {
			name: "Notes",
			identifier: "com.example.notes",
		});

		expect(code).toBe(0);
		expect(exec.some((call) => call.command[0] === "security" && call.command[1] === "cms")).toBe(
			false,
		);
	});
});
