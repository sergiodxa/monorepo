/**
 * The transforms a thread runs, the ones heavy enough to send there: blur, sharpen and
 * quantize, each the same code as inline, unsliced, its output rows sent back in batches.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createTask } from "@sdxc/threads";

import taskset from "../tasks.js";
import { serveOperation } from "../thread/operation.js";

import { blur, sharpen } from "./filters.js";
import { quantize } from "./quantize.js";

/** Runs the transform the request names over the source the caller streams. */
export default createTask(import.meta.url, taskset.image.transform, (port, request) =>
	serveOperation(port, request, { blur, sharpen, quantize }),
);
