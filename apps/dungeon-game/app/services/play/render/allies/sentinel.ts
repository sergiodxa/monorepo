/**
 * How a room draws the guardian of runes: the stone turned to where it looks, the light it gathers in its
 * chest before a shot, and the splinter it shoots.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "~/app/services/game/types";

import { SENTINEL } from "~/app/services/game/allies/kinds/sentinel";

import { drawBody } from "../brush";
import { drawEffectAt, toned } from "../studio";

import type { AllyDrawing } from "./drawing";

import { FLASH, placeOf } from "./drawing";

/** The row where the head of the stone ends. */
const NECK = 14;

/** How far from its middle the light of its chest shows, by the side it looks at; behind it from its back. */
const CHEST: Readonly<Record<"down" | "left" | "right", Vector>> = {
	down: { x: 0, y: -8 },
	left: { x: -3, y: -8 },
	right: { x: 3, y: -8 },
};

/** How a room draws the guardian. */
export const SENTINEL_DRAWING: AllyDrawing = {
	tall: 25,
	shadow: 1.15,
	light: { glow: "runes", size: 0.34 },
	draw: (brush, { artwork, time }, ally) => {
		let { action, facing, sinceHit } = ally;
		let { x, y } = placeOf(ally, time);
		let picture = artwork.allies.sentinel.held[facing];
		drawBody(brush, toned(picture, sinceHit < FLASH ? "flash" : null), x, y, 1, NECK);
		if (action.kind !== "windup" || facing === "up") return;
		let from = CHEST[facing];
		let play = { time: action.time * (0.45 / SENTINEL.windup) };
		drawEffectAt(brush, "rune-guardian/gathers", { x: x + from.x, y: y + from.y }, play);
	},
	shot: {
		light: { glow: "runes", size: 0.4 },
		draw: (brush, { time }, { turn, x, y }) => {
			drawEffectAt(brush, "rune-guardian/flight", { x, y: y - 4 }, { time, turn });
		},
	},
};
