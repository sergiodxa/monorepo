/**
 * How illusion is drawn in a room: the whirl of a confusion, and the lights that turn over the head of whoever
 * is under it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isUnseen } from "~/app/services/game/foes/state";
import { CONFUSION } from "~/app/services/game/magic/branches/illusion/balance";

import type { Brush, Scene } from "../scene";

import { drawEffectAt } from "../studio";

import type { BranchDrawing } from "./drawing";

import { areaOf, burstAt } from "./drawing";

/** How high over the feet of a foe the lights turn, for each unit of its size. */
const OVER = 27;

/** How a confusion that stays is drawn. */
const WHIRL = areaOf({
	name: "confusion/area",
	radius: CONFUSION.radius,
	wide: { name: "confusion/wide", radius: CONFUSION.wider },
	isFlat: true,
});

/** Draws the lights over every foe that fights the others, and over a great one while it hesitates. */
function drawDizzy(brush: Brush, { game, time }: Scene): void {
	for (let foe of game.room.foes) {
		let { confused = null, firm = 0 } = foe.mind ?? {};
		let hesitates = firm > CONFUSION.steady - CONFUSION.hesitates;
		if ((confused === null && !hesitates) || isUnseen(foe)) continue;
		drawEffectAt(brush, "confusion/sign", { x: foe.x, y: foe.y - OVER }, { time });
	}
}

/** How illusion draws what its spells do in a room. */
export const ILLUSION_DRAWING: BranchDrawing<"illusion"> = {
	zones: {
		confusion: {
			draw: (brush, zone) => (zone.length < 1 ? [] : WHIRL.draw(brush, zone)),
		},
	},
	falls: {},
	explosions: {
		confusion: (event) => [
			burstAt("confusion/impact", event, (event.radius ?? CONFUSION.radius) / CONFUSION.radius),
		],
	},
	over: drawDizzy,
};
