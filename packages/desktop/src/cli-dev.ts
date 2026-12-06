/**
 * The `sdxc-desktop dev` handler: builds the app, runs it with `DESKTOP_DEBUG=1`, and on
 * every change under the watched folders rebuilds only the bundles and touches the stamp
 * the host polls, so the app reloads its server and windows without recompiling Swift.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { watch } from "node:fs";
import { writeFile } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";

import type { AnyCommandContext } from "@sdxc/cli";

import { CancelledError, createCommand, exit, success } from "@sdxc/cli";
import { isFailure, wrap } from "@sdxc/result";

import type { BuildPlan } from "./cli-build.js";

import { buildApp, bundle, planBuild } from "./cli-build.js";
import { DESKTOP_COMMANDS } from "./cli-contract.js";

/** The file under `Contents/Resources` the host's debug build polls for a reload. */
export const RELOAD_STAMP = ".reload";

/** How long changes settle before a rebuild, so one save of many files rebuilds once. */
const SETTLE_MS = 150;

/**
 * Runs until the app quits or Ctrl-C stops it, both exit 0. A failing rebuild prints
 * its error and leaves the app on its last good bundles; the initial build's failures
 * exit as `build` does.
 */
export default createCommand(DESKTOP_COMMANDS.dev, async (ctx) => {
	let planned = await planBuild(ctx, ctx.arguments.server, ctx.flags);
	if (isFailure(planned)) return planned;
	let plan = planned.data;
	let built = await buildApp(ctx, plan);
	if (built !== null) return built;

	let roots =
		ctx.flags.watch.length > 0 ? ctx.flags.watch.map((dir) => resolve(ctx.cwd, dir)) : [ctx.cwd];
	let out = resolve(ctx.cwd, ctx.flags.out);
	let rebuilder = createRebuilder(ctx, plan);
	let stop = new AbortController();
	for (let root of roots) {
		let watching = wrap(() =>
			watch(root, { recursive: true, signal: stop.signal }, (_event, filename) => {
				if (isWatched(root, filename, out)) rebuilder.schedule();
			}),
		);
		if (isFailure(watching)) {
			stop.abort();
			return exit(2, `Cannot watch ${root}: ${watching.error.message}`);
		}
	}
	ctx.stderr(`Running ${plan.layout.app}; watching ${roots.join(", ")}\n`);

	let ran = await ctx.exec([plan.layout.executable], {
		env: { DESKTOP_DEBUG: "1" },
		stdio: "inherit",
	});
	stop.abort();
	await rebuilder.idle();
	if (isFailure(ran) && !(ran.error instanceof CancelledError)) {
		return exit(1, `${plan.name} exited: ${ran.error.message}`);
	}
	return success();
});

/** Rebuilds that never overlap: a change during a rebuild queues exactly one more. */
interface Rebuilder {
	schedule(): void;
	/** Resolves once no rebuild is running or waiting. */
	idle(): Promise<void>;
}

/** Debounces changes into bundle rebuilds, each followed by a fresh reload stamp. */
function createRebuilder(ctx: AnyCommandContext, plan: BuildPlan): Rebuilder {
	let timer: ReturnType<typeof setTimeout> | undefined;
	let running: Promise<void> | null = null;
	let again = false;

	let rebuild = async () => {
		let bundled = await bundle(ctx, plan);
		if (bundled === null) {
			let stamp = join(plan.layout.resources, RELOAD_STAMP);
			let touched = await wrap(() => writeFile(stamp, `${Date.now()}\n`));
			ctx.stderr(isFailure(touched) ? `Cannot write ${stamp}\n` : "Rebuilt; reloading\n");
		} else {
			ctx.stderr(`Rebuild failed: ${bundled.error.message}\n`);
		}
	};
	let start = () => {
		timer = undefined;
		if (running !== null) {
			again = true;
			return;
		}
		running = rebuild().finally(() => {
			running = null;
			if (again) {
				again = false;
				start();
			}
		});
	};

	return {
		schedule() {
			if (timer !== undefined) clearTimeout(timer);
			timer = setTimeout(start, SETTLE_MS);
		},
		async idle() {
			if (timer !== undefined) clearTimeout(timer);
			timer = undefined;
			again = false;
			while (running !== null) await running;
		},
	};
}

/**
 * Whether a change to `filename` under `root` is a source change: anything except the
 * build output, `node_modules` and dot folders such as `.git`.
 */
export function isWatched(root: string, filename: string | null, out: string): boolean {
	if (filename === null) return true;
	let path = resolve(root, filename);
	let fromOut = relative(out, path);
	if (fromOut === "" || (!fromOut.startsWith("..") && !fromOut.startsWith(sep))) return false;
	return !filename
		.split(sep)
		.some((segment) => segment === "node_modules" || segment.startsWith("."));
}
