/**
 * What an item is like, in words: its rank, its weight, what it does and what changes with it next to
 * the one worn. The inventory, the chest and the shops say the same about the same piece.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Focus, StatId } from "~/app/services/game/items";
import type {
	BranchObject,
	Equipment,
	Gear,
	Hand,
	Item,
	Progress,
	Property,
	Slot,
} from "~/app/services/game/types";
import type { Rarity } from "~/resources/art/loot-icons";

import { channelOf, isHeavy, ruleOf, gripOf } from "~/app/services/game/gear";
import { gearWith } from "~/app/services/game/inventory";
import {
	compareItems,
	wearsDown,
	isEquipment,
	isStack,
	focusOf,
	isTwoHanded,
	isBroken,
	needsHand,
	slotsOf,
	worthOfOwn,
} from "~/app/services/game/items";
import { isLone } from "~/app/services/game/named/powers";
import { isPriceless, isWanted, pricesOf } from "~/app/services/game/prices";
import { setOf } from "~/app/services/game/sets/kinds";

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
	return gripOf(gear) ?? gear[hand];
}

/** What is in a slot, with the weapon for both hands in either of them. */
function holdingIn(gear: Gear, slot: Slot): Equipment | null {
	return slot === "right" || slot === "left" ? holdingOf(gear, slot) : gear[slot];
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
	if (isBroken(item)) facts.push(t("belongings.broken"));
	if (item.type === "armor") {
		facts.push(t(isHeavy(item.material) ? "belongings.heavy" : "belongings.light"));
	}
	if (item.type === "focus") facts.push(t("belongings.beside"));
	if (isTwoHanded(item)) facts.push(t("belongings.twoHands"));
	let focus = focusOf(item);
	if (focus !== null) {
		facts.push(...focusFacts(t, focus));
	}
	facts.push(...deedsOf(t, item));
	if (isPriceless(item)) facts.push(t("belongings.priceless"));
	else if (!isWanted(item)) facts.push(t("belongings.gift"));
	return facts.join(" ");
}

/** What the set of a piece gives worn whole, and what the piece does by itself; empty for one without either. */
function deedsOf(t: I18n["t"], { unique }: Equipment): string[] {
	let set = setOf(unique);
	let deeds: string[] = [];
	if (set !== null) {
		deeds.push(t("sets.part", { set: t(`sets.names.${set}`) }));
		deeds.push(t("sets.whole", { gives: t(`sets.gives.${set}`) }));
	}
	if (isLone(unique)) deeds.push(t(`belongings.uniques.${unique}`));
	return deeds;
}

/**
 * What is told of an item where few lines fit. Luck is only named there. A unique piece leaves its properties for its own window, and
 * one of a set, which has the most to tell, also its weight and that it is never sold.
 */
export function briefSheetOf(t: I18n["t"], sheet: ItemSheet, item: Item): ItemSheet {
	if (!isEquipment(item)) return sheet;
	if (item.unique === null)
		return { ...sheet, properties: propertiesOf(t, item, { isBrief: true }) };
	let isPart = setOf(item.unique) !== null;
	let facts = isPart ? deedsOf(t, item).join(" ") : sheet.facts;
	return { ...sheet, facts, properties: "" };
}

/** What something made for spells gives, a line for each thing it does. */
function focusFacts(
	t: I18n["t"],
	{ allies, darkness, mana, own, power, recovery }: Focus,
): string[] {
	let share = (part: number) => ({ share: `${Math.round(part * 100)}%` });
	let facts = [t("belongings.focus", share(power))];
	if (mana > 0) facts.push(t("belongings.focusMana"));
	if (recovery > 0) facts.push(t("belongings.focusRecovery", share(recovery)));
	if (darkness > 0) facts.push(t("belongings.focusDarkness", share(darkness)));
	if (allies > 0) facts.push(t("belongings.focusAllies", share(allies)));
	if (own !== null) facts.push(t(`belongings.focusOwn.${own.object}`, share(worthOfOwn(own))));
	return facts;
}

/**
 * The effects of an item after what they go with, or nothing. Each is told by its name, unless `say` tells
 * more of it. Luck goes with no attack, so it has a sentence of its own.
 */
export function propertiesOf(
	t: I18n["t"],
	item: Item,
	{
		isBrief = false,
		say = ({ effect }) => t(`items.effects.${effect}`),
	}: { isBrief?: boolean; say?: (property: Property) => string } = {},
): string {
	if (!isEquipment(item) || item.properties.length === 0) return "";
	let luck = item.properties.find(({ effect }) => effect === "luck");
	let effects = item.properties.filter((one) => one !== luck).map(say);
	let rule = ruleOf(item);
	let isHalf = rule === "spells" && !isTwoHanded(item);
	let lines: string[] = [];
	if (effects.length > 0) {
		lines.push(t(`items.rules.${isHalf ? "half" : rule}`, { effects: effects.join(", ") }));
	}
	if (luck !== undefined) {
		lines.push(isBrief ? `${say(luck)}.` : t("items.rules.luck", { luck: say(luck) }));
	}
	return lines.join(" ");
}

/** What the hands do for spells together, by the stat that tells each part. */
const SPELL_STATS = {
	spells: ({ power }) => power,
	recovery: ({ recovery }) => recovery,
	darkness: ({ darkness }) => darkness,
	allies: ({ allies }) => allies,
	horn: ownShareOf("horn"),
	runestone: ownShareOf("runestone"),
	mask: ownShareOf("mask"),
} as const satisfies Partial<Record<StatId, (focus: Focus) => number>>;

/** Reads what the hands do for the branch of one object, which is nothing while they hold another. */
function ownShareOf(object: BranchObject): (focus: Focus) => number {
	return ({ own }) => (own?.object === object ? worthOfOwn(own) : 0);
}

/**
 * What changes with an item in a slot. Spells count for both hands together, so putting away what is made
 * for them is told whatever takes its place; the rest compares only two pieces of the same type.
 */
function changesIn(gear: Gear, item: Equipment, slot: Slot): { better: StatId[]; worse: StatId[] } {
	let held = holdingIn(gear, slot);
	if (held !== null && isBroken(held)) held = null;
	let { better, worse } =
		held !== null && held.type === item.type ? changesOf(held, item) : { better: [], worse: [] };
	let [before, after] = [channelOf(gear), channelOf(gearWith(gear, item, slot))];
	let ids = Object.keys(SPELL_STATS) as (keyof typeof SPELL_STATS)[];
	let isOwn = (stat: StatId) => !Object.hasOwn(SPELL_STATS, stat);
	let gains = ids.filter((id) => SPELL_STATS[id](after) > SPELL_STATS[id](before));
	let losses = ids.filter((id) => SPELL_STATS[id](after) < SPELL_STATS[id](before));
	return {
		better: [...gains, ...better.filter(isOwn)],
		worse: [...losses, ...worse.filter(isOwn)],
	};
}

/** The same in words, with the most that fit of each way. Two equal pieces say that nothing changes. */
function changesText(
	t: I18n["t"],
	{ gear, item, slot }: { gear: Gear; item: Equipment; slot: Slot },
	most = Infinity,
): Changes {
	let { better, worse } = changesIn(gear, item, slot);
	if (better.length + worse.length === 0) {
		let held = holdingIn(gear, slot);
		if (held !== null && isBroken(held)) return { better: t("belongings.overBroken"), worse: "" };
		return { better: held?.type === item.type ? t("belongings.same") : "", worse: "" };
	}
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
		let change = { gear, item, slot: hand };
		let { better, worse } = changesText(t, change, BRIEF);
		let brief = [better, worse].filter((line) => line !== "").join(" ");
		return {
			hand,
			holds: held === null ? null : itemName(t, held),
			brief,
			...changesText(t, change),
		};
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
	if (slot === undefined) return none;
	if (gear[slot] === null && !isTwoHanded(item)) {
		return { ...none, better: t("belongings.first") };
	}
	return { ...none, ...changesText(t, { gear, item, slot }) };
}

/** What an item changes in a hand, in one line that starts with the name of the hand. */
export function handLine(t: I18n["t"], { brief, hand, holds }: HandChanges): string {
	let free = `${t("belongings.hands.free")} ${brief}`.trim();
	let text = holds === null ? free : brief || `${holds}.`;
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
		condition: wearsDown(item) ? item.condition : null,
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
	if (isStack(item) || isPriceless(item)) return null;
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
	if (!wearsDown(item)) return "";
	let { condition, mendedFrom = 1 } = item;
	let whole = pricesOf(progress, { ...item, condition: 1, mendedFrom: undefined })[pays];
	if (condition < 1 && condition <= mendedFrom) {
		return t("belongings.prices.worn", { sell: whole });
	}
	return mendedFrom < 1 ? t("belongings.prices.mended", { sell: whole }) : "";
}
