/**
 * A render handler that ends its thread instead of rendering, which `crash.test.ts` maps in
 * place of the real one to see how a render reports a thread that died under it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createTask } from "@sdxc/threads";

import taskset from "./tasks.js";

export default createTask(import.meta.url, taskset.raster.render, () => process.exit(1));
