/**
 * How a room draws the mage, whose staff gathers a dart of darkness before each shot.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Ally } from "~/app/services/game/allies/state";
import type { Vector } from "~/app/services/game/types";
import type { Picture } from "~/resources/art/sprite";

import { MAGE } from "~/app/services/game/allies/kinds/mage";

import type { Brush, Scene } from "../scene";

import { hold } from "../brush";
import { drawEffectAt } from "../studio";

import type { AllyDrawing } from "./drawing";

import { BONES, drawSkeleton } from "./bones";

/** The effect of its dart, in the air and on its staff. */
const DART = "skeleton-mage/flight";

/** Draws its staff, with the dart growing over it while it prepares one. */
function drawStaff(
	brush: Brush,
	{ staff, time }: Pick<Scene, "time"> & { staff: Picture },
	{ action, facing }: Ally,
	{ x, y }: Vector,
): void {
	let raised = action.kind === "windup" ? 4 : 0;
	let at = { x: x + (facing === "left" ? -8 : 8), y: y - 1 - raised };
	hold(brush, staff, { ...at, from: [2.5, 16] });
	if (action.kind !== "windup") return;
	let size = 0.3 + 0.7 * (action.time / MAGE.windup);
	drawEffectAt(brush, DART, { x: at.x, y: at.y - 16 }, { time, size });
}

/** How a room draws the mage. */
export const MAGE_DRAWING: AllyDrawing = {
	...BONES,
	draw: (brush, scene, ally) => {
		let { held, walk } = scene.artwork.allies.mage;
		let { time } = scene;
		let carried = (at: Vector) => drawStaff(brush, { staff: held.staff, time }, ally, at);
		drawSkeleton(brush, scene, ally, { walk, carried });
	},
	shot: {
		light: { glow: "darkness", size: 0.5 },
		draw: (brush, { time }, { turn, x, y }) => {
			drawEffectAt(brush, DART, { x, y }, { time, turn });
		},
	},
};
