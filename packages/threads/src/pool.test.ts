/**
 * The pool on Node's `worker_threads`, through the variant the `node` condition selects:
 * values, failures, transfers, shared memory, progress, cancellation queued and running,
 * crashes, sizing and closing, observed by `pool.cases.ts` and asserted by `threaded.cases.ts`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { observe } from "./pool.cases.js";
import { describeThreaded } from "./threaded.cases.js";

describeThreaded("Pool on Node", () => observe(new URL("./jobs.cases.ts", import.meta.url)), {
	variant: "node",
	sharedMemory: true,
});
