/**
 * Tests for the `sdxc-desktop` command line, driven through `invoke()` with every
 * bundler and compiler call answered by the test, so they check which commands a
 * build runs and what it writes without needing bun, Xcode or macOS.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { ExecOutput, ExecRequest } from "@sdxc/cli";

import { invoke } from "@sdxc/cli/test";
import { success } from "@sdxc/result";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { cli } from "./cli.js";

/** The directory each test runs in, holding a server entry, a client entry and a stylesheet. */
const FIXTURE = { dir: "" };

beforeEach(async () => {
	FIXTURE.dir = await mkdtemp(join(tmpdir(), "sdxc-desktop-"));
	await writeFile(join(FIXTURE.dir, "server.ts"), "export {};\n");
	await writeFile(join(FIXTURE.dir, "browser.ts"), "export {};\n");
	await writeFile(join(FIXTURE.dir, "app.css"), "body {}\n");
	await mkdir(join(FIXTURE.dir, "public"));
	await writeFile(join(FIXTURE.dir, "public", "icon.svg"), "<svg/>");
});

afterEach(async () => {
	await rm(FIXTURE.dir, { recursive: true, force: true });
});

/** Runs `sdxc-desktop`, answering every command with success and `xcrun` with an SDK path. */
function run(argv: string[]) {
	return invoke(cli, argv, {
		cwd: FIXTURE.dir,
		interactive: false,
		async exec(command: readonly string[], _request: ExecRequest) {
			let stdout = command[0] === "xcrun" ? "/SDKs/MacOSX.sdk\n" : "";
			let output: ExecOutput = { code: 0, stdout, stderr: "", output: stdout };
			return success(output);
		},
	});
}

describe("sdxc-desktop build", () => {
	test("bundles the server, the client and the stylesheet, then compiles the host", async () => {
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
		let resources = join(FIXTURE.dir, "dist", "Notes.app", "Contents", "Resources");

		expect(code).toBe(0);
		expect(stderr).toContain(`Built ${join(FIXTURE.dir, "dist", "Notes.app")}`);
		expect(exec.map((call) => call.command.slice(0, 3))).toEqual([
			["bun", "build", join(FIXTURE.dir, "server.ts")],
			["bun", "build", join(FIXTURE.dir, "browser.ts")],
			["bun", "build", join(FIXTURE.dir, "app.css")],
			["xcrun", "--sdk", "macosx"],
			["swiftc", "-target", expect.stringMatching(/-apple-macosx14\.0$/)],
		]);
		expect(exec[0]?.command).toContain(`--outdir=${join(resources, "server")}`);
		expect(exec[0]?.command).toContain("--entry-naming=server.[ext]");
		expect(exec[1]?.command).toContain(`--outdir=${join(resources, "assets")}`);
		expect(exec[4]?.command).toContain("/SDKs/MacOSX.sdk");
		expect(exec[4]?.command).toContain(
			join(FIXTURE.dir, "dist", "Notes.app", "Contents", "MacOS", "Notes"),
		);
		expect(await readFile(join(resources, "server", "index.html"), "utf8")).toContain(
			"<title>Server</title>",
		);
	});

	test("writes Info.plist with the name, executable and a default identifier", async () => {
		await run(["build", "server.ts", "--name", "My Notes"]);
		let plist = await readFile(
			join(FIXTURE.dir, "dist", "My Notes.app", "Contents", "Info.plist"),
			"utf8",
		);

		expect(plist).toContain("<key>CFBundleName</key>\n\t<string>My Notes</string>");
		expect(plist).toContain("<key>CFBundleExecutable</key>\n\t<string>My Notes</string>");
		expect(plist).toContain("<string>dev.sdxc.desktop.my-notes</string>");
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
			app: join(FIXTURE.dir, "dist", "Notes.app"),
			executable: join(FIXTURE.dir, "dist", "Notes.app", "Contents", "MacOS", "Notes"),
			name: "Notes",
			identifier: "com.example.notes",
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

	test("exits 1 when a build step fails", async () => {
		let { code, stderr } = await invoke(cli, ["build", "server.ts", "--name", "Notes"], {
			cwd: FIXTURE.dir,
			interactive: false,
			exec: { [`bun build ${join(FIXTURE.dir, "server.ts")}`]: { code: 1 } },
		});

		expect(code).toBe(1);
		expect(stderr).toContain("bun build failed");
	});
});
