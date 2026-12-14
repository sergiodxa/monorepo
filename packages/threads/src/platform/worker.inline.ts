/**
 * Cloudflare Workers have no threads, so this variant starts none: the pool imports the job's
 * module and calls its export on the current thread, where the job's own slicing shares the
 * thread with other requests.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { WorkerPlatform } from "./types.js";

/** No `spawn`: every job runs inline. */
export default { variant: "inline", spawn: undefined } satisfies WorkerPlatform;
