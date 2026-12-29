/**
 * What the ghosts do besides their attacks: when each walks instead of going into a wall, and what it leaves where it comes
 * out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCraft } from "../craft";

import { hasSurfaced, haunt } from "../../foes/haunting";
import { markPath } from "../../foes/marks";
import { mindOf } from "../../foes/mind";
import { leave } from "../../world/leavings";

import { DRIPS } from "./castaway";
import { ASHES } from "./cinder-ghost";

/** What each one does. */
export const GHOSTS_CRAFT: StyleCraft = {
	monsters: {
		castaway: {
			/** Leaves a puddle where it comes out. */
			step(game, foe) {
				haunt(game, foe, "tide-in");
				if (hasSurfaced(foe)) leave(game.room, { ...DRIPS, kind: "puddle", x: foe.x, y: foe.y });
				return false;
			},
		},
		"cinder-ghost": {
			/** Leaves a fire where it comes out. */
			step(_game, foe) {
				if (hasSurfaced(foe)) markPath(foe, { ...ASHES.flame, kind: "fire" });
				return false;
			},
			/** Loses its flame for some seconds when water reaches it. */
			take(_game, foe, hit) {
				if (hit.damage !== "water") return hit;
				let { action } = foe;
				mindOf(foe).cooldowns.set("last-flame", ASHES.out);
				if (action.kind === "windup" && action.move === "last-flame")
					foe.action = { kind: "rest", time: 0, length: 0.6 };
				return hit;
			},
		},
		"ghost-knight": {
			/** Walks to somebody far from the walls, and keeps guard on the way. */
			step(game, foe) {
				haunt(game, foe, "post-in");
				return false;
			},
		},
	},
};
