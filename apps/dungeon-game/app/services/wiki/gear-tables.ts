/**
 * The tables of equipment, trade and home that the texts of the wiki ask for: each has a row for every entry
 * of a catalog of the engine, so what is added to the game appears in them with its numbers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { markdownTable } from "@sdxc/wiki";

import type { LoneId } from "~/app/services/game/named/powers";
import type { SetId } from "~/app/services/game/sets/kinds";
import type { EffectId, PartKind, Rarity, UniqueId } from "~/app/services/game/types";

import {
	ARMOR,
	BAGS,
	BLADE,
	CRYSTAL_PRICE,
	DROPS,
	CRYSTAL_VALUES,
	EFFECT_AMOUNTS,
	FOCUS,
	GEAR_PRICES,
	GRIMOIRES,
	LOOT,
	PART_PRICES,
	RARITY,
	SHIELD,
	SHOP_PAYS,
	STANDINGS,
	STOCK,
	SURCHARGE,
	WEAPONS,
} from "~/app/services/game/balance";
import { EFFECT_PARTS, HOMES } from "~/app/services/game/economy/balance";
import { expeditions, tripEarnings } from "~/app/services/game/economy/expedition";
import { HOME_STAGES } from "~/app/services/game/economy/state";
import { rescueFee, transportPrice, tripHomePrice } from "~/app/services/game/economy/travel";
import { createFoe } from "~/app/services/game/foes/create";
import {
	ARMOR_MATERIALS,
	FOCUS_MATERIALS,
	isBranchObject,
	isTrophy,
	SHIELD_MATERIALS,
	UNIQUE_PIECES,
} from "~/app/services/game/items";
import { KINGS } from "~/app/services/game/kings/kinds";
import {
	effectsFor,
	kindOf,
	materialWeights,
	rarityWeights,
	spoilsOf,
} from "~/app/services/game/loot";
import { namesInUse, objectsInUse } from "~/app/services/game/magic/objects";
import { SPELL_RANKS } from "~/app/services/game/magic/spells";
import { isLone } from "~/app/services/game/named/powers";
import { STANDING_ORDER } from "~/app/services/game/reputation";
import { DRAGON_SETS, GOD_SETS, piecesOf, QUEEN_SET } from "~/app/services/game/sets/kinds";
import { newProgress } from "~/app/services/game/start";
import { itemPrice } from "~/app/services/game/trade";
import {
	FOCUS_KINDS,
	BAG_SIZES,
	EFFECTS,
	PARTS,
	RARITIES,
	SPECIES,
	WEAPON_KINDS,
} from "~/app/services/game/types";
import { effectsOfHit } from "~/app/services/game/weapons/effects";
import { OFFERING } from "~/app/services/game/world/balance";
import { isCity } from "~/app/services/game/world/strata";

import type { Writing } from "./words";

import { stratumOf } from "./enemies";
import { capitalized, linkTo, written } from "./words";

/** The floors the prices that follow the depth are told for: the first one, and each city. */
const PRICED_FLOORS = [1, 5, ...Array.from({ length: 75 }, (_, index) => index + 1).filter(isCity)];

/** The kinds of piece whose effects a table tells apart. */
const WEARERS = {
	weapon: { type: "weapon", weapon: "dagger" },
	bow: { type: "weapon", weapon: "bow" },
	armor: { type: "armor", slot: "body" },
} as const;

/** Every weapon beside the others: what tells them apart before reading their pages. */
export function weaponsTable({ language, words }: Writing): string {
	let { columns } = words.wiki;
	return markdownTable(
		[columns.weapon, columns.hands, columns.hits, columns.power, columns.reach, columns.stamina],
		WEAPON_KINDS.map((kind) => {
			let { chain, hands, stamina } = WEAPONS[kind];
			let power = chain.reduce((sum, hit) => sum + hit.power, 0);
			let reach = Math.max(...chain.map((hit) => hit.reach));
			let numbers = [hands, chain.length, power, reach, stamina];
			return [
				`[[${capitalized(words.game.items.kinds[kind])}]]`,
				...numbers.map((number) => written(number, language)),
			];
		}),
	);
}

/**
 * What each thing made for spells does for them, the first of its floor in every material: its shares go
 * from the material that gives the least to the one that gives the most.
 */
export function focusesTable({ language, words }: Writing): string {
	let { columns, focuses } = words.wiki;
	let { kinds } = words.game.items;
	let shares = (part: number | undefined) =>
		part === undefined
			? "—"
			: FOCUS_MATERIALS.map(
					(material) => `${written(FOCUS.power[material] * part * 100, language)}%`,
				).join(" · ");
	return markdownTable(
		[columns.piece, columns.power, columns.manaBack, columns.also],
		(["staff", "scepter", ...objectsInUse()] as const).map((kind) => {
			let { allies, darkness, mana, own, power, recovery } = FOCUS.kinds[kind];
			let extra = Object.entries({ allies, darkness, recovery })
				.filter(([, part]) => part !== undefined)
				.map(([name, part]) => `${focuses[name as keyof typeof focuses]}: ${shares(part)}`);
			if (own !== undefined && isBranchObject(kind)) {
				extra.push(`${focuses[kind]}: ${shares(Math.max(own.power ?? 0, own.allies ?? 0))}`);
			}
			return [
				capitalized(kinds[kind]),
				shares(power),
				mana === 0 ? "—" : written(mana, language),
				extra.join("; ") || "—",
			];
		}),
	);
}

/** What each object made for a branch is for, a point for each that some branch uses; empty with none. */
export function branchObjectsList({ words }: Writing): string {
	return objectsInUse()
		.filter(isBranchObject)
		.map((object) => `- ${words.wiki.branchObjects[object]}`)
		.join("\n");
}

/** Every material, by what it makes of a weapon, an armor and a shield. */
export function materialsTable({ language, words }: Writing): string {
	let { columns, yes } = words.wiki;
	let number = (value: number | undefined) =>
		value === undefined ? "—" : written(value, language);
	return markdownTable(
		[
			columns.material,
			columns.sinceFound,
			columns.weaponPower,
			columns.bodyArmor,
			columns.shieldCost,
			columns.heavy,
		],
		[...new Set([...SHIELD_MATERIALS, ...ARMOR_MATERIALS])].map((material) => {
			let isMetal = material !== "wood" && material !== "leather";
			let armor = material === "wood" ? undefined : ARMOR[material];
			let shield = material === "leather" ? undefined : SHIELD[material];
			return [
				words.game.items.stuffs[material],
				number(LOOT.materials[material].from),
				number(isMetal ? BLADE[material].power : undefined),
				number(armor?.protection),
				shield === undefined ? "—" : `${written(shield.cost * 100, language)}%`,
				armor?.heavy === true ? yes : "—",
			];
		}),
	);
}

/** What each material costs new, and to mend from broken to whole. */
export function repairsTable({ language, words }: Writing): string {
	let { columns } = words.wiki;
	let pieces = [
		["long-sword", GEAR_PRICES.sword],
		["body", GEAR_PRICES.armor],
		["shield", GEAR_PRICES.shield],
	] as const;
	return markdownTable(
		[columns.piece, columns.material, columns.newPrice, columns.mend],
		pieces.flatMap(([kind, prices]) =>
			Object.entries(prices).map(([material, { buy, mend }]) => [
				capitalized(words.game.items.kinds[kind]),
				words.game.items.stuffs[material as keyof typeof words.game.items.stuffs],
				written(buy, language),
				written(mend, language),
			]),
		),
	);
}

/** Whether any piece of a rarity can be in the game: one that luck finds, or one with a name. */
function isInUse(rarity: Rarity): boolean {
	return (
		RARITY[rarity].weight > 0 || namesInUse().some((id) => UNIQUE_PIECES[id].rarity === rarity)
	);
}

/** The ranks of equipment, with how often each is found on the first floor. */
export function raritiesTable({ language, words }: Writing): string {
	let { columns } = words.wiki;
	let all = RARITIES.reduce((sum, rarity) => sum + RARITY[rarity].weight, 0);
	return markdownTable(
		[columns.rarity, columns.properties, columns.price, columns.chance],
		RARITIES.filter(isInUse).map((rarity) => {
			let { price, properties, weight } = RARITY[rarity];
			let { from, to } = properties;
			return [
				words.game.items.rarities[rarity],
				from === to ? `${from}` : `${from}–${to}`,
				`× ${written(price, language)}`,
				weight === 0 ? "—" : `${written((weight / all) * 100, language)}%`,
			];
		}),
	);
}

/** The floors the tables of what is found show, from the first one to well below the last boss. */
const SAMPLED = [1, 15, 30, 45, 60, 80, 100] as const;

/** A share in whole parts of a hundred, with a dash for none and a mark for one that would round to none. */
function shareOf(weight: number, all: number): string {
	if (weight === 0) return "—";
	let share = Math.round((100 * weight) / all);
	return share === 0 ? "< 1%" : `${share}%`;
}

/** How often each option is found on some floors, a row for each floor. */
function sharesByFloor(
	{ language, words }: Writing,
	heads: string[],
	weightsOn: (floor: number) => ReadonlyArray<readonly [string, number]>,
): string {
	return markdownTable(
		[words.wiki.columns.floor, ...heads],
		SAMPLED.map((floor) => {
			let weights = weightsOn(floor);
			let all = weights.reduce((sum, [, weight]) => sum + weight, 0);
			return [written(floor, language), ...weights.map(([, weight]) => shareOf(weight, all))];
		}),
	);
}

/** How often armor of each material is found on some floors; a shield of wood is as common as armor of leather. */
export function materialsByFloorTable(writing: Writing): string {
	let { stuffs } = writing.words.game.items;
	let heads = ARMOR_MATERIALS.map((material) =>
		material === "leather" ? `${stuffs.leather} / ${stuffs.wood}` : stuffs[material],
	);
	return sharesByFloor(writing, heads, (floor) => materialWeights(ARMOR_MATERIALS, floor));
}

/** How often a champion leaves a piece of each rarity on some floors, to a character with no luck of their own. */
export function raritiesByFloorTable(writing: Writing): string {
	let { rarities } = writing.words.game.items;
	let found = RARITIES.filter((rarity) => RARITY[rarity].weight > 0);
	let heads = found.map((rarity) => rarities[rarity]);
	return sharesByFloor(writing, heads, (level) => {
		let weights = new Map(rarityWeights({ level, luck: DROPS.luck.champion }));
		return found.map((rarity) => [rarity, weights.get(rarity) ?? 0]);
	});
}

/** How much of an effect a property has on the first floor, in the unit a player reads. */
function amountOf(effect: EffectId, { language, words }: Writing): string {
	let { units } = words.wiki;
	let amount = EFFECT_AMOUNTS[effect];
	switch (effect) {
		case "slow": {
			let { slow = 0 } = effectsOfHit({}, [{ effect, amount }]);
			return `${written(slow, language)} ${units.seconds}`;
		}
		case "burn":
		case "poison":
		case "stun":
		case "area":
			return `${written(amount, language)} ${units.seconds}`;
		case "explode":
		case "push":
		case "pierce":
		case "luck":
			return `${written(amount * 100, language)}%`;
		case "stamina":
		case "mana":
			return `${written(amount, language)} ${units.points}`;
		default:
			return "—";
	}
}

/** Which pieces can have an effect, in words. */
function wearersOf(effect: EffectId, { words }: Writing): string {
	let { wearers } = words.wiki;
	if (effectsFor(WEARERS.armor).includes(effect)) return wearers.all;
	return effectsFor(WEARERS.weapon).includes(effect) ? wearers.weapons : wearers.bows;
}

/** The properties a piece can have, and the part an artisan gives each with. */
export function propertiesTable(writing: Writing): string {
	let { columns } = writing.words.wiki;
	let { about, effects, parts } = writing.words.game.items;
	let partFor = (effect: EffectId): string => {
		let part = EFFECT_PARTS[effect];
		return part === null ? "—" : parts[part];
	};
	return markdownTable(
		[columns.property, columns.does, columns.amount, columns.found, columns.part],
		EFFECTS.map((effect) => [
			effects[effect],
			about[effect],
			amountOf(effect, writing),
			wearersOf(effect, writing),
			partFor(effect),
		]),
	);
}

/** The kinds of equipment in the order of the tables: weapons first, then what goes beside them and what is worn. */
const KIND_ORDER = [
	...WEAPON_KINDS,
	"shield",
	...FOCUS_KINDS,
	"head",
	"body",
	"feet",
	"ring",
	"amulet",
] as const;

/** The pieces that have a power by themselves, which are all but the ones of a set. */
function loneNames(): LoneId[] {
	return namesInUse().filter(isLone);
}

/** Puts the pieces with a name in the order of their kinds. */
function byKind(one: UniqueId, other: UniqueId): number {
	let placeOf = (id: UniqueId) => KIND_ORDER.indexOf(kindOf(UNIQUE_PIECES[id]));
	return placeOf(one) - placeOf(other);
}

/** The pieces with a name. The mythic ones and the trophies have tables of their own, which a text can hide. */
function namedTable(belongs: (id: LoneId) => boolean, { words }: Writing): string {
	let { columns } = words.wiki;
	let { kinds, uniques } = words.game.items;
	return markdownTable(
		[columns.name, columns.piece, columns.does],
		loneNames()
			.filter(belongs)
			.sort(byKind)
			.map((id) => {
				let kind = kindOf(UNIQUE_PIECES[id]);
				return [uniques[id], capitalized(kinds[kind]), words.game.belongings.uniques[id]];
			}),
	);
}

/** The legendary pieces. */
export function legendaryTable(writing: Writing): string {
	return namedTable((unique) => UNIQUE_PIECES[unique].rarity === "legendary", writing);
}

/** The mythic pieces. */
export function mythicTable(writing: Writing): string {
	return namedTable((unique) => UNIQUE_PIECES[unique].rarity === "mythic", writing);
}

/** The trophies of the bosses. */
export function trophiesTable(writing: Writing): string {
	return namedTable((unique) => isTrophy({ unique }), writing);
}

/** Some sets: whose each one is, as a page names them, its pieces and what it does complete. */
function setsTable<Id extends SetId>(
	all: ReadonlyArray<Id>,
	{ words }: Writing,
	nameOf: (set: Id) => string,
): string {
	let { columns } = words.wiki;
	let { items, sets } = words.game;
	return markdownTable(
		[columns.owner, columns.pieces, columns.complete],
		all.map((set) => [
			nameOf(set),
			piecesOf(set)
				.map((piece) => items.uniques[piece])
				.join(", "),
			sets.gives[set],
		]),
	);
}

/** The sets of the kings and queens. */
export function kingSetsTable(writing: Writing): string {
	return setsTable(KINGS, writing, (king) => linkTo(writing.words, king));
}

/** The sets of the dragons that guard the stairs of the Abyss. */
export function dragonSetsTable(writing: Writing): string {
	return setsTable(DRAGON_SETS, writing, (dragon) => linkTo(writing.words, dragon));
}

/** The set of Tiamat. */
export function queenSetTable(writing: Writing): string {
	return setsTable([QUEEN_SET], writing, () => `[[${writing.words.game.economy.queen.name}]]`);
}

/** The sets of the gods, by the name of each, which begins with whose it is. */
export function godSetsTable(writing: Writing): string {
	let { sets } = writing.words.game;
	return setsTable(GOD_SETS, writing, (god) => `[[gods/${god}|${sets.names[god]}]]`);
}

/** The bags the Guild sells. */
export function bagsTable({ language, words }: Writing): string {
	let { columns } = words.wiki;
	return markdownTable(
		[columns.bag, columns.items, columns.crystals, columns.coins],
		BAG_SIZES.map((size) => {
			let { crystals, price, slots } = BAGS[size];
			return [
				words.game.trade.bags[size],
				...[slots, crystals, price].map((number) => written(number, language)),
			];
		}),
	);
}

/** The sizes of crystal and what the Guild pays for each. */
export function crystalsTable({ language, words }: Writing): string {
	let { columns, crystals } = words.wiki;
	return markdownTable(
		[columns.crystal, columns.coins],
		CRYSTAL_VALUES.map((value, size) => [
			crystals[size]!,
			written(value * CRYSTAL_PRICE, language),
		]),
	);
}

/** Every enemy that leaves a part, without the one whose name is a spoiler. */
function leftBy(part: PartKind, { words }: Writing): string {
	return SPECIES.filter((species) => {
		if (stratumOf(species) === null) return false;
		let rare = createFoe(1, species, { x: 0, y: 0 }, { rare: true });
		let items = spoilsOf(1, newProgress(), rare, { level: 1 });
		return items.some((item) => item.type === "part" && item.part === part);
	})
		.map((species) => linkTo(words, species))
		.join(", ");
}

/** The parts of monsters: what a shop pays for one at its full price, and who leaves it. */
export function partsTable(writing: Writing): string {
	let { language, words } = writing;
	let { columns } = words.wiki;
	return markdownTable(
		[columns.part, columns.worth, columns.leftBy],
		PARTS.map((part) => [
			words.game.items.parts[part],
			written(PART_PRICES[part], language),
			leftBy(part, writing),
		]),
	);
}

/** The grimoires the shop sells, by rank. */
export function grimoiresTable({ language, words }: Writing): string {
	let { columns } = words.wiki;
	return markdownTable(
		[columns.rank, columns.coins, columns.sinceFloor],
		SPELL_RANKS.map((rank) => [
			words.game.magic.ranks[rank],
			written(GRIMOIRES.prices[rank], language),
			written(Math.max(1, GRIMOIRES.from[rank]), language),
		]),
	);
}

/** What each standing in the town changes. */
export function standingsTable({ language, words }: Writing): string {
	let { columns } = words.wiki;
	let { rarities } = words.game.items;
	return markdownTable(
		[columns.standing, columns.from, columns.prices, columns.pays, columns.best],
		STANDING_ORDER.map((standing) => [
			words.game.standing[standing],
			written(STANDINGS[standing], language),
			`${written(SURCHARGE[standing] * 100, language)}%`,
			`${written(SHOP_PAYS[standing] * 100, language)}%`,
			rarities[STOCK.best[standing]],
		]),
	);
}

/** The homes and what each gives. */
export function homesTable({ language, words }: Writing): string {
	let { columns, yes } = words.wiki;
	return markdownTable(
		[columns.home, columns.coins, columns.chest, columns.rest, columns.blessings, columns.yard],
		HOME_STAGES.map((stage) => {
			let { blessings, chest, price, rest, strength, yard } = HOMES[stage];
			return [
				words.game.economy.homes[stage],
				written(price, language),
				written(chest, language),
				`+${written(rest * 100, language)}%`,
				`${blessings} (${written(strength * 100, language)}%)`,
				yard ? yes : "—",
			];
		}),
	);
}

/** The prices that follow the depth, for a character whom the town barely knows. */
export function depthPricesTable({ language, words }: Writing): string {
	let { columns } = words.wiki;
	return markdownTable(
		[
			columns.floor,
			columns.trip,
			columns.potion,
			columns.manaPotion,
			columns.staminaPotion,
			columns.rescue,
			columns.wayHome,
			columns.wayDown,
			columns.offering,
		],
		PRICED_FLOORS.map((floor) => {
			let progress = { ...newProgress(), deepest: floor };
			let today = { ...progress, jobs: { ...progress.jobs, depth: floor } };
			let numbers = [
				floor,
				Math.round(tripEarnings(floor)),
				itemPrice("potion", today),
				itemPrice("mana", today),
				itemPrice("stamina", today),
				rescueFee(floor),
				tripHomePrice(progress, floor),
			];
			return [
				...numbers.map((number) => written(number, language)),
				isCity(floor) ? written(transportPrice(progress, floor), language) : "—",
				isCity(floor) ? written(expeditions(OFFERING, floor), language) : "—",
			];
		}),
	);
}
