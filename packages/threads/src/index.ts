/**
 * The package entry point: declare tasks in a contract with `tasks` and `task`, write each
 * handler with `createTask`, map them on a runner from `createThreads`, and `offload` a task to
 * a warm thread. Results are `Result` values whose failure is a `ThreadError`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
export type { TaskDeclaration, TaskGroup, TaskSignature } from "./contract.js";
export type { Lazy, TaskFunction, TaskHandler } from "./task.js";
export type { Thread } from "./thread.js";

export { task, tasks } from "./contract.js";
export { ThreadError } from "./error.js";
export { Pool } from "./pool.js";
export { Progress } from "./progress.js";
export { createTask, lazy } from "./task.js";
export { createThreads, Threads } from "./threads.js";
