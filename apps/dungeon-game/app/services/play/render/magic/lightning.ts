/**
 * How lightning is drawn in a room: the clouds of a storm with each of its bolts, and the floor it leaves
 * charged.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { SCREEN } from "~/app/services/game/floor";

import type { Brush, Scene } from "../scene";

import { drawEffectAt } from "../studio";

import type { BranchDrawing } from "./drawing";

import { burstAt, groundOf, signOf } from "./drawing";

/** Draws the clouds of a storm while there is one. */
function drawClouds(brush: Brush, { game, time }: Scene): void {
	if (game.magic.field.storms.length === 0) return;
	for (let cloud = 0; cloud < 3; cloud++) {
		let drift = Math.sin(time * 0.6 + cloud * 2) * 8;
		let at = { x: (SCREEN.width * (cloud + 0.5)) / 3 + drift, y: 26 + (cloud % 2) * 6 };
		drawEffectAt(brush, "storm/clouds", at, { time: time + cloud * 0.4 });
	}
}

/** How lightning draws what its spells do in a room. */
export const LIGHTNING_DRAWING: BranchDrawing<"lightning"> = {
	zones: { charge: groundOf("storm/area", 14) },
	falls: { bolt: signOf("storm/sign", ({ x, y }) => ({ x, y, size: 0.3 })) },
	explosions: {
		storm: (event) => [burstAt("storm/flight", event), burstAt("storm/impact", event)],
	},
	over: drawClouds,
};
