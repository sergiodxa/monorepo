/**
 * `bun run bench`: runs `sdxc-bench compare` in every workspace that keeps a `bench/cases.ts`,
 * found through the root `workspaces` globs, so a package joins by adding its suite and nothing
 * central lists it. `--only <directory>` narrows the run; `--runtime`, `--check`, and the
 * `--case`/`--library` filters (which print only) pass through.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
/// <reference types="bun" />
import { spawnSync } from "node:child_process";
import { globSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { parseArgs } from "node:util";

import { isFailure, wrap } from "@sdxc/result";

/** Repo root, resolved from this file so the script works from any cwd. */
const ROOT = join(import.meta.dirname, "..");

/** The `sdxc-bench` entry from this checkout, so a run measures with the runner as it is here. */
const BENCH_CLI = join(ROOT, "packages/bench/src/cli.ts");

/**
 * Every workspace directory, relative to the root, whose `bench/cases.ts` exists, sorted so runs
 * print in a stable order.
 *
 * @param root - The directory whose `package.json` lists the workspaces.
 */
export function benchWorkspaces(root: string): string[] {
	let manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
		workspaces?: string[];
	};
	let found = new Set<string>();
	for (let pattern of manifest.workspaces ?? []) {
		for (let file of globSync(`${pattern}/bench/cases.ts`, { cwd: root })) {
			found.add(dirname(dirname(file)));
		}
	}
	return [...found].sort();
}

/**
 * Runs `compare` for each selected workspace in turn, a heading before each block under
 * `--check`; exits with the worst code any run returned, 2 on unknown flags or names, and 2 on
 * `--case` or `--library` without `--check`, before any run starts.
 */
function main(argv: string[]): void {
	let usage =
		"Usage: bun run bench [--only <directory>]… [--runtime bun|node]… [--check] [--case <text>]… [--library <name>]…";
	let parsed = wrap(
		() =>
			parseArgs({
				args: argv,
				options: {
					only: { type: "string", multiple: true },
					runtime: { type: "string", multiple: true },
					check: { type: "boolean", default: false },
					case: { type: "string", multiple: true },
					library: { type: "string", multiple: true },
				},
			}).values,
	);
	if (isFailure(parsed)) {
		process.stderr.write(`${usage}\n`);
		process.exitCode = 2;
		return;
	}
	let filters = [
		...(parsed.data.case ?? []).flatMap((name) => ["--case", name]),
		...(parsed.data.library ?? []).flatMap((name) => ["--library", name]),
	];
	if (filters.length > 0 && !parsed.data.check) {
		process.stderr.write(
			`--case and --library measure part of a table, which is never written to a README: add --check.\n${usage}\n`,
		);
		process.exitCode = 2;
		return;
	}
	let workspaces = benchWorkspaces(ROOT);
	let only = parsed.data.only;
	let unknown = only?.find((name) => !workspaces.some((workspace) => basename(workspace) === name));
	if (unknown !== undefined) {
		process.stderr.write(`No bench/cases.ts in a workspace named ${unknown}.\n${usage}\n`);
		process.exitCode = 2;
		return;
	}
	let selected = only
		? workspaces.filter((workspace) => only.includes(basename(workspace)))
		: workspaces;
	let passed = (parsed.data.runtime ?? []).flatMap((runtime) => ["--runtime", runtime]);
	if (parsed.data.check) passed.push("--check");
	passed.push(...filters);
	let worst = 0;
	for (let workspace of selected) {
		if (parsed.data.check) process.stdout.write(`\n## ${workspace}\n\n`);
		let run = spawnSync(process.execPath, [BENCH_CLI, "compare", workspace, ...passed], {
			cwd: ROOT,
			stdio: "inherit",
		});
		worst = Math.max(worst, run.status ?? 1);
	}
	process.exitCode = worst;
}

if (import.meta.main) main(process.argv.slice(2));
