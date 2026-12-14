/**
 * The package entry point: `offload` calls a module's export on a warm thread of the shared pool,
 * `Pool` sizes a pool of its own, `Progress` carries what a running job reports, and every
 * result is a `Result` whose failure is a `ThreadError`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
export type { Thread } from "./thread.js";

export { ThreadError } from "./error.js";
export { offload, Pool, pool } from "./pool.js";
export { Progress } from "./progress.js";
