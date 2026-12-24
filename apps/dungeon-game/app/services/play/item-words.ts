/**
 * What an item is like, in words: its rank, its weight, what it does and what changes with it next to
 * the one worn. The inventory, the chest and the shops say the same about the same piece.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { StatId } from "~/app/services/game/items";
import type { Equipment, Gear, Item } from "~/app/services/game/types";
import type { Rarity } from "~/resources/art/loot-icons";

import { isHeavy } from "~/app/services/game/gear";
import { compareItems, isEquipment, isTwoHanded, slotsOf } from "~/app/services/game/items";

import { itemName } from "./items";

/** An item told in lines, each empty when there is nothing to say. */
export interface ItemSheet {
	name: string;
	/** How rare it is, and the word for it; null for what is only carried, which has no rank. */
	rarity: { id: Rarity; name: string } | null;
	/** Its weight, its hands and what only it does. */
	facts: string;
	/** The names of its properties. */
	properties: string;
	/** How much it still holds, from 0 to 1, for what wears down. */
	condition: number | null;
	/** What gets better and what gets worse with it. */
	better: string;
	worse: string;
}

/** The piece an item would take the place of, or null when there is none to compare it with. */
export function rivalOf(gear: Gear, item: Item): Equipment | null {
	let slot = slotsOf(item)[0];
	return slot === undefined ? null : gear[slot];
}

/** What changes with an item in the place of another of its type, by whether it is for the better. */
export function changesOf(from: Item, to: Item): { better: StatId[]; worse: StatId[] } {
	let changes = compareItems(from, to);
	let of = (isBetter: boolean) =>
		changes.filter((change) => change.isBetter === isBetter).map(({ stat }) => stat);
	return { better: of(true), worse: of(false) };
}

/** Whether armor is light or heavy, whether a weapon takes both hands, and what a unique piece does. */
function factsOf(t: I18n["t"], item: Item): string {
	if (item.type === "part") return t("belongings.part");
	if (item.type === "grimoire") {
		return `${t(`magic.spells.${item.spell}.about`)} ${t("magic.toRead")}`;
	}
	let facts: string[] = [];
	if (item.type === "armor") {
		facts.push(t(isHeavy(item.material) ? "belongings.heavy" : "belongings.light"));
	}
	if (isTwoHanded(item)) facts.push(t("belongings.twoHands"));
	if (item.unique !== null) facts.push(t(`belongings.uniques.${item.unique}`));
	return facts.join(" ");
}

/** The names of what an item adds to a hit, or nothing. */
function propertiesOf(t: I18n["t"], item: Item): string {
	if (!isEquipment(item) || item.properties.length === 0) return "";
	return `${item.properties.map(({ effect }) => t(`items.effects.${effect}`)).join(", ")}.`;
}

/** What changes with an item, in two lines. A piece worn, or one with nothing to replace, says that. */
function comparison(t: I18n["t"], gear: Gear, item: Item): Pick<ItemSheet, "better" | "worse"> {
	if (!isEquipment(item)) return { better: "", worse: "" };
	if (Object.values(gear).some((one) => one?.id === item.id)) {
		return { better: t("belongings.inUse"), worse: "" };
	}
	let rival = rivalOf(gear, item);
	if (rival === null) return { better: t("belongings.first"), worse: "" };
	if (rival.type !== item.type) return { better: "", worse: "" };
	let { better, worse } = changesOf(rival, item);
	if (better.length + worse.length === 0) return { better: t("belongings.same"), worse: "" };
	let list = (stats: StatId[], way: "more" | "less") =>
		stats.map((stat) => t(`belongings.${way}.${stat}`)).join(" · ");
	return {
		better: better.length === 0 ? "" : t("belongings.better", { list: list(better, "more") }),
		worse: worse.length === 0 ? "" : t("belongings.worse", { list: list(worse, "less") }),
	};
}

/** Everything a menu says about an item, for a character with some gear. */
export function sheetOf(t: I18n["t"], gear: Gear, item: Item): ItemSheet {
	return {
		name: itemName(t, item),
		rarity: !isEquipment(item)
			? null
			: { id: item.rarity, name: t(`items.rarities.${item.rarity}`) },
		facts: factsOf(t, item),
		properties: propertiesOf(t, item),
		condition: "condition" in item ? item.condition : null,
		...comparison(t, gear, item),
	};
}

/** The same in one text, for a list and for a screen reader. The name goes apart. */
export function noteOf({ better, facts, properties, rarity, worse }: ItemSheet): string {
	return [rarity === null ? "" : `${rarity.name}.`, facts, properties, better, worse]
		.filter((line) => line !== "")
		.join(" ");
}
