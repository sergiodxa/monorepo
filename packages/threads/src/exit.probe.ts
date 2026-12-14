/**
 * A script that runs one CPU-bound job on the shared pool and prints its result, then leaves
 * the pool idle. The process must stay alive while the job runs and exit on its own after:
 * `exit.test.ts` runs it under Node and Bun and checks both.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure } from "@sdxc/result";

import { offload, pool } from "./index.js";

let result = await offload<number>(new URL("./jobs.cases.ts", import.meta.url), "spin", [100]);
process.stdout.write(
	`${JSON.stringify({ threaded: pool.threaded, ok: !isFailure(result) && result.data > 0 })}\n`,
);
