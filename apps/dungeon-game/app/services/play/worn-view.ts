/**
 * Which of the things the character wears are on the status, and where: what each hand holds, the armor,
 * and the headpiece and the boots of whoever has them, each with a bar of how whole it is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Durable, Gear, Slot } from "~/app/services/game/types";

import { isWorn, gripOf } from "~/app/services/game/gear";
import { isBroken, isDurable, wearsDown } from "~/app/services/game/items";

/** What the status shows, in its order: each hand on the side of its button, and the armor from head to feet. */
const PLACES = ["left", "right", "head", "body", "feet"] as const satisfies ReadonlyArray<Slot>;

/** Units of an icon with the space after it, of the upright bar beside it, and from one thing to the next. */
export const WORN = { icon: 8, bar: { width: 3, height: 8 }, step: 15.5 } as const;

/** One thing of the status. */
export interface WornView {
	slot: Slot;
	/** What is there, or null for a place left empty. */
	item: Durable | null;
	/** How far across it starts. */
	x: number;
	/** Whether its state shows, which a piece that never wears has no need of. */
	hasBar: boolean;
	/** Whether it is about to break. */
	isAtRisk: boolean;
	/** Whether it is broken, and of no use until it is mended. */
	isBroken: boolean;
}

/**
 * What the status shows of the gear. A hand busy with a weapon for both has no place of its own, and
 * neither has a headpiece or boots the character goes without.
 */
export function wornView(gear: Gear): WornView[] {
	let hasBoth = gripOf(gear) !== null;
	return PLACES.filter((slot) => {
		if (slot === "left") return !hasBoth;
		return (slot !== "head" && slot !== "feet") || gear[slot] !== null;
	}).map((slot, index): WornView => {
		let worn = gear[slot];
		let item = worn !== null && isDurable(worn) ? worn : null;
		let hasBar = item === null || wearsDown(item);
		let isOut = item !== null && isBroken(item);
		let isAtRisk = item !== null && hasBar && !isOut && isWorn(item.condition);
		return { slot, item, x: index * WORN.step, hasBar, isAtRisk, isBroken: isOut };
	});
}
