/**
 * Decides what a hosted CI run covers: the workspaces changed since a commit and everything that
 * depends on them, or the whole repository when a change reaches every workspace. Prints
 * `name=value` lines for `$GITHUB_OUTPUT`, so every job of the run works from one answer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
/// <reference types="bun" />
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { Workspace } from "@sdxc/ci";

import { loadWorkspaces, scopeSince } from "@sdxc/ci";
import { isFailure, wrap } from "@sdxc/result";

import { scopedWorkspaces } from "../.config/sdxc/ci.js";
import { BUN_LOCKFILE, lockfileSlice, parseBunLockfile } from "../packages/ci/src/lockfile.js";

import { storiesReachedBy } from "./ci-stories.js";

/** Repo root, resolved from this file so the script works from any cwd. */
const ROOT = join(import.meta.dirname, "..");

/** The matrix entry of the suites that read every workspace, which each run keeps. */
const ROOT_ENTRY = "root";

/** The workspaces a run starts from, before dependents, or why it covers every one. */
export interface ChangeScope {
	/** Changed workspace paths in order, or `null` for a run over the whole repository. */
	changed: string[] | null;
	/** The file that made the run cover everything, when one did. */
	everythingBecause: string | null;
}

/**
 * The workspaces `file` belongs to, or `null` when it can affect every one. Besides its owner,
 * it counts for the workspaces that read it by path, which no manifest declares: the docs site
 * renders each package's README and manifest, and an app may test its own decision records.
 * Documents and the configuration of coding agents belong to none.
 */
export function workspacesOfFile(
	file: string,
	workspaces: readonly Pick<Workspace, "path">[],
): string[] | null {
	let paths = workspaces.map((workspace) => workspace.path);
	let owner = paths.find((path) => file.startsWith(`${path}/`));
	if (owner !== undefined) {
		let published = /^packages\/[^/]+\/(?:README\.md|package\.json)$/.test(file);
		return published ? [owner, "apps/sdxc-site"] : [owner];
	}
	if (file.startsWith("docs/vendor/")) return null;
	let record = /^docs\/adr\/([^/]+)\//.exec(file);
	if (record !== null) return paths.filter((path) => path === `apps/${record[1]}`);
	if (/^(?:docs|\.agents|\.claude)\//.test(file) || /^[^/]+\.md$/.test(file)) return [];
	return null;
}

/**
 * The workspaces that install something else after a lockfile went from `before` to `after`, or
 * `null` when every one may: the root's tooling, an override or a patch changed, or either text
 * cannot be read.
 */
export function workspacesOfLockfile(
	before: string,
	after: string,
	workspaces: readonly Pick<Workspace, "path">[],
): string[] | null {
	let old = parseBunLockfile(before);
	let current = parseBunLockfile(after);
	if (isFailure(old) || isFailure(current)) return null;
	let [from, to] = [old.data, current.data];
	let differs = (paths: string[]) => lockfileSlice(from, paths) !== lockfileSlice(to, paths);
	if (differs([])) return null;
	return workspaces.map((workspace) => workspace.path).filter((path) => differs([path]));
}

/**
 * Maps every changed file onto workspaces, stopping at the first that affects them all.
 *
 * @param lockfile - What a changed `bun.lock` counts for, from {@link workspacesOfLockfile}
 */
export function scopeOfFiles(
	files: readonly string[],
	workspaces: readonly Pick<Workspace, "path">[],
	lockfile: readonly string[] | null = null,
): ChangeScope {
	let changed = new Set<string>();
	for (let file of files) {
		let owners = file === BUN_LOCKFILE ? lockfile : workspacesOfFile(file, workspaces);
		if (owners === null) return { changed: null, everythingBecause: file };
		for (let owner of owners) changed.add(owner);
	}
	return { changed: [...changed].sort(), everythingBecause: null };
}

/** The `sdxc ci` flags that narrow a run to `changed`; none for the whole repository. */
export function scopeFlags(changed: readonly string[] | null): string {
	if (changed === null) return "";
	return [ROOT_ENTRY, ...changed].map((path) => `--scope ${path}`).join(" ");
}

/** The lockfile as it was where the work split from `base`, the commit the changes count from. */
function lockfileAt(base: string): string {
	let git = (...args: string[]) =>
		execFileSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
	return git("show", `${git("merge-base", base, "HEAD").trim()}:${BUN_LOCKFILE}`);
}

/** The workspaces the lockfile's change since `base` reaches; `null` when it cannot be told. */
function lockfileChange(base: string, workspaces: readonly Workspace[]): string[] | null {
	let texts = wrap(() => [lockfileAt(base), readFileSync(join(ROOT, BUN_LOCKFILE), "utf8")]);
	if (isFailure(texts)) return null;
	let [before = "", after = ""] = texts.data;
	return workspacesOfLockfile(before, after, workspaces);
}

/**
 * Prints the scope of the changes since `base`. An empty or unreachable base covers everything,
 * so a manual run is always a full one.
 */
async function main(base: string): Promise<number> {
	let workspaces = await loadWorkspaces(ROOT);
	if (isFailure(workspaces)) {
		process.stderr.write(`${workspaces.error.message}\n`);
		return 1;
	}
	let scope: ChangeScope = { changed: null, everythingBecause: null };
	let files: readonly string[] = [];
	let lockfile: string[] | null = null;
	if (base !== "") {
		let since = await scopeSince(ROOT, base);
		if (isFailure(since)) process.stderr.write(`${since.error.message}\n`);
		else {
			files = since.data.files;
			lockfile = files.includes(BUN_LOCKFILE) ? lockfileChange(base, workspaces.data) : null;
			scope = scopeOfFiles(files, workspaces.data, lockfile);
		}
	}
	let covered = scopedWorkspaces(workspaces.data, scope.changed);
	let reason = scope.everythingBecause ?? "no commit to compare with";
	process.stderr.write(
		scope.changed === null
			? `Covering every workspace: ${reason}\n`
			: `Changed: ${scope.changed.join(", ") || "none"}\nCovering: ${covered.map((ws) => ws.path).join(", ") || "none"}\n`,
	);
	let stories = covered.filter((ws) => ws.has("**/*.stories.tsx"));
	if (scope.changed !== null) {
		let reasons = await storiesReachedBy(ROOT, files, stories);
		for (let path of lockfile ?? []) reasons.set(path, BUN_LOCKFILE);
		stories = stories.filter((ws) => reasons.has(ws.path));
		for (let { path } of stories)
			process.stderr.write(`Stories of ${path}: ${reasons.get(path)}\n`);
	}
	process.stdout.write(
		`flags=${scopeFlags(scope.changed)}\nstories=${JSON.stringify(stories.map((ws) => ws.path))}\n`,
	);
	return 0;
}

if (import.meta.main) process.exitCode = await main(process.argv[2] ?? "");
