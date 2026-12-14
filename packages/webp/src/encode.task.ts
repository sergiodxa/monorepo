/**
 * The thread's side of a WebP encode: the same encoder `encode` runs inline, fed the source's
 * bands and sending the file through the job's port. A thread imports this file by its URL, so
 * it holds the encoder alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { serveEncode } from "@sdxc/image/thread";
import { createTask } from "@sdxc/threads";

import type { WebP } from "./webp.js";

import { encodeWebP } from "./encode-job.js";
import taskset from "./tasks.js";

export default createTask(import.meta.url, taskset.webp.encode, (port, request) =>
	serveEncode(port, request, (job, options) =>
		encodeWebP(job, undefined, options as WebP.EncodeOptions),
	),
);

/** The public `encode`, which a transcode running on this thread calls with `thread: false`. */
export { encode } from "./encode.js";
