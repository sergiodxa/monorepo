/**
 * The cold around a king that chills and around an elemental of ice: the frost on the floor as far as it reaches, with
 * flakes that turn around its owner, so whoever walks in has seen where it begins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FoeSpecies } from "~/app/services/game/types";

import { CHILL } from "~/app/services/game/kings/balance";
import { kingOf } from "~/app/services/game/kings/kings";
import { COLD } from "~/app/services/game/styles/elementals/wild-ice";
import { snap } from "~/resources/art/sprite";

import type { Brush, Scene } from "./scene";

import { drawRim, fillCircle } from "./marks";

/** The color of the frost, how solid it is, and its flakes. */
const FROST = { paint: "#a8e4ff", floor: 0.1, rim: 0.55, flakes: 14 } as const;

/** How far the cold of a foe reaches, in pixels, or null for one without any. */
function coldOf(species: FoeSpecies): number | null {
	if (species === "wild-ice") return COLD.reach;
	return kingOf(species)?.chills === true ? CHILL.reach : null;
}

/** Draws the cold of every foe of the room that has one. */
export function drawChills({ context }: Brush, { game, time }: Scene): void {
	for (let { mind, species, x, y } of game.room.foes) {
		let reach = coldOf(species);
		if (reach === null || mind?.hidden === true) continue;
		context.save();
		context.fillStyle = FROST.paint;
		context.globalAlpha = FROST.floor;
		fillCircle(context, { x, y }, reach);
		context.globalAlpha = FROST.rim;
		drawRim(context, { x, y }, reach, time * 0.25);
		for (let flake = 0; flake < FROST.flakes; flake++) {
			let angle = flake * 2.4 + time * (0.3 + (flake % 3) * 0.12);
			let far = reach * (0.35 + ((flake * 37) % 60) / 100);
			let size = 1 + (flake % 2);
			context.fillRect(
				snap(x + Math.cos(angle) * far),
				snap(y + Math.sin(angle) * far),
				size,
				size,
			);
		}
		context.restore();
	}
}
