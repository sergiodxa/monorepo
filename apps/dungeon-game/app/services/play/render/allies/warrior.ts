/**
 * How a room draws the warrior: its sword goes back before a cut and through after it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Ally } from "~/app/services/game/allies/state";
import type { Vector } from "~/app/services/game/types";
import type { AllyPictures } from "~/resources/art/artwork";

import { FACINGS } from "~/app/services/game/combat";

import type { Brush } from "../scene";

import { hold } from "../brush";

import type { AllyDrawing } from "./drawing";

import { BONES, drawSkeleton } from "./bones";

/** The pictures of what it holds. */
type Held = AllyPictures<"blade" | "shield">["held"];

/** The angle an ally holds its blade at, and how far forward: back before a cut, and through it after. */
function bladeOf({ action, facing }: Ally): { turn: number; out: number } {
	let front = FACINGS[facing];
	let rest = facing === "left" ? Math.PI - 0.8 : 0.8;
	if (action.kind !== "windup" && action.kind !== "strike") {
		return { turn: facing === "up" ? -0.8 : rest, out: 6 };
	}
	let aim = Math.atan2(action.aim.y, action.aim.x);
	let side = front.x < 0 ? 1 : -1;
	if (action.kind === "windup") return { turn: aim + side * 1.7, out: 5 };
	let share = Math.min(1, action.time / 0.12);
	return { turn: aim + side * (1.3 - share * 2.5), out: 8 };
}

/** Draws its sword. */
function drawBlade(brush: Brush, { blade }: Held, ally: Ally, { x, y }: Vector): void {
	let side = ally.facing === "left" ? -1 : 1;
	let { out, turn } = bladeOf(ally);
	let grip = { x: x + Math.cos(turn) * 2 + 5 * side, y: y - 8 + Math.sin(turn) * (out - 5), turn };
	hold(brush, blade, { ...grip, from: [2, 2.5] });
}

/** Draws its shield on the side it looks at. */
function drawShield(brush: Brush, { shield }: Held, { facing }: Ally, { x, y }: Vector): void {
	let across = { down: -4, up: 4, left: -7, right: 7 }[facing];
	hold(brush, shield, { x: x + across, y: y - 2, from: [5, 12] });
}

/** How a room draws the warrior. */
export const WARRIOR_DRAWING: AllyDrawing = {
	...BONES,
	draw: (brush, scene, ally) => {
		let { held, walk } = scene.artwork.allies.warrior;
		let carried = (at: Vector) => {
			drawBlade(brush, held, ally, at);
			drawShield(brush, held, ally, at);
		};
		drawSkeleton(brush, scene, ally, { walk, carried });
	},
};
