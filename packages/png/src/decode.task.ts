/**
 * The PNG decode a thread runs: the same decoder as inline, unsliced, its rows sent back in
 * batches. A thread imports this file alone, with the zlib variant of the runtime it runs on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { serveDecode } from "@sdxc/image/thread";
import { createTask } from "@sdxc/threads";

import { decodePNG } from "./decode-job.js";
import taskset from "./tasks.js";

/** Decodes the file the caller streams over the job's port. */
export default createTask(import.meta.url, taskset.png.decode, (port, request) =>
	serveDecode(port, request, decodePNG),
);

/** The public `decode`, which a transcode running on this thread calls with `thread: false`. */
export { decode } from "./decode.js";
