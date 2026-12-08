/**
 * How `sdxc pkg <name>` turns a typed name into a command: the package it names (or the one a
 * typo most likely meant), the copy installed at or above the working directory when there is
 * one, and otherwise the published package installed into a cache with Bun or npm, together
 * with any optional peer its command line needs and no install already holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readFile, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { delimiter, dirname, join } from "node:path";

import { closest } from "@sdxc/cli";
import { isFailure, isSuccess, wrap } from "@sdxc/result";

import { findProjectRoot } from "../project.js";
import { currentRelease, readManifest } from "../upgrade/project.js";

import { PACKAGE_COMMAND_LINES, PACKAGES_WITHOUT_COMMAND_LINES } from "./catalog.js";

/** Where a request for a package's command line is posted, with the package in the title. */
export const REQUEST_URL = "https://github.com/sergiodxa/monorepo/discussions/new?category=ideas";

/** What a typed name refers to. */
export type PackageLookup =
	| { kind: "command-line"; name: string }
	| { kind: "without-command-line"; name: string }
	| { kind: "unknown"; name: string; suggestion: string | undefined };

/**
 * The package `input` names. The package name, its `@sdxc/` specifier and its `sdxc-` binary
 * name all resolve, so pasting any of the three works; any other name is unknown, with the
 * nearest name that has a command line as its suggestion.
 *
 * @example lookupPackage("@sdxc/uuid") // { kind: "command-line", name: "uuid" }
 * @example lookupPackage("uiid") // { kind: "unknown", name: "uiid", suggestion: "uuid" }
 */
export function lookupPackage(input: string): PackageLookup {
	let name = input
		.trim()
		.toLowerCase()
		.replace(/^@sdxc\//, "")
		.replace(/^sdxc-/, "");
	if (Object.hasOwn(PACKAGE_COMMAND_LINES, name)) return { kind: "command-line", name };
	if (PACKAGES_WITHOUT_COMMAND_LINES.includes(name)) return { kind: "without-command-line", name };
	return { kind: "unknown", name, suggestion: closest(name, Object.keys(PACKAGE_COMMAND_LINES)) };
}

/**
 * The link that opens a request for `name`'s command line in the Ideas discussions, titled
 * with the package alone so nothing else from the command line leaves the machine.
 */
export function requestURL(name: string): string {
	return `${REQUEST_URL}&title=${encodeURIComponent(`Command line for @sdxc/${name}`)}`;
}

/** The fields of a `package.json` the lookup reads. */
interface Manifest {
	name?: string;
	version?: string;
	bin?: string | Record<string, string>;
	peerDependencies?: Record<string, string>;
	peerDependenciesMeta?: Record<string, { optional?: boolean }>;
	workspaces?: string[] | { packages?: string[] };
}

/** The `package.json` in `dir`, or `null` when it is missing or unreadable. */
async function manifestIn(dir: string): Promise<Manifest | null> {
	let read = await wrap(async () => {
		return JSON.parse(await readFile(join(dir, "package.json"), "utf8")) as Manifest;
	});
	return isSuccess(read) ? read.data : null;
}

/** The path of the `sdxc-<name>` binary a package in `dir` declares, or `null`. */
function binaryOf(dir: string, manifest: Manifest, name: string): string | null {
	let bin = manifest.bin;
	let target = typeof bin === "string" ? bin : bin?.[`sdxc-${name}`];
	return target === undefined ? null : join(dir, target);
}

/**
 * The folder of the workspace package named `@sdxc/<name>` that the workspace root `dir`
 * declares, through a `packages/*`-style pattern or an exact path, or `null`.
 */
async function workspacePackage(dir: string, manifest: Manifest, name: string) {
	let patterns = Array.isArray(manifest.workspaces)
		? manifest.workspaces
		: (manifest.workspaces?.packages ?? []);
	for (let pattern of patterns) {
		let folder = pattern.endsWith("/*")
			? join(dir, pattern.slice(0, -2), name)
			: join(dir, pattern);
		let candidate = await manifestIn(folder);
		if (candidate?.name === `@sdxc/${name}`) return { folder, manifest: candidate };
	}
	return null;
}

/** A copy of `@sdxc/<name>` found on disk: its folder and the binary it declares. */
export interface InstalledPackage {
	folder: string;
	binary: string;
	/** The installed version, `null` for a workspace's checked-out source. */
	version: string | null;
}

/**
 * The copy of `@sdxc/<name>` installed at or above `cwd`, or declared by a workspace that
 * contains `cwd`, or `null` when neither holds it. A workspace runs its checked-out source,
 * and a project runs the version it installs.
 */
export async function installedPackage(
	cwd: string,
	name: string,
): Promise<InstalledPackage | null> {
	let dir = cwd;
	for (;;) {
		let installed = join(dir, "node_modules", "@sdxc", name);
		let manifest = await manifestIn(installed);
		if (manifest !== null) return found(installed, manifest, name, manifest.version ?? null);
		let root = await manifestIn(dir);
		let member = root === null ? null : await workspacePackage(dir, root, name);
		if (member !== null) return found(member.folder, member.manifest, name, null);
		let parent = dirname(dir);
		if (parent === dir) return null;
		dir = parent;
	}
}

/** The copy of `@sdxc/<name>` in `folder`'s own `node_modules`, or `null`. */
export async function packageIn(folder: string, name: string): Promise<InstalledPackage | null> {
	let installed = join(folder, "node_modules", "@sdxc", name);
	let manifest = await manifestIn(installed);
	return manifest === null ? null : found(installed, manifest, name, manifest.version ?? null);
}

/** The package in `folder` with its `sdxc-<name>` binary, or `null` when it declares none. */
function found(
	folder: string,
	manifest: Manifest,
	name: string,
	version: string | null,
): InstalledPackage | null {
	let binary = binaryOf(folder, manifest, name);
	return binary === null ? null : { folder, binary, version };
}

/**
 * The optional peers of the package in `folder` that no `node_modules` at or above it holds,
 * as `name@range` install specifiers. A command line's own dependencies (`@sdxc/cli`, `remix`)
 * are optional peers, so a library install leaves them out and running the binary needs them.
 */
export async function missingPeers(folder: string): Promise<string[]> {
	let manifest = await manifestIn(folder);
	let peers = Object.entries(manifest?.peerDependencies ?? {}).filter(
		([peer]) => manifest?.peerDependenciesMeta?.[peer]?.optional === true,
	);
	let missing: string[] = [];
	for (let [peer, range] of peers) {
		if (!(await resolvable(folder, peer))) missing.push(`${peer}@${range}`);
	}
	return missing;
}

/** Whether `peer` is installed in a `node_modules` at or above `folder`. */
async function resolvable(folder: string, peer: string): Promise<boolean> {
	let dir = folder;
	for (;;) {
		if ((await manifestIn(join(dir, "node_modules", peer))) !== null) return true;
		let parent = dirname(dir);
		if (parent === dir) return false;
		dir = parent;
	}
}

/**
 * The folder `sdxc pkg` installs a downloaded command line into, one per package and version
 * under the user's cache (`$XDG_CACHE_HOME`, else `~/.cache`), so a second run reuses it.
 *
 * @param version - An exact version, a release the version may not pass, or `null` for the newest
 */
export function cacheFolder(
	env: Record<string, string | undefined>,
	name: string,
	version: string | null,
): string {
	let root = env.XDG_CACHE_HOME ?? join(env.HOME ?? homedir(), ".cache");
	return join(root, "sdxc", "pkg", `${name}@${version ?? "latest"}`);
}

/**
 * The command that installs `specifiers` into `folder` with Bun, or npm without it. Each run
 * adds to the folder's own `package.json`, so peers installed later keep the package beside them.
 */
export function installCommand(
	folder: string,
	specifiers: readonly string[],
	bun: boolean,
): string[] {
	if (bun) return ["bun", "add", "--cwd", folder, ...specifiers];
	return ["npm", "install", "--prefix", folder, "--no-audit", "--no-fund", ...specifiers];
}

/** The command that runs a package's `binary` with `args`, under Bun when it is on `PATH`. */
export function runCommand(binary: string, args: readonly string[], bun: boolean): string[] {
	return [bun ? "bun" : "node", binary, ...args];
}

/**
 * The specifier a download installs: the exact version a project installs, the newest version
 * at the project's release (a daily release republishes only what changed), or the newest.
 */
export function downloadSpecifier(
	name: string,
	version: string | null,
	release: string | null,
): string {
	if (version !== null) return `@sdxc/${name}@${version}`;
	if (release !== null) return `@sdxc/${name}@<=${release}`;
	return `@sdxc/${name}@latest`;
}

/**
 * Whether an executable named `program` is in one of `path`'s directories. On Windows the file
 * carries an extension, so `bun.exe` and `bun.cmd` count as `bun` there.
 *
 * @param platform - The operating system, as `process.platform` names it
 */
export async function onPath(
	program: string,
	path: string | undefined,
	platform: NodeJS.Platform = process.platform,
): Promise<boolean> {
	let names = platform === "win32" ? [`${program}.exe`, `${program}.cmd`, program] : [program];
	for (let dir of (path ?? "").split(delimiter)) {
		if (dir === "") continue;
		for (let name of names) {
			if (isSuccess(await wrap(() => stat(join(dir, name))))) return true;
		}
	}
	return false;
}

/**
 * The release the project around `cwd` pins its `@sdxc` packages to, or `null` outside a
 * project or in one that pins none, so a downloaded command line matches the project's code.
 */
export async function projectRelease(cwd: string): Promise<string | null> {
	let root = await findProjectRoot(cwd);
	if (isFailure(root)) return null;
	let manifest = await readManifest(root.data);
	return isFailure(manifest) ? null : currentRelease(manifest.data.manifest);
}
