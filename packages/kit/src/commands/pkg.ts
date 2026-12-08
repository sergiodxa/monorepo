/**
 * The `sdxc pkg` handler: runs an `@sdxc` package's command line with every token after its
 * name as typed, from the copy the project installs or one cached from npm, so one global `sdxc` reaches
 * every package's command line. A mistyped name gets a suggestion and never runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import type { Env, Exec, ExecOptions } from "@sdxc/cli";
import type { Result } from "@sdxc/result";

import { createCommand, ExecError, exit, success } from "@sdxc/cli";
import { failure, isFailure, isSuccess, wrap } from "@sdxc/result";

import { SDXC_COMMANDS } from "../contract.js";
import { PACKAGE_COMMAND_LINES } from "../pkg/catalog.js";
import {
	cacheFolder,
	downloadSpecifier,
	installCommand,
	installedPackage,
	lookupPackage,
	missingPeers,
	onPath,
	packageIn,
	projectRelease,
	requestURL,
	runCommand,
} from "../pkg/resolve.js";

/**
 * Tokens that ask `sdxc pkg` itself for help when they come first; after a package name they
 * belong to that package's command line.
 */
const HELP_FLAGS = new Set(["--help", "-h", "help"]);

/** The packages with a command line, one per line with what each does, for a bare `sdxc pkg`. */
function listing(): string {
	let names = Object.keys(PACKAGE_COMMAND_LINES);
	let width = Math.max(...names.map((name) => name.length));
	let rows = names.map((name) => `  ${name.padEnd(width)}  ${PACKAGE_COMMAND_LINES[name]}`);
	return [
		"Usage: sdxc pkg <name> [command] [options]",
		"",
		"Run an @sdxc package's command line, from the project's copy or installed into ~/.cache/sdxc.",
		"Everything after <name> goes to the package; `sdxc pkg <name> --help` shows its commands.",
		"",
		"Packages with a command line:",
		...rows,
		"",
	].join("\n");
}

/** What `binaryFor` needs from the run. */
interface BinaryContext {
	cwd: string;
	env: Env;
	exec: (command: string[], options?: ExecOptions) => ReturnType<Exec>;
}

/**
 * The binary `sdxc pkg <name>` runs: the project's or workspace's copy when every optional
 * peer its command line needs resolves from it, and otherwise one installed into the cache
 * with those peers beside it. Installs print to stderr, so the package's stdout stays its own.
 *
 * @param bun - Whether `bun` is on `PATH`, which also picks the installer
 */
async function binaryFor(
	ctx: BinaryContext,
	name: string,
	bun: boolean,
): Promise<Result<string, Error>> {
	let installed = await installedPackage(ctx.cwd, name);
	if (installed !== null && (await missingPeers(installed.folder)).length === 0) {
		return success(installed.binary);
	}

	let version = installed?.version ?? null;
	let release = version === null ? await projectRelease(ctx.cwd) : null;
	let folder = cacheFolder(ctx.env, name, version ?? release);
	await mkdir(folder, { recursive: true });
	await wrap(() =>
		writeFile(join(folder, "package.json"), '{ "private": true }\n', { flag: "wx" }),
	);

	let install = (specifiers: string[]) =>
		ctx.exec(installCommand(folder, specifiers, bun), { cwd: folder, stdio: "stderr" });

	let cached = await packageIn(folder, name);
	if (cached === null || (version === null && release === null)) {
		let added = await install([downloadSpecifier(name, version, release)]);
		if (isFailure(added)) return added;
		cached = await packageIn(folder, name);
	}
	if (cached === null) return failure(new Error(`Installing @sdxc/${name} left no sdxc-${name}`));

	let peers = await missingPeers(cached.folder);
	if (peers.length > 0) {
		let added = await install(peers);
		if (isFailure(added)) return added;
	}
	return success(cached.binary);
}

/**
 * Lists the packages when no name is given; exits 2 for a name without a command line, naming
 * the closest one or where to request it; otherwise hands the package's exit code back.
 */
export default createCommand(SDXC_COMMANDS.pkg, {
	middleware: [],
	/** Runs the named package's command line with its output on the terminal. */
	async handler(ctx) {
		let [input, ...args] = ctx.arguments.args;
		if (input === undefined || HELP_FLAGS.has(input)) {
			ctx.stdout(listing());
			return success();
		}
		let found = lookupPackage(input);
		if (found.kind === "without-command-line") {
			return exit(
				2,
				`@sdxc/${found.name} has no command line yet.\nTell us what you'd use it for: ${requestURL(found.name)}`,
			);
		}
		if (found.kind === "unknown") {
			let hint =
				found.suggestion === undefined
					? "Run `sdxc pkg` to list them."
					: `Did you mean \`${["sdxc pkg", found.suggestion, ...args].join(" ")}\`?`;
			return exit(2, `No @sdxc package command line is named "${found.name}". ${hint}`);
		}
		let bun = await onPath("bun", ctx.env.PATH);
		let binary = await binaryFor(ctx, found.name, bun);
		if (isFailure(binary)) return binary;
		let ran = await ctx.exec(runCommand(binary.data, args, bun), {
			cwd: ctx.cwd,
			stdio: "inherit",
		});
		if (isSuccess(ran)) return success();
		if (ran.error instanceof ExecError && ran.error.code !== null) return exit(ran.error.code);
		return ran;
	},
});
