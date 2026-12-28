/**
 * How a room draws the valkyrie, who comes down from the air, goes through it in each leap and opens her wings
 * over whoever she looks after.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Ally } from "~/app/services/game/allies/state";

import { VALKYRIE_LOOK } from "~/resources/art/allies/valkyrie";
import { LEAPS, TENDS } from "~/resources/art/creatures/valkyrie";
import { snap } from "~/resources/art/sprite";

import type { AllyDrawing } from "./drawing";

import { asCreature } from "./creature";

/** How high the middle of a leap is, in units. */
const HIGH = 15;

/** Which of her looks she has now. */
function phaseOf({ action, form }: Ally): number {
	if (action.kind === "tend") return TENDS;
	return action.kind === "rise" || form.pounce !== undefined ? LEAPS : 0;
}

/** How high over the floor she is as she glides to a foe, in units. */
function heightOf({ action, form }: Ally): number {
	if (action.kind !== "strike" || form.pounce === undefined) return 0;
	return Math.sin(Math.min(1, action.time / form.strike) * Math.PI) * HIGH;
}

/** The valkyrie with her feet on the floor, as any creature. */
const STANDING = asCreature(VALKYRIE_LOOK.creature, (ally) => ({ phase: phaseOf(ally) }));

/** How a room draws the valkyrie. */
export const VALKYRIE_DRAWING: AllyDrawing = {
	tall: 46,
	shadow: STANDING.shadow,
	light: { glow: "runes", size: 0.42, high: 22 },
	comesFrom: "air",
	draw: (brush, scene, ally) => {
		brush.context.save();
		brush.context.translate(0, -snap(heightOf(ally)));
		STANDING.draw(brush, scene, ally);
		brush.context.restore();
	},
};
