/**
 * The burst a caller throws, drawn on the page's own thread by the stage every burst shares.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { ConfettiOptions } from "./plan.js";

import { plan } from "./plan.js";
import { perform } from "./stage.js";

export type { ConfettiOptions, Flight, Point } from "./plan.js";

export { MAX_COUNT } from "./plan.js";

/**
 * Throws confetti over the page, or out of `from`. A visitor who prefers reduced motion sees
 * none, and neither does a server render.
 *
 * @returns A promise that resolves once every piece is gone or `signal` aborts, and rejects with
 * the error a custom shape threw.
 * @throws RangeError when a number is out of its range, `colors` or `shapes` is
 * empty, or a color is not one CSS knows.
 * @example confetti()
 * @example confetti({ from: event.currentTarget, shapes: "heart", colors: brand })
 */
export function confetti(options: ConfettiOptions = {}): Promise<void> {
	let planned = plan(options);
	return planned ? perform(planned, options.signal) : Promise.resolve();
}
