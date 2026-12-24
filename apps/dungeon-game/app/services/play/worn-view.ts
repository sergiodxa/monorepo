/**
 * Which of the things the character wears are on the status, and where: what each hand holds and the
 * armor always, and the rest only while it is about to break, in the room the others give up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Durable, Gear, Slot } from "~/app/services/game/types";

import { isWorn, twoHanderOf } from "~/app/services/game/gear";
import { isDurable } from "~/app/services/game/items";

/** What the status always shows, in its order, with each hand on the side of its button. */
const ALWAYS = ["left", "right", "body"] as const satisfies ReadonlyArray<Slot>;

/** What the status shows only while it is about to break. */
const AT_RISK = ["head", "feet"] as const satisfies ReadonlyArray<Slot>;

/** Units across of an icon with the space after it, and of the bar that follows it with nothing at risk. */
export const WORN = { icon: 9, bar: 15 } as const;

/** One thing of the status. */
export interface WornView {
	slot: Slot;
	/** What is there, or null for a place left empty. */
	item: Durable | null;
	/** How far across it starts. */
	x: number;
	/** How long its bar is, or 0 for a thing at risk, whose icon says enough. */
	bar: number;
	/** Whether it is about to break. */
	isAtRisk: boolean;
}

/** What the status shows of the gear. A hand busy with a weapon for both has no place of its own. */
export function wornView(gear: Gear): WornView[] {
	let risky = AT_RISK.flatMap((slot) => {
		let item = gear[slot];
		return item !== null && isWorn(item.condition) ? [{ slot, item }] : [];
	});
	let bar = WORN.bar - 3 * risky.length;
	let step = WORN.icon + bar + 2;
	let slots = ALWAYS.filter((slot) => slot !== "left" || twoHanderOf(gear) === null);
	let places = slots.map((slot, index): WornView => {
		let worn = gear[slot];
		let item = worn !== null && isDurable(worn) ? worn : null;
		let isAtRisk = item !== null && isWorn(item.condition);
		return { slot, item, x: index * step, bar, isAtRisk };
	});
	let after = slots.length * step;
	return [
		...places,
		...risky.map(({ item, slot }, index) => {
			return { slot, item, x: after + index * WORN.icon, bar: 0, isAtRisk: true };
		}),
	];
}
