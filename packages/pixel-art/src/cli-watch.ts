/**
 * Runs a command again each time the files around a drawing change. Every run is a process of its
 * own, since a runtime keeps the modules it already loaded and would draw the old code.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { watch } from "node:fs";
import { dirname, extname, relative, resolve, sep } from "node:path";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";

import type { AnyCommandContext } from "@sdxc/cli";
import type { Result } from "@sdxc/result";

import { ExecError } from "@sdxc/cli";
import { isFailure, success, wrap } from "@sdxc/result";

/** What a drawing can be made of. Pictures are left out, so writing one never starts another run. */
const SOURCES = new Set([".json", ".ts", ".mts", ".cts", ".tsx", ".js", ".mjs", ".cjs", ".jsx"]);

/** How long to wait for an editor that saves several files at once, in milliseconds. */
const SETTLE = 50;

/** Whether a changed file can change the drawing. Packages and hidden folders are left out. */
export function isSource(path: string): boolean {
	let isOutside = path.split(sep).some((part) => part === "node_modules" || /^\.[^.]/.test(part));
	return !isOutside && SOURCES.has(extname(path).toLowerCase());
}

/**
 * Runs `ctx`'s own command without `--watch`, and again after each change, until Ctrl+C. A run that
 * fails prints why and waits for the next change.
 *
 * @param file - The drawing, whose folder is watched too when it is outside the run's directory
 */
export async function runOnChange(
	ctx: Pick<AnyCommandContext, "argv" | "cwd" | "exec" | "signal" | "stderr">,
	file: string,
): Promise<Result<undefined, Error>> {
	let folder = dirname(resolve(ctx.cwd, file));
	let isInside = !relative(ctx.cwd, folder).startsWith("..");
	let roots = isInside ? [ctx.cwd] : [ctx.cwd, folder];
	let change = Promise.withResolvers<void>();
	let watching = await wrap(async () =>
		roots.map((root) =>
			watch(root, { recursive: true, signal: ctx.signal }, (_event, name) => {
				if (name !== null && isSource(name)) change.resolve();
			}).on("error", (error) => change.reject(error)),
		),
	);
	if (isFailure(watching)) return watching;
	ctx.signal.addEventListener("abort", () => change.resolve(), { once: true });
	let args = ctx.argv.filter((part) => part !== "--watch");
	let command = [process.execPath, ...process.execArgv, process.argv[1] as string, ...args];
	ctx.stderr("Watching for changes. Press Ctrl+C to stop.\n");
	while (!ctx.signal.aborted) {
		change = Promise.withResolvers();
		let run = await ctx.exec(command);
		if (ctx.signal.aborted) break;
		if (isFailure(run) && run.error instanceof ExecError && run.error.code === null) return run;
		let waited = await wrap(() => change.promise);
		if (isFailure(waited)) return waited;
		await delay(SETTLE);
	}
	return success(undefined);
}
