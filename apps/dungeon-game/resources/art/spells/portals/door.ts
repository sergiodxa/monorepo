/**
 * A door that stays open. One of the animations of the magic of portals.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { animate } from "../effect";

import type { Side } from "./side";

import { PORTAL } from "./colors";
import { drawDoor } from "./draw-door";

/** A door that stays open. */
export function door(side: Side): Animation {
	return animate(
		{ width: 46, height: 48, anchor: [23, 41], frames: 9, rate: 9, loops: true },
		PORTAL,
		(effect, frame) => drawDoor(effect, frame / 9 / 3, 1, side),
	);
}
