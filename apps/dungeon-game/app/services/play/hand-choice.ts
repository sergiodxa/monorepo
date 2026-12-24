/**
 * The choice of a hand for a weapon or a shield: what each hand holds now, what changes with the new
 * piece there, and what else has to come off for it. The player knows all of it before choosing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Store } from "~/app/services/game/inventory";
import type { Hand, Item, Progress } from "~/app/services/game/types";

import { twoHanderOf } from "~/app/services/game/gear";
import { canEquip, displacedBy } from "~/app/services/game/inventory";
import { isEquipment, needsHand } from "~/app/services/game/items";

import type { HandChanges } from "./item-words";

import { HAND_ORDER, sheetOf } from "./item-words";
import { itemName } from "./items";

/** One of the two hands an item can go in, or be moved to. */
export interface HandChoice extends HandChanges {
	/** What pressing it does: the name of the hand, or the change of hand. */
	text: string;
	/** Whether what it holds is a weapon for both hands. */
	isBoth: boolean;
	/** What happens to the other hand, or an empty text. */
	also: string;
	/** Why it cannot go there, or null when it can. */
	reason: string | null;
}

/** What comes off the other hand, in the place the new piece comes from. A weapon for both is told as held. */
function alsoOff(t: I18n["t"], { gear }: Progress, item: Item, hand: Hand, from: Store): string {
	if (!isEquipment(item)) return "";
	if (twoHanderOf(gear) !== null) return "";
	let names = displacedBy(gear, item, hand)
		.filter((slot) => slot !== hand)
		.map((slot) => itemName(t, gear[slot]!));
	return names.length === 0 ? "" : t(`belongings.hands.also.${from}`, { item: names.join(", ") });
}

/** The two hands for an item of the bag or the chest; none for what goes in a place of its own. */
export function handChoices(
	t: I18n["t"],
	progress: Progress,
	item: Item,
	from: Store = "bag",
): HandChoice[] {
	if (!needsHand(item)) return [];
	return sheetOf(t, progress.gear, item).hands.map((changes) => {
		let { hand } = changes;
		let reason = canEquip(progress, item.id, { hand });
		return {
			...changes,
			text: t(`belongings.slots.${hand}`),
			isBoth: twoHanderOf(progress.gear) !== null,
			also: alsoOff(t, progress, item, hand, from),
			reason: reason === null ? null : t(`belongings.reasons.${reason}`),
		};
	});
}

/** The hand an item is in, or null when it is in none or fills both. */
export function handOf({ gear }: Progress, item: Item): Hand | null {
	if (!needsHand(item)) return null;
	return HAND_ORDER.find((hand) => gear[hand]?.id === item.id) ?? null;
}
