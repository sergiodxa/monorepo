/**
 * The tasks `@sdxc/webp` runs on a thread: a decode and an encode, each in a handler file of its
 * own so a thread loads only the half of the codec it needs. Declarations only, so importing the
 * contract loads no codec code.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { DecodeTask, EncodeTask } from "@sdxc/image/thread";

import { task, tasks } from "@sdxc/threads";

export default tasks({
	webp: {
		decode: task<DecodeTask>(),
		encode: task<EncodeTask>(),
	},
});
