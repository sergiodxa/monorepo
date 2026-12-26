/**
 * How a room draws the white stag, and the light it puts around every animal it strengthens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { auraOn } from "~/app/services/game/allies/state";
import { STAG_LOOK } from "~/resources/art/allies/stag";

import { drawEffectAt } from "../studio";

import type { AllyDrawing } from "./drawing";

import { asCreature } from "./creature";

/** The stag alone, as any creature. */
const STANDING = asCreature(STAG_LOOK.creature);

/** How a room draws the white stag. */
export const STAG_DRAWING: AllyDrawing = {
	tall: 50,
	shadow: STANDING.shadow,
	light: { glow: "nature", size: 0.6, high: 24 },
	draw: (brush, scene, ally) => {
		for (let other of scene.game.allies) {
			if (!auraOn(scene.game, other).includes(ally)) continue;
			drawEffectAt(brush, "white-stag/gift", other, { time: scene.time });
		}
		STANDING.draw(brush, scene, ally);
	},
};
