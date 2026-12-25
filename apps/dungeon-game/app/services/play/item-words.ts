/**
 * What an item is like, in words: its rank, its weight, what it does and what changes with it next to
 * the one worn. The inventory, the chest and the shops say the same about the same piece.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Focus, StatId } from "~/app/services/game/items";
import type { Equipment, Gear, Hand, Item, Progress } from "~/app/services/game/types";
import type { Rarity } from "~/resources/art/loot-icons";

import { isHeavy, ruleOf, twoHanderOf } from "~/app/services/game/gear";
import {
	compareItems,
	isDurable,
	isEquipment,
	isStack,
	focusOf,
	isTwoHanded,
	needsHand,
	slotsOf,
} from "~/app/services/game/items";
import { isWanted, pricesOf } from "~/app/services/game/prices";

import { itemName } from "./items";

/** The hands as the screens show them, each on the side of its button. */
export const HAND_ORDER = ["left", "right"] as const satisfies ReadonlyArray<Hand>;

/** What changes with an item, each line empty when there is nothing to say. */
export interface Changes {
	better: string;
	worse: string;
}

/** What an item would change in one of the hands. */
export interface HandChanges extends Changes {
	hand: Hand;
	/** The name of what the hand holds now, or null for a free one. */
	holds: string | null;
	/** The changes that matter most, short enough for a list. */
	brief: string;
}

/** How many changes of each way fit in a list. The rest are in the window of the item. */
const BRIEF = 2;

/** An item told in lines, each empty when there is nothing to say. */
export interface ItemSheet extends Changes {
	name: string;
	/** How rare it is, and the word for it; null for what is only carried, which has no rank. */
	rarity: { id: Rarity; name: string } | null;
	/** Its weight, its hands and what only it does. */
	facts: string;
	/** The names of its properties. */
	properties: string;
	/** How much it still holds, from 0 to 1, for what wears down. */
	condition: number | null;
	/** What it changes in each hand, for what goes in either; empty for the rest, and for what is worn. */
	hands: ReadonlyArray<HandChanges>;
}

/** What a hand holds, which for a weapon for both hands is the same in the two. */
export function holdingOf(gear: Gear, hand: Hand): Equipment | null {
	return twoHanderOf(gear) ?? gear[hand];
}

/** What changes with an item in the place of another of its type, by whether it is for the better. */
export function changesOf(from: Item, to: Item): { better: StatId[]; worse: StatId[] } {
	let changes = compareItems(from, to);
	let of = (isBetter: boolean) =>
		changes.filter((change) => change.isBetter === isBetter).map(({ stat }) => stat);
	return { better: of(true), worse: of(false) };
}

/** Whether armor is light or heavy, whether a weapon takes both hands, what a unique piece does and if it was a gift. */
function factsOf(t: I18n["t"], item: Item): string {
	if (item.type === "part") return t("belongings.part");
	if (item.type === "gem") return t("gems.about");
	if (item.type === "grimoire") {
		return `${t(`magic.spells.${item.spell}.about`)} ${t("magic.toRead")}`;
	}
	let facts: string[] = [];
	if (item.type === "armor") {
		facts.push(t(isHeavy(item.material) ? "belongings.heavy" : "belongings.light"));
	}
	if (item.type === "focus") facts.push(t("belongings.beside"));
	if (isTwoHanded(item)) facts.push(t("belongings.twoHands"));
	let focus = focusOf(item);
	if (focus !== null) {
		facts.push(...focusFacts(t, focus));
	}
	if (item.unique !== null) facts.push(t(`belongings.uniques.${item.unique}`));
	if (!isWanted(item)) facts.push(t("belongings.gift"));
	return facts.join(" ");
}

/** What something made for spells gives, a line for each thing it does. */
function focusFacts(t: I18n["t"], { allies, darkness, mana, power, recovery }: Focus): string[] {
	let share = (part: number) => ({ share: `${Math.round(part * 100)}%` });
	let facts = [t("belongings.focus", share(power))];
	if (mana > 0) facts.push(t("belongings.focusMana"));
	if (recovery > 0) facts.push(t("belongings.focusRecovery", share(recovery)));
	if (darkness > 0) facts.push(t("belongings.focusDarkness", share(darkness)));
	if (allies > 0) facts.push(t("belongings.focusAllies", share(allies)));
	return facts;
}

/** The names of the effects of an item after what they go with, or nothing. */
function propertiesOf(t: I18n["t"], item: Item): string {
	if (!isEquipment(item) || item.properties.length === 0) return "";
	let effects = item.properties.map(({ effect }) => t(`items.effects.${effect}`)).join(", ");
	return t(`items.rules.${ruleOf(item)}`, { effects });
}

/** What the effects of an item go with and what each does, a sentence each. Empty for one without any. */
export function effectsText(t: I18n["t"], item: Item): string[] {
	if (!isEquipment(item) || item.properties.length === 0) return [];
	let rule = ruleOf(item);
	let isHalf = rule === "spells" && !isTwoHanded(item);
	return [
		t(`items.goes.${isHalf ? "half" : rule}`),
		...item.properties.map(
			({ effect }) => `${t(`items.effects.${effect}`)}: ${t(`items.about.${effect}`)}`,
		),
	];
}

/** What changes with an item in the place of another. Two of different types have nothing to compare. */
function changesText(t: I18n["t"], rival: Equipment, item: Equipment, most = Infinity): Changes {
	if (rival.type !== item.type) return { better: "", worse: "" };
	let { better, worse } = changesOf(rival, item);
	if (better.length + worse.length === 0) return { better: t("belongings.same"), worse: "" };
	let list = (stats: StatId[], way: "more" | "less") =>
		stats
			.slice(0, most)
			.map((stat) => t(`belongings.${way}.${stat}`))
			.join(" · ") + (stats.length > most ? "…" : "");
	return {
		better: better.length === 0 ? "" : t("belongings.better", { list: list(better, "more") }),
		worse: worse.length === 0 ? "" : t("belongings.worse", { list: list(worse, "less") }),
	};
}

/** What an item would change in each hand. */
function handChanges(t: I18n["t"], gear: Gear, item: Equipment): HandChanges[] {
	return HAND_ORDER.map((hand) => {
		let held = holdingOf(gear, hand);
		if (held === null) return { hand, holds: null, brief: "", better: "", worse: "" };
		let { better, worse } = changesText(t, held, item, BRIEF);
		let brief = [better, worse].filter((line) => line !== "").join(" ");
		return { hand, holds: itemName(t, held), brief, ...changesText(t, held, item) };
	});
}

/** What an item changes: in each hand, or where it goes. A piece worn says where it is instead. */
function comparison(
	t: I18n["t"],
	gear: Gear,
	item: Item,
): Pick<ItemSheet, "better" | "worse" | "hands"> {
	let none = { better: "", worse: "", hands: [] };
	if (!isEquipment(item)) return none;
	let hand = HAND_ORDER.find((one) => gear[one]?.id === item.id);
	if (hand !== undefined && !isTwoHanded(item)) {
		return { ...none, better: t(`belongings.hands.in.${hand}`) };
	}
	if (Object.values(gear).some((one) => one?.id === item.id)) {
		return { ...none, better: t("belongings.inUse") };
	}
	if (needsHand(item)) return { ...none, hands: handChanges(t, gear, item) };
	let slot = slotsOf(item)[0];
	let rival = slot === undefined ? null : gear[slot];
	if (rival === null) {
		return { ...none, better: isTwoHanded(item) ? "" : t("belongings.first") };
	}
	return { ...none, ...changesText(t, rival, item) };
}

/** What an item changes in a hand, in one line that starts with the name of the hand. */
export function handLine(t: I18n["t"], { brief, hand, holds }: HandChanges): string {
	let text = holds === null ? t("belongings.hands.free") : brief || `${holds}.`;
	return `${t(`belongings.slots.${hand}`)}: ${text}`;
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
export function noteOf(t: I18n["t"], sheet: ItemSheet): string {
	let { better, facts, hands, properties, rarity, worse } = sheet;
	let lines = hands.map((one) => handLine(t, one));
	return [rarity === null ? "" : `${rarity.name}.`, facts, properties, better, worse, ...lines]
		.filter((line) => line !== "")
		.join(" ");
}

/** Both prices of an item in words, and why they are low; the reason is empty for a piece as good as new. */
export interface PriceWords {
	both: string;
	wear: string;
}

/** Where an item changes hands: what the place charges for each coin of the town, and who pays for it there. */
export interface Dealer {
	rate?: number;
	pays: "sell" | "bank";
}

/** What an item costs and what is paid for it in a place, or null for a part or a gem, which have none. */
export function priceWords(
	t: I18n["t"],
	progress: Progress,
	item: Item,
	{ pays, rate }: Dealer,
): PriceWords | null {
	if (isStack(item)) return null;
	let prices = pricesOf(progress, item, { rate });
	return {
		both: t("belongings.prices.both", { buy: prices.buy, sell: prices[pays] }),
		wear: `${wearText(t, progress, item, pays)} ${gemText(t, progress, item, pays)}`.trim(),
	};
}

/** Why a piece improved with gems sells for what it did before, where that is less than its rarity says. */
function gemText(t: I18n["t"], progress: Progress, item: Item, pays: Dealer["pays"]): string {
	if (!isEquipment(item) || item.before === undefined) return "";
	let untouched = pricesOf(progress, { ...item, before: undefined })[pays];
	return untouched > pricesOf(progress, item)[pays] ? t("gems.price") : "";
}

/** Why an item sells for less than a new one: its wear now, or the one a mend still shows. */
function wearText(t: I18n["t"], progress: Progress, item: Item, pays: Dealer["pays"]): string {
	if (!isDurable(item)) return "";
	let { condition, mendedFrom = 1 } = item;
	let whole = pricesOf(progress, { ...item, condition: 1, mendedFrom: undefined })[pays];
	if (condition < 1 && condition <= mendedFrom) {
		return t("belongings.prices.worn", { sell: whole });
	}
	return mendedFrom < 1 ? t("belongings.prices.mended", { sell: whole }) : "";
}
