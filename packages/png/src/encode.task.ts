/**
 * The PNG encode a thread runs: the same encoder as inline, unsliced, its chunks sent back as
 * they are written. A source in memory is read whole, so an opaque image drops its alpha as it
 * does inline.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { serveEncode } from "@sdxc/image/thread";
import { isFailure } from "@sdxc/result";
import { createTask } from "@sdxc/threads";

import type { PNG } from "./png.js";

import { encodePNG, textChunks } from "./encode-job.js";
import taskset from "./tasks.js";

/** Encodes the bands the caller sends over the job's port, with the caller's options. */
export default createTask(import.meta.url, taskset.png.encode, (port, request) =>
	serveEncode(port, request, async (job, codec, { whole }) => {
		let options = codec as PNG.EncodeOptions;
		let image = whole ? await job.image() : undefined;
		if (image && isFailure(image)) return image;
		return await encodePNG(job, image?.data, options, textChunks(options.text));
	}),
);

/** The public `encode`, which a transcode running on this thread calls with `thread: false`. */
export { encode } from "./encode.js";
