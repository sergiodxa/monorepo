/**
 * The resize a thread runs: the same resampler as inline, unsliced, over the rows the caller
 * sends, its output rows sent back in batches.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createTask } from "@sdxc/threads";

import taskset from "../tasks.js";
import { serveOperation } from "../thread/operation.js";

import { resize } from "./resize.js";

/** Resizes the source the caller streams over the job's port. */
export default createTask(import.meta.url, taskset.image.resize, (port, request) =>
	serveOperation(port, request, { resize }),
);
