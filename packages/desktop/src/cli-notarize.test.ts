/**
 * Tests for `sdxc-desktop notarize`, driven through `invoke()` with `notarytool`,
 * `stapler` and `ditto` answered by the test, so they check the submission, the
 * credentials it passes and what gets stapled without an Apple account.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { ExecOutput } from "@sdxc/cli";
import type { Result } from "@sdxc/result";

import { ExecError } from "@sdxc/cli";
import { invoke } from "@sdxc/cli/test";
import { failure, success } from "@sdxc/result";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { cli } from "./cli.js";

/** The directory each test runs in, holding a disk image, a zip and an app. */
const FIXTURE = { dir: "" };

beforeEach(async () => {
	FIXTURE.dir = await mkdtemp(join(tmpdir(), "sdxc-desktop-notarize-"));
	await writeFile(join(FIXTURE.dir, "Notes.dmg"), "dmg");
	await writeFile(join(FIXTURE.dir, "Notes.zip"), "zip");
	await mkdir(join(FIXTURE.dir, "Notes.app"));
});

afterEach(async () => {
	await rm(FIXTURE.dir, { recursive: true, force: true });
});

/** A verdict as `notarytool submit --output-format json` prints it. */
function verdict(status: string): string {
	return JSON.stringify({ id: "1234-abcd", status, message: `Processing complete` });
}

/** Runs `sdxc-desktop` with `notarytool` answering `submission` and every other tool succeeding. */
function run(
	argv: string[],
	options: { env?: Record<string, string>; submission?: Result<ExecOutput, ExecError> } = {},
) {
	return invoke(cli, argv, {
		cwd: FIXTURE.dir,
		interactive: false,
		env: options.env ?? {},
		async exec(command: readonly string[]) {
			if (command[1] === "notarytool") {
				return options.submission ?? output(verdict("Accepted"));
			}
			return output("");
		},
	});
}

function output(stdout: string): Result<ExecOutput, ExecError> {
	return success({ code: 0, stdout, stderr: "", output: stdout });
}

describe("sdxc-desktop notarize", () => {
	test("submits with a keychain profile, waits, and staples a disk image", async () => {
		let { code, exec, stderr } = await run([
			"notarize",
			"Notes.dmg",
			"--keychain-profile",
			"notary",
		]);
		let dmg = join(FIXTURE.dir, "Notes.dmg");

		expect(code).toBe(0);
		expect(exec.map((call) => call.command)).toEqual([
			[
				"xcrun",
				"notarytool",
				"submit",
				dmg,
				"--wait",
				"--output-format",
				"json",
				"--keychain-profile",
				"notary",
			],
			["xcrun", "stapler", "staple", dmg],
		]);
		expect(stderr).toContain("Notarized");
	});

	test("reads the Apple ID's password from the named environment variable", async () => {
		let { code, exec } = await run(
			[
				"notarize",
				"Notes.zip",
				"--apple-id",
				"me@example.com",
				"--team-id",
				"TEAM123",
				"--password-env",
				"NOTARY_PASSWORD",
			],
			{ env: { NOTARY_PASSWORD: "app-specific" } },
		);

		expect(code).toBe(0);
		expect(exec[0]?.command.slice(-6)).toEqual([
			"--apple-id",
			"me@example.com",
			"--team-id",
			"TEAM123",
			"--password",
			"app-specific",
		]);
	});

	test("never staples a zip unless --staple names a target", async () => {
		let plain = await run(["notarize", "Notes.zip", "--keychain-profile", "notary", "--json"]);
		let stapled = await run([
			"notarize",
			"Notes.zip",
			"--keychain-profile",
			"notary",
			"--staple",
			"Notes.app",
		]);

		expect(plain.exec.map((call) => call.command[1])).toEqual(["notarytool"]);
		expect(JSON.parse(plain.stdout)).toEqual({
			file: join(FIXTURE.dir, "Notes.zip"),
			id: "1234-abcd",
			status: "Accepted",
			stapled: null,
		});
		expect(stapled.exec.at(-1)?.command).toEqual([
			"xcrun",
			"stapler",
			"staple",
			join(FIXTURE.dir, "Notes.app"),
		]);
	});

	test("zips an app before submitting it, then staples the app", async () => {
		let { code, exec } = await run(["notarize", "Notes.app", "--keychain-profile", "notary"]);
		let zip = exec[0]?.command.at(-1);

		expect(code).toBe(0);
		expect(exec[0]?.command.slice(0, 5)).toEqual([
			"ditto",
			"-c",
			"-k",
			"--keepParent",
			join(FIXTURE.dir, "Notes.app"),
		]);
		expect(zip).toMatch(/Notes\.zip$/);
		expect(exec[1]?.command[3]).toBe(zip);
		expect(exec[2]?.command).toEqual([
			"xcrun",
			"stapler",
			"staple",
			join(FIXTURE.dir, "Notes.app"),
		]);
	});

	test("exits 1 for a rejected submission, naming the log command", async () => {
		let { code, exec, stderr } = await run(
			["notarize", "Notes.dmg", "--keychain-profile", "notary"],
			{
				submission: failure(
					new ExecError("exited 1", { command: [], code: 1, stdout: verdict("Invalid") }),
				),
			},
		);

		expect(code).toBe(1);
		expect(stderr).toContain("ended as Invalid");
		expect(stderr).toContain("xcrun notarytool log 1234-abcd");
		expect(exec).toHaveLength(1);
	});

	test("exits 1 when notarytool prints no verdict", async () => {
		let { code, stderr } = await run(["notarize", "Notes.dmg", "--keychain-profile", "notary"], {
			submission: failure(new ExecError("exited 69", { command: [], code: 69 })),
		});

		expect(code).toBe(1);
		expect(stderr).toContain("notarytool submit failed");
	});

	test("exits 2 without credentials, or with an empty password variable", async () => {
		let none = await run(["notarize", "Notes.dmg"]);
		let empty = await run([
			"notarize",
			"Notes.dmg",
			"--apple-id",
			"me@example.com",
			"--team-id",
			"TEAM123",
			"--password-env",
			"NOTARY_PASSWORD",
		]);

		expect(none.code).toBe(2);
		expect(none.stderr).toContain("--keychain-profile");
		expect(empty.code).toBe(2);
		expect(empty.stderr).toContain("NOTARY_PASSWORD is empty");
		expect([...none.exec, ...empty.exec]).toEqual([]);
	});

	test("exits 2 for a missing file", async () => {
		let { code } = await run(["notarize", "Missing.dmg", "--keychain-profile", "notary"]);

		expect(code).toBe(2);
	});
});
