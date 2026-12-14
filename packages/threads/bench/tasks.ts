/**
 * The contract the benchmark offloads through this package: the same three jobs piscina and
 * tinypool run from their own files, each taking one argument.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { task, tasks } from "../src/contract.js";

export default tasks({
	echo: task<(value: unknown) => unknown>(),
	bounce: task<(buffer: ArrayBuffer) => ArrayBuffer>(),
	spin: task<(ms: number) => number>(),
});
