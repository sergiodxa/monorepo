/**
 * A script that runs one CPU-bound task on the shared pool and prints its result, then leaves
 * the pool idle. The process must stay alive while the job runs and exit on its own after:
 * `exit.test.ts` runs it under Node and Bun and checks both.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure } from "@sdxc/result";

import contract from "./cases/contract.cases.js";

import { createThreads, lazy } from "./index.js";

let threads = createThreads({ tasks: contract }).map(
	contract.spin,
	lazy(async () => ({ default: (await import("./cases/handlers.cases.js")).spin })),
);
let result = await threads.offload(contract.spin, { args: [100] });
process.stdout.write(
	`${JSON.stringify({ threaded: threads.pool.threaded, ok: !isFailure(result) && result.data > 0 })}\n`,
);
