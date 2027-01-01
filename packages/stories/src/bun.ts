/**
 * Reaching Bun from a command line that may run on Node. Bun is what loads a story's
 * TypeScript, JSX and stylesheets straight from source, so every command hands its work to it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { existsSync } from "node:fs";
import { join } from "node:path";

import type { ChainContext } from "@sdxc/cli";

import { isFailure } from "@sdxc/result";

/** What to print when Bun is missing. */
export const NEEDS_BUN =
	"sdxc-stories runs on Bun, which is not installed. Get it from https://bun.com, then run this again.";

/** The Bun running this process, or the one on `PATH`. */
const BUN = process.versions.bun === undefined ? "bun" : process.execPath;

/** Whether Bun can be started. */
export async function hasBun(ctx: Pick<ChainContext, "exec">): Promise<boolean> {
	return !isFailure(await ctx.exec([BUN, "--version"], { stdio: "ignore" }));
}

/**
 * The command that runs this package's own process under Bun.
 *
 * @param flags - Bun's own flags.
 * @param args - What to do: `["serve", port]`, `["check"]`, `["screenshot", options]` or `["diff", options]`.
 */
export function bunCommand(flags: string[], args: string[]): string[] {
	let source = join(import.meta.dirname, "process.ts");
	let entry = existsSync(source) ? source : join(import.meta.dirname, "process.js");
	return [BUN, ...flags, entry, ...args];
}
