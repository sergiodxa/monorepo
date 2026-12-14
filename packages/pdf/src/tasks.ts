/**
 * The task `@sdxc/pdf` runs on a thread: one image's whole preparation, from a file's bytes or
 * pixels to compressed samples, so decoded pixels never travel back to the calling thread.
 * Declarations only, so importing the contract loads no image code.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { task, tasks } from "@sdxc/threads";

import type { PrepareOutcome, PrepareRequest } from "./prepare.js";

export default tasks({
	pdf: {
		image: task<(request: PrepareRequest) => PrepareOutcome>(),
	},
});
