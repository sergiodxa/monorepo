/**
 * How a room draws the hawk of nature: it comes down from the air, and climbs back there little by little
 * after each dive.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { HAWK } from "~/app/services/game/allies/kinds/hawk";
import { HAWK_LOOK } from "~/resources/art/allies/hawk";

import type { AllyDrawing } from "./drawing";

import { asCreature } from "./creature";

/** How far under its height in the air it is right after a dive, in units. */
const LOW = 10;

/** The hawk in the air, as any creature. */
const FLYING = asCreature(HAWK_LOOK.creature);

/** How a room draws the hawk. */
export const HAWK_DRAWING: AllyDrawing = {
	tall: 37,
	shadow: FLYING.shadow,
	light: { glow: "nature", size: 0.34, high: 26 },
	comesFrom: "air",
	draw: (brush, scene, ally) => {
		let { action, y } = ally;
		let left = action.kind === "rest" ? 1 - Math.min(1, action.time / HAWK.rest) : 0;
		FLYING.draw(brush, scene, { ...ally, y: y + left ** 2 * LOW });
	},
};
