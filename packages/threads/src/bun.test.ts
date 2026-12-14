/**
 * The pool under Bun, observed in a child process because Vitest runs on Node: the probe runs
 * the same scenarios as Node's tests and the expectations live here, so a failure names the
 * behaviour rather than an exit code.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile } from "node:child_process";
import { join } from "node:path";
import { promisify } from "node:util";

import type { Observations } from "./pool.cases.js";

import { describeThreaded } from "./threaded.cases.js";

/** Runs `bun.probe.ts` and parses the observations it prints. */
async function observeInBun(): Promise<Observations> {
	let { stdout } = await promisify(execFile)("bun", [join(import.meta.dirname, "bun.probe.ts")], {
		timeout: 60_000,
	});
	return JSON.parse(stdout) as Observations;
}

describeThreaded("Pool on Bun", observeInBun, { variant: "node", sharedMemory: true });
