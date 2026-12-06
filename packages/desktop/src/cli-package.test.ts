/**
 * Tests for `sdxc-desktop package`, driven through `invoke()` with `plutil`, `ditto` and
 * `hdiutil` answered by the test; the fake `ditto` writes the zip, so the report's
 * digest and size are checked against real bytes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createHash } from "node:crypto";
import { lstat, mkdir, mkdtemp, readlink, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { ExecOutput, ExecRequest } from "@sdxc/cli";

import { ExecError } from "@sdxc/cli";
import { invoke } from "@sdxc/cli/test";
import { failure, success } from "@sdxc/result";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { cli } from "./cli.js";

/** The directory each test runs in, holding `dist/Notes.app`. */
const FIXTURE = { dir: "" };

/** The bytes the fake `ditto -c` writes as the zip. */
const ZIP_BYTES = "zip bytes";

beforeEach(async () => {
	FIXTURE.dir = await mkdtemp(join(tmpdir(), "sdxc-desktop-package-"));
	await mkdir(join(FIXTURE.dir, "dist", "Notes.app", "Contents"), { recursive: true });
	await writeFile(join(FIXTURE.dir, "dist", "Notes.app", "Contents", "Info.plist"), "<plist/>");
});

afterEach(async () => {
	await rm(FIXTURE.dir, { recursive: true, force: true });
});

/** What the fake `hdiutil create` saw in its staging folder. */
interface Staged {
	applications: string | null;
}

/** Runs `sdxc-desktop`, answering `plutil` with a version and writing the zip `ditto -c` names. */
function run(argv: string[], staged: Staged = { applications: null }) {
	return invoke(cli, argv, {
		cwd: FIXTURE.dir,
		interactive: false,
		async exec(command: readonly string[], _request: ExecRequest) {
			let stdout = command[0] === "plutil" ? "1.4.0\n" : "";
			if (command[0] === "ditto" && command[1] === "-c") {
				await writeFile(command.at(-1) ?? "", ZIP_BYTES);
			}
			if (command[0] === "hdiutil") {
				let folder = command[command.indexOf("-srcfolder") + 1] ?? "";
				let link = join(folder, "Applications");
				staged.applications = (await lstat(link)).isSymbolicLink() ? await readlink(link) : null;
			}
			let output: ExecOutput = { code: 0, stdout, stderr: "", output: stdout };
			return success(output);
		},
	});
}

describe("sdxc-desktop package", () => {
	test("stages the app beside an Applications link and makes a compressed disk image", async () => {
		let staged: Staged = { applications: null };
		let { code, exec } = await run(["package", "dist/Notes.app"], staged);
		let hdiutil = exec.find((call) => call.command[0] === "hdiutil");
		let copy = exec.find((call) => call.command[0] === "ditto" && call.command[1] !== "-c");

		expect(code).toBe(0);
		expect(staged.applications).toBe("/Applications");
		expect(copy?.command[1]).toBe(join(FIXTURE.dir, "dist", "Notes.app"));
		expect(copy?.command[2]).toMatch(/Notes\.app$/);
		expect(hdiutil?.command).toEqual([
			"hdiutil",
			"create",
			"-volname",
			"Notes",
			"-srcfolder",
			expect.any(String),
			"-ov",
			"-format",
			"UDZO",
			join(FIXTURE.dir, "dist", "Notes-1.4.0.dmg"),
		]);
	});

	test("zips the app keeping its folder, and reports the zip's digest and size as JSON", async () => {
		let { code, exec, stdout } = await run([
			"package",
			"dist/Notes.app",
			"--out",
			"release",
			"--json",
		]);
		let zip = join(FIXTURE.dir, "release", "Notes-1.4.0.zip");

		expect(code).toBe(0);
		expect(exec.find((call) => call.command[1] === "-c")?.command).toEqual([
			"ditto",
			"-c",
			"-k",
			"--keepParent",
			join(FIXTURE.dir, "dist", "Notes.app"),
			zip,
		]);
		expect(JSON.parse(stdout)).toEqual({
			app: join(FIXTURE.dir, "dist", "Notes.app"),
			name: "Notes",
			version: "1.4.0",
			dmg: join(FIXTURE.dir, "release", "Notes-1.4.0.dmg"),
			zip: {
				path: zip,
				sha256: createHash("sha256").update(ZIP_BYTES).digest("hex"),
				size: ZIP_BYTES.length,
			},
		});
	});

	test("exits 2 for a path that is not an app bundle", async () => {
		let { code, exec } = await run(["package", "dist/Missing.app"]);

		expect(code).toBe(2);
		expect(exec).toEqual([]);
	});

	test("exits 1 when hdiutil fails", async () => {
		let { code, stderr } = await invoke(cli, ["package", "dist/Notes.app"], {
			cwd: FIXTURE.dir,
			interactive: false,
			exec: async (command) => {
				if (command[0] === "hdiutil") {
					return failure(new ExecError("exited 1", { command, code: 1 }));
				}
				return success({ code: 0, stdout: "1.0\n", stderr: "", output: "" });
			},
		});

		expect(code).toBe(1);
		expect(stderr).toContain("hdiutil create failed");
	});
});
