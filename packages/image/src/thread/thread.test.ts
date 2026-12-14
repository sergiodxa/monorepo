/**
 * Codec jobs on Node's threads, observed by `observe.cases.ts` and asserted by
 * `thread.cases.ts`; the same scenarios run under Bun in a child process, whose report
 * `thread.bun.probe.ts` prints.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile } from "node:child_process";
import { promisify } from "node:util";

import type { Observations } from "./observe.cases.js";

import { observe } from "./observe.cases.js";
import { describeThreading } from "./thread.cases.js";

/** Runs the scenarios under Bun and parses the observations it prints. */
async function observeInBun(): Promise<Observations> {
	let probe = new URL("./thread.bun.probe.ts", import.meta.url).pathname;
	let { stdout } = await promisify(execFile)("bun", [probe], { timeout: 60_000 });
	return JSON.parse(stdout) as Observations;
}

describeThreading("codec jobs on Node", observe);
describeThreading("codec jobs on Bun", observeInBun);
