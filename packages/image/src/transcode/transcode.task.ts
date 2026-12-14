/**
 * The transcode a thread runs: a decode, its operations and an encode in one job, so the pixels
 * stay on the thread and only compressed bytes cross.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createTask } from "@sdxc/threads";

import taskset from "../tasks.js";

import { serveTranscode } from "./serve.js";

/** Transcodes the input the caller streams over the job's port. */
export default createTask(import.meta.url, taskset.image.transcode, (port, request) =>
	serveTranscode(port, request),
);
