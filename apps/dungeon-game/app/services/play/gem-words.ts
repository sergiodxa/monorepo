/**
 * What the menus say about improving a piece with gems: whether it can be done now, what it would become
 * and what it costs, so the player knows all of it before spending anything.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Game } from "~/app/services/game/engine";
import type { Improvement } from "~/app/services/game/gems";
import type { Equipment, Item, Property } from "~/app/services/game/types";

import { gemsIn, improvementOf } from "~/app/services/game/gems";
import { isEquipment } from "~/app/services/game/items";

import type { ItemOptions } from "./belongings";

import { itemName } from "./items";

/**
 * The way to improve an item, or a note with what stands in the way. Gems come up only for equipment, and
 * only once there is one in the bag.
 */
export function improveOption(
	t: I18n["t"],
	{ isCalm, progress, seed }: Pick<Game, "isCalm" | "progress" | "seed">,
	item: Item,
): Pick<ItemOptions, "actions" | "notes"> {
	let has = gemsIn(progress);
	if (has === 0 || !isEquipment(item)) return { actions: [], notes: [] };
	let step = improvementOf(seed, progress, item);
	if (step === null) return { actions: [], notes: [t("gems.current")] };
	let { cost } = step;
	if (has < cost) return { actions: [], notes: [t("gems.short", { cost, has })] };
	if (!isCalm) return { actions: [], notes: [t("gems.danger")] };
	return { actions: [{ intent: "improve", text: t("gems.improve", { count: cost }) }], notes: [] };
}

/** What a step up does, in lines: the change of rarity, the change of floor, and what comes for sure. */
export function improvementLines(t: I18n["t"], item: Equipment, step: Improvement): string[] {
	let from = Math.max(1, item.level);
	return [
		t("gems.rarity", {
			from: t(`items.rarities.${item.rarity}`),
			to: t(`items.rarities.${step.rarity}`),
		}),
		...(step.level > from ? [t("gems.floor", { from, to: step.level })] : []),
		...step.sure.map(({ effect }) =>
			t("gems.sure", { effect: t(`items.effects.${effect}`), about: t(`items.about.${effect}`) }),
		),
	];
}

/** What is asked before spending the gems, with all that the piece gains. */
export function improvementNote(
	t: I18n["t"],
	item: Equipment,
	{ step, pick, has }: { step: Improvement; pick: Property | null; has: number },
): string {
	let name = itemName(t, item);
	let gains = [...(pick === null ? [] : [pick]), ...step.sure];
	let change =
		step.rarity === item.rarity
			? t("gems.ask.floor", { item: name, to: step.level })
			: t("gems.ask.picked", {
					item: name,
					from: t(`items.rarities.${item.rarity}`),
					to: t(`items.rarities.${step.rarity}`),
					effects: gains.map(({ effect }) => t(`items.effects.${effect}`)).join(", "),
				});
	return `${change} ${t("gems.ask.has", { has })}`;
}
