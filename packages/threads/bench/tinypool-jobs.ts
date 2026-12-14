/**
 * The compared jobs for tinypool's workers, the same as `jobs.ts` but self-contained, so a worker
 * loads the file alone, and with `bounce` moving its buffer back through tinypool's own marker.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { Tinypool } from "tinypool";

/** Returns its input, structured-cloned both ways: the cost of the hop itself. */
export function echo<T>(value: T): T {
	return value;
}

/** Holds the thread for `ms`, the way a short CPU-bound job does. */
export function spin(ms: number): number {
	let end = performance.now() + ms;
	let turns = 0;
	while (performance.now() < end) turns += 1;
	return turns;
}

/** Returns the buffer it received, moved back rather than copied. */
export function bounce(buffer: ArrayBuffer): unknown {
	return Tinypool.move(buffer);
}
