/**
 * The tasks of the test codec, declared as a codec package declares its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { task, tasks } from "@sdxc/threads";

import type { DecodeTask, EncodeTask } from "../protocol.js";

export default tasks({
	fake: {
		decode: task<DecodeTask>(),
		encode: task<EncodeTask>(),
		missing: task<DecodeTask>(),
	},
});
