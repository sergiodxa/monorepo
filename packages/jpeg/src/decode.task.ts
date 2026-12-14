/**
 * The thread's side of a JPEG decode: the same decoder `decode` runs inline, fed and reported
 * through the job's port. A thread imports this file by its URL, so it holds the decode alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { serveDecode } from "@sdxc/image/thread";
import { createTask } from "@sdxc/threads";

import { decodeJPEG } from "./decode-job.js";
import taskset from "./tasks.js";

export default createTask(import.meta.url, taskset.jpeg.decode, (port, request) =>
	serveDecode(port, request, decodeJPEG),
);

/** The public `decode`, which a transcode running on this thread calls with `thread: false`. */
export { decode } from "./decode.js";
