/**
 * How a room draws the archer, whose bow points at its target from the start of the signal, and its arrows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Ally } from "~/app/services/game/allies/state";
import type { Vector } from "~/app/services/game/types";
import type { AllyPictures } from "~/resources/art/artwork";

import { ARCHER } from "~/app/services/game/allies/kinds/archer";
import { PULLS, STRING_AT } from "~/resources/art/weapons";

import type { Brush } from "../scene";

import { hold } from "../brush";

import type { AllyDrawing } from "./drawing";

import { BONES, drawSkeleton } from "./bones";

/** The pictures of what it holds. */
type Held = AllyPictures<"arrow" | "bow" | "bowFull" | "bowHalf">["held"];

/** Where the bow points while there is nothing to shoot, by the side the archer looks at. */
const LOWERED: Readonly<Record<Ally["facing"], number>> = {
	right: 0.45,
	left: 2.7,
	down: 0.9,
	up: -0.6,
};

/** Draws the bow of the archer, with an arrow on its string from the start of the signal to the shot. */
function drawBow(brush: Brush, arms: Held, { action, facing }: Ally, { x, y }: Vector): void {
	let isDrawing = action.kind === "windup";
	let turn = "aim" in action ? Math.atan2(action.aim.y, action.aim.x) : LOWERED[facing];
	let grip = { x: x + Math.cos(turn) * 6, y: y - 6 + Math.sin(turn) * 5, turn };
	let isFull = isDrawing && action.time > ARCHER.windup * 0.45;
	let pull = isFull ? ("full" as const) : ("half" as const);
	let picture = isFull ? arms.bowFull : arms.bowHalf;
	hold(brush, isDrawing ? picture : arms.bow, { ...grip, from: [STRING_AT + 5.5, 8.5] });
	if (isDrawing) hold(brush, arms.arrow, { ...grip, from: [4.5 + PULLS[pull], 2.5] });
}

/** How a room draws the archer. */
export const ARCHER_DRAWING: AllyDrawing = {
	...BONES,
	draw: (brush, scene, ally) => {
		let { held, walk } = scene.artwork.allies.archer;
		drawSkeleton(brush, scene, ally, { walk, carried: (at) => drawBow(brush, held, ally, at) });
	},
	shot: {
		light: { glow: "necromancy", size: 0.3 },
		draw: (brush, { artwork }, { turn, x, y }) => {
			hold(brush, artwork.allies.archer.held.arrow, { x, y: y - 4, turn, from: [9, 2.5] });
		},
	},
};
