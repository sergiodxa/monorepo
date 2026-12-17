/**
 * The contract of a task that decompresses until it is aborted, kept apart from the shared test
 * contract because its handler needs `node:zlib`, which browsers lack.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { task, tasks } from "../contract.js";

export default tasks({ inflateForever: task<(started: SharedArrayBuffer) => never>() });
