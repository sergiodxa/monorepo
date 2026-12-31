/**
 * What an adventurer leaves on a floor as they go on: the ring of stones of a fire put out, a note held down by a
 * stone, and a bundle tied to be picked up on the way back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Trace } from "~/app/services/game/guildmates/others/state";

import type { Plate } from "./bitmap";

import { BUNDLE } from "./traces/bundle";
import { FIRE } from "./traces/fire";
import { NOTE } from "./traces/note";

/** The drawing of each one. */
const TRACES = {
	fire: { bitmap: FIRE },
	note: { bitmap: NOTE },
	bundle: { bitmap: BUNDLE },
} as const satisfies Readonly<Record<Trace, Plate>>;

/** What somebody left, as it lies on the floor. */
export function traceDrawing(trace: Trace): Plate {
	return TRACES[trace];
}
