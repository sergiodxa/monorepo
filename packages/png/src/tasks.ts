/**
 * The tasks `@sdxc/png` runs on `@sdxc/threads`: a decode and an encode, each driven over its
 * own port by `@sdxc/image/thread`. Each handler is a file of its own, so a bundle that splits
 * dynamic imports gives the thread only the half of the codec it runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { DecodeTask, EncodeTask } from "@sdxc/image/thread";

import { task, tasks } from "@sdxc/threads";

/** The PNG decode and encode tasks, which `decode.task.ts` and `encode.task.ts` handle. */
export default tasks({
	png: {
		decode: task<DecodeTask>(),
		encode: task<EncodeTask>(),
	},
});
