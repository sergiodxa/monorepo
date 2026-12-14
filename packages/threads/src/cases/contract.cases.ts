/**
 * The contract the pool's tests offload on every runtime: one task per behaviour they observe
 * (values, throws, crashes, transfers, shared memory, progress, identity), and a nested group
 * whose handler loads lazily from a file of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { task, tasks } from "../contract.js";

export default tasks({
	add: task<(a: number, b: number) => number>(),
	identity: task<(ms?: number) => number>(),
	spin: task<(ms: number) => number>(),
	hang: task<(ms: number) => string>(),
	fail: task<(message: string) => never>(),
	crash: task<() => never>(),
	unclonable: task<() => () => void>(),
	double: task<(bytes: Uint8Array) => { length: number; doubled: Uint8Array }>(),
	rows: task<(shared: SharedArrayBuffer, count: number) => number, number>(),
	unmapped: task<() => void>(),
	math: { multiply: task<(a: number, b: number) => number>() },
});
