/**
 * `stories import`, run through the blog's command line. A dry run reads the manuscript and
 * prints what it found without opening the database; `--remote` asks production through a
 * faked wrangler and hands it a SQL file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type { Exec, ExecOutput } from "@sdxc/cli";
import type { Invocation } from "@sdxc/cli/test";

import { ExecError } from "@sdxc/cli";
import { invoke } from "@sdxc/cli/test";
import { failure, success } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { cli } from "~/app/initializers/cli";

/** Writes a manuscript to a fresh folder and answers its path. */
async function manuscript(text: string): Promise<string> {
	let path = join(await mkdtemp(join(tmpdir(), "stories-")), "manuscript.md");
	await writeFile(path, text);
	return path;
}

/** A one-chapter manuscript every remote run imports. */
const ONE_CHAPTER = "# Chapter One - First Year: The Shop\n\n{% .pansy %}\n“Pansy's here.”\n";

/**
 * A wrangler that answers the story lookup with `story` and records the SQL file it is handed,
 * failing any other command so nothing runs by accident.
 */
function wrangler(story: { id: string; chapters: number } | null, files: Array<string>): Exec {
	return async (command) => {
		let output = (stdout: string): ExecOutput => ({
			code: 0,
			stdout,
			stderr: "",
			output: stdout,
		});
		if (command.includes("--command")) {
			return success(
				output(JSON.stringify([{ results: story === null ? [] : [story], success: true }])),
			);
		}
		let file = command[command.indexOf("--file") + 1];
		if (command.includes("--yes") && file !== undefined) {
			files.push(await readFile(file, "utf8"));
			return success(output(""));
		}
		return failure(new ExecError(`unexpected ${command.join(" ")}`, { command, code: null }));
	};
}

/** Runs `stories import --remote` on a one-chapter manuscript with `flags` added. */
async function remote(
	story: { id: string; chapters: number } | null,
	flags: Array<string>,
): Promise<{ run: Invocation; files: Array<string> }> {
	let files: Array<string> = [];
	let path = await manuscript(ONE_CHAPTER);
	let run = await invoke(
		cli,
		["stories", "import", path, "--story", "test", "--remote", ...flags],
		{
			exec: wrangler(story, files),
		},
	);
	return { run, files };
}

describe("stories import --remote", () => {
	test("refuses a story that already has chapters", async () => {
		let { run, files } = await remote({ id: "s1", chapters: 3 }, []);

		expect(run.code).toBe(1);
		expect(run.stderr).toContain("already has chapters");
		expect(files).toEqual([]);
	});

	test("refuses a missing story without --title", async () => {
		let { run, files } = await remote(null, []);

		expect(run.code).toBe(1);
		expect(run.stderr).toContain("pass --title");
		expect(files).toEqual([]);
	});

	test("creates a missing story and executes the SQL file against production", async () => {
		let { run, files } = await remote(null, ["--title", "Test"]);

		expect(run.code).toBe(0);
		expect(run.stdout).toContain("Imported 1 chapters, 1 blocks");
		expect(run.exec.map((call) => call.command.slice(0, 7))).toEqual([
			["bunx", "wrangler", "d1", "execute", "db", "--remote", "--json"],
			["bunx", "wrangler", "d1", "execute", "db", "--remote", "--yes"],
		]);
		expect(files).toHaveLength(1);
		expect(files[0]).toMatch(/^INSERT INTO "stories" .*'test', 'Test'/);
		expect(files[0]).toContain("'“Pansy''s here.”'");
	});

	test("fills an existing story with no chapters, creating no story row", async () => {
		let { run, files } = await remote({ id: "s1", chapters: 0 }, []);

		expect(run.code).toBe(0);
		expect(files[0]).not.toContain('INSERT INTO "stories"');
		expect(files[0]).toContain("'s1'");
	});

	test("--dry-run writes the SQL file, prints its path and executes nothing", async () => {
		let { run, files } = await remote(null, ["--title", "Test", "--dry-run"]);

		expect(run.code).toBe(0);
		expect(run.stdout).toContain("Would import 1 chapters, 1 blocks");
		let path = /SQL: (\S+) \(/.exec(run.stdout)?.[1];
		expect(await readFile(path ?? "", "utf8")).toContain('INSERT INTO "story_blocks"');
		expect(files).toEqual([]);
		expect(run.exec).toHaveLength(1);
	});
});

describe("stories import", () => {
	test("--dry-run prints the chapters, parts and cast it found", async () => {
		let path = await manuscript("# Chapter One - First Year: The Shop\n\n{% .pansy %}\n“Hello.”\n");
		let run = await invoke(cli, ["stories", "import", path, "--story", "test", "--dry-run"]);

		expect(run.code).toBe(0);
		expect(run.stdout).toContain("Would import 1 chapters, 1 blocks, 1 words");
		expect(run.stdout).toContain("Parts: First Year");
		expect(run.stdout).toContain("Pansy");
	});

	test("refuses a manuscript with an unreadable heading", async () => {
		let path = await manuscript("# Chapter Prologue - Intro\n\nText.\n");
		let run = await invoke(cli, ["stories", "import", path, "--story", "test", "--dry-run"]);

		expect(run.code).toBe(1);
		expect(run.stderr).toContain("unreadable heading");
	});
});
