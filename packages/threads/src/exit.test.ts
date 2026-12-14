/**
 * Threads hold a process open only while they work: a script that awaits a job on the shared
 * pool gets its result, then exits on its own with the pool's threads still started, under
 * Node and Bun alike.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile } from "node:child_process";
import { join } from "node:path";
import { promisify } from "node:util";

import { describe, expect, test } from "vitest";

/** The probe the runtimes run. */
const PROBE = join(import.meta.dirname, "exit.probe.ts");

/**
 * Lets plain Node run the package's TypeScript sources: their imports name `.js` files, so a
 * missing `.js` resolves to the `.ts` beside it, as a build would have emitted.
 */
const NODE_TS_HOOKS = `data:text/javascript,${encodeURIComponent(`
import { registerHooks } from "node:module";
registerHooks({
	resolve(specifier, context, next) {
		try {
			return next(specifier, context);
		} catch (error) {
			if (error?.code !== "ERR_MODULE_NOT_FOUND" || !specifier.endsWith(".js")) throw error;
			return next(specifier.slice(0, -3) + ".ts", context);
		}
	},
});
`)}`;

/** Runs the probe and returns what it printed, failing if it is still alive after 10 seconds. */
async function probe(command: string, args: string[]): Promise<unknown> {
	let { stdout } = await promisify(execFile)(command, [...args, PROBE], { timeout: 10_000 });
	return JSON.parse(stdout);
}

describe("an idle pool never keeps a process alive", () => {
	test("on Node", async () => {
		expect(await probe("node", ["--import", NODE_TS_HOOKS])).toEqual({ threaded: true, ok: true });
	});

	test("on Bun", async () => {
		expect(await probe("bun", [])).toEqual({ threaded: true, ok: true });
	});
});
