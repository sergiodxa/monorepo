/**
 * The image operations that run on `@sdxc/threads`: resizing, the heavy transforms (blur,
 * sharpen, quantize) and a whole transcode. Each task's handler is a file of its own, so a
 * bundle that splits dynamic imports gives a thread only the operations it runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { task, tasks } from "@sdxc/threads";

import type { OperationTask, TranscodeTask } from "./thread/protocol.js";

/** The tasks, handled by `resize.task.ts`, `transform.task.ts` and `transcode.task.ts`. */
export default /* #__PURE__ */ tasks({
	image: {
		resize: task<OperationTask>(),
		transform: task<OperationTask>(),
		transcode: task<TranscodeTask>(),
	},
});
