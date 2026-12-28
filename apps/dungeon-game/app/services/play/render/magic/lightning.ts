/**
 * How lightning is drawn in a room: the clouds of a storm with each of its bolts, and the floor it leaves
 * charged.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "~/app/services/game/types";

import { SCREEN, sizeOf, TILE } from "~/app/services/game/floor";

import type { Brush, Scene } from "../scene";

import { drawEffectAt } from "../studio";

import type { BranchDrawing } from "./drawing";

import { burstAt, groundOf, signOf } from "./drawing";

/** The corner of the screen the clouds are over: the whole room, or the part of a hall around the character. */
function cloudsOver({ hero, room }: Scene["game"]): Vector {
	let { columns, rows } = sizeOf(room);
	let most = { x: columns * TILE - SCREEN.width, y: rows * TILE - SCREEN.height };
	return {
		x: Math.min(most.x, Math.max(0, hero.x - SCREEN.width / 2)),
		y: Math.min(most.y, Math.max(0, hero.y - SCREEN.height / 2)),
	};
}

/** Draws the clouds of a storm while there is one. */
function drawClouds(brush: Brush, { game, time }: Scene): void {
	if (game.magic.field.storms.length === 0) return;
	let over = cloudsOver(game);
	for (let cloud = 0; cloud < 3; cloud++) {
		let drift = Math.sin(time * 0.6 + cloud * 2) * 8;
		let at = {
			x: over.x + (SCREEN.width * (cloud + 0.5)) / 3 + drift,
			y: over.y + 26 + (cloud % 2) * 6,
		};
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
