/**
 * The saved playthrough: its shape, the version it was written with, and the validation that turns
 * whatever the browser kept back into a playthrough, or into nothing when it cannot be read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success, wrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import * as s from "remix/data-schema";

import type { SavedTrip } from "./trip/save";
import type { Durable, Equipment, WeaponItem } from "./types";

import { DAY, REPUTATION } from "./balance";
import { BAGS } from "./balance";
import { BELT_ITEMS } from "./belt";
import { stillTrue } from "./bestiary/hearsay";
import { bestiaryFrom } from "./bestiary/older";
import { BESTIARY_SCHEMA } from "./bestiary/state";
import { fillBestiary } from "./bestiary/whole";
import { CHEATS_SCHEMA, noCheats } from "./cheats/state";
import { COMPANY_SCHEMA, noCompany } from "./companions/state";
import { ADVENTURERS, ECONOMY, newEconomy } from "./economy/state";
import { plainArmor, plainShield, plainWeapon, startingBelt, startingGear } from "./gear";
import { GROWTH } from "./growth/schema";
import { GUILDMATES } from "./guildmates/cast";
import { noOthers, OTHERS_SCHEMA } from "./guildmates/others/state";
import { CANDIDATES, newGuildmates } from "./guildmates/stories";
import { newBag, newChest } from "./inventory";
import { createGems, createPart, isLasting, isTrophy, materialsOf } from "./items";
import { noJobs } from "./jobs";
import { LIBRARY_SCHEMA, libraryFrom, SAVED_GRIMOIRE } from "./library";
import { BEARDS, DYES, EYES, FACES, HAIR_COLORS, HAIRSTYLES, MARKS, PLAIN, SKINS } from "./look";
import { MAGIC_SCHEMA, noMagic } from "./magic/progress";
import { newMarket } from "./market";
import { NEIGHBORHOOD_SCHEMA } from "./neighborhood/state";
import { noNotices } from "./notices";
import { countGathered, withQuarry } from "./requests/older";
import { REQUESTS_SCHEMA } from "./requests/state";
import { rivalsSchema } from "./rivals/state";
import { tripSchema } from "./trip/save";
import {
	BAG_SIZES,
	EFFECTS,
	FOCUS_KINDS,
	GODS,
	PARTS,
	RARITIES,
	SPECIES,
	UNIQUES,
	WEAPON_KINDS,
} from "./types";
import { VETERANS_SCHEMA } from "./veterans/state";
import { FINDINGS_SCHEMA, noFindings } from "./weaknesses";
import { worldSchema } from "./world/save";

/** The version of the saved shape; one from another version is not read. */
export const SAVE_VERSION = 1;

const SCORES = s.object({
	strength: s.number(),
	endurance: s.number(),
	dexterity: s.number(),
	agility: s.number(),
	magic: s.number(),
});

/** What every piece of equipment has. */
const MADE = {
	id: s.string(),
	rarity: s.enum_(RARITIES),
	level: s.number(),
	properties: s.array(s.object({ effect: s.enum_(EFFECTS), amount: s.number() })),
	unique: s.nullable(s.enum_(UNIQUES)),
	isGift: s.optional(s.boolean()),
	isLucky: s.optional(s.boolean()),
	before: s.optional(s.object({ rarity: s.enum_(RARITIES), level: s.number() })),
};

/** What equipment that wears down has besides. */
const WORN = {
	...MADE,
	material: s.enum_(["wood", "leather", "iron", "steel", "orichalcum"] as const),
	condition: s.number(),
	mendedFrom: s.optional(s.number()),
};

/**
 * A weapon as the game knows it now: a Trident of Poseidon kept when it was a legendary spear is the mythic
 * trident, with everything else it had.
 */
function asToday<T extends Pick<WeaponItem, "before" | "rarity" | "unique" | "weapon">>(
	item: T,
): T {
	if (item.unique !== "trident" || item.weapon === "trident") return item;
	let before = item.before === undefined ? {} : { before: { ...item.before, rarity: "mythic" } };
	return { ...item, ...before, weapon: "trident", rarity: "mythic" };
}

/** A piece as the game knows it now: a trophy kept when they were legendary pieces has a rarity of its own. */
function asTrophy<T extends Pick<Equipment, "before" | "rarity" | "unique">>(item: T): T {
	if (!isTrophy(item) || item.rarity === "trophy") return item;
	let before = item.before === undefined ? {} : { before: { ...item.before, rarity: "trophy" } };
	return { ...item, ...before, rarity: "trophy" };
}

/** A piece as the game knows it now: one that never wears, kept from when it did, is whole again. */
function asWhole<T extends Pick<Durable, "condition" | "rarity">>(item: T): T {
	return isLasting(item) ? { ...item, condition: 1 } : item;
}

const WEAPON = s
	.object({ ...WORN, type: s.literal("weapon"), weapon: s.enum_(WEAPON_KINDS) })
	.refine((item) => materialsOf(item).includes(item.material), "Never made of that material")
	.transform(asToday)
	.transform(asTrophy)
	.transform(asWhole);

const SHIELD = s
	.object({ ...WORN, type: s.literal("shield") })
	.refine((item) => materialsOf(item).includes(item.material), "Never made of that material")
	.transform(asWhole);

const FOCUS = s
	.object({ ...WORN, type: s.literal("focus"), focus: s.enum_(FOCUS_KINDS) })
	.refine((item) => materialsOf(item).includes(item.material), "Never made of that material")
	.transform(asWhole);

const ARMOR = s
	.object({ ...WORN, type: s.literal("armor"), slot: s.enum_(["head", "body", "feet"] as const) })
	.refine((item) => materialsOf(item).includes(item.material), "Never made of that material")
	.transform(asTrophy)
	.transform(asWhole);

const ACCESSORY = s
	.object({
		...MADE,
		type: s.literal("accessory"),
		shape: s.enum_(["ring", "amulet"] as const),
	})
	.transform(asTrophy);

const PART = s
	.object({ type: s.literal("part"), part: s.enum_(PARTS), count: s.number() })
	.transform(({ count, part }) => createPart(part, count));

const GEM = s
	.object({ type: s.literal("gem"), count: s.number() })
	.transform(({ count }) => createGems(count));

/** The equipment, told apart by its type. */
export const EQUIPMENT = s.variant("type", {
	weapon: WEAPON,
	shield: SHIELD,
	armor: ARMOR,
	accessory: ACCESSORY,
	focus: FOCUS,
});

/** Anything the bag and the chest can hold. */
const ITEM = s.variant("type", {
	weapon: WEAPON,
	shield: SHIELD,
	armor: ARMOR,
	accessory: ACCESSORY,
	focus: FOCUS,
	part: PART,
	gem: GEM,
	grimoire: SAVED_GRIMOIRE,
});

/** What either hand can hold. */
const HELD = s.variant("type", { focus: FOCUS, shield: SHIELD, weapon: WEAPON });

/** What the character wears, one item in each slot. */
export const GEAR = s.object({
	right: s.nullable(HELD),
	left: s.nullable(HELD),
	head: s.nullable(ARMOR),
	body: s.nullable(ARMOR),
	feet: s.nullable(ARMOR),
	accessory: s.nullable(ACCESSORY),
});

/** A bag other adventurers sold things from. */
const LOST_BAG = s.object({
	bag: s.string(),
	items: s.array(s.string()),
	friend: s.nullable(s.enum_(ADVENTURERS)),
	kept: s.nullable(EQUIPMENT),
});

/** What the belt holds. */
const BELT = s.object({
	potions: s.number(),
	mana: s.defaulted(s.number(), 0),
	stamina: s.defaulted(s.number(), 0),
	stones: s.number(),
	selected: s.enum_(BELT_ITEMS),
});

/** What each kind of job asks for. */
const GOAL = s.variant("kind", {
	hunt: s.object({
		kind: s.literal("hunt"),
		species: s.enum_(SPECIES),
		count: s.number(),
	}),
	crystals: s.object({ kind: s.literal("crystals"), count: s.number() }),
	depth: s.object({ kind: s.literal("depth"), floor: s.number() }),
});

/** The Guild's jobs, as the character has them. */
const JOBS = s.object({
	taken: s.nullable(
		s.object({
			id: s.string(),
			goal: GOAL,
			pay: s.number(),
			due: s.number(),
			done: s.number(),
		}),
	),
	closed: s.array(s.string()),
	depth: s.optional(s.number()),
});

/** How the character looks. */
export const LOOK = s.object({
	hair: s.enum_(HAIRSTYLES),
	hairColor: s.enum_(HAIR_COLORS),
	skin: s.enum_(SKINS),
	eyes: s.enum_(EYES),
	cloth: s.enum_(DYES),
	paint: s.nullable(s.enum_(DYES)),
	face: s.defaulted(s.enum_(FACES), PLAIN.face),
	beard: s.defaulted(s.enum_(BEARDS), PLAIN.beard),
	mark: s.defaulted(s.enum_(MARKS), PLAIN.mark),
	earrings: s.defaulted(s.boolean(), PLAIN.earrings),
	pointedEars: s.defaulted(s.boolean(), PLAIN.pointedEars),
	streak: s.defaulted(s.boolean(), PLAIN.streak),
});

/** The adventurer who did not come back. */
const LOST_GUILDMATE = s.object({
	who: s.enum_(CANDIDATES),
	floor: s.number(),
	room: s.number(),
	x: s.number(),
	y: s.number(),
	until: s.number(),
	end: s.nullable(s.enum_(["saved", "gone"] as const)),
	ended: s.number(),
	told: s.nullable(
		s.object({
			fate: s.enum_(["missing", "saved", "gone"] as const),
			by: s.array(s.object({ who: s.enum_(GUILDMATES), day: s.number() })),
		}),
	),
});

/** What the character has lived with the other adventurers of the Guild. */
const GUILDMATES_SCHEMA = s.object({
	stories: s.array(s.object({ who: s.enum_(GUILDMATES), chapters: s.number(), day: s.number() })),
	mornings: s.defaulted(s.number(), 0),
	lost: s.defaulted(s.nullable(LOST_GUILDMATE), null),
	others: s.defaulted(OTHERS_SCHEMA, noOthers),
});

/** What is saved of a playthrough, with no library, bestiary or inn when it is from before there was one. */
const PROGRESS = s.object({
	god: s.defaulted(s.nullable(s.enum_(GODS)), null),
	registered: s.defaulted(s.boolean(), true),
	reputation: s.defaulted(s.number(), REPUTATION.start),
	jobs: s.defaulted(JOBS, noJobs),
	day: s.number(),
	time: s.defaulted(s.number(), DAY.first),
	attributes: SCORES,
	pending: SCORES,
	crystals: s.number(),
	coins: s.defaulted(s.number(), 0),
	gear: s.defaulted(GEAR, startingGear),
	belt: s.defaulted(BELT, startingBelt),
	bag: s.defaulted(s.object({ size: s.enum_(BAG_SIZES), items: s.array(ITEM) }), newBag),
	chest: s.defaulted(s.object({ items: s.array(ITEM), coins: s.number() }), newChest),
	bags: s.array(
		s.object({
			floor: s.defaulted(s.number(), 1),
			room: s.number(),
			x: s.number(),
			y: s.number(),
			crystals: s.number(),
			count: s.number(),
			coins: s.defaulted(s.number(), 0),
			items: s.defaulted(s.array(ITEM), () => []),
		}),
	),
	rivals: rivalsSchema(ITEM),
	veterans: VETERANS_SCHEMA,
	market: s.defaulted(
		s.object({
			bought: s.array(s.string()),
			found: s.array(EQUIPMENT),
			lost: s.defaulted(s.array(LOST_BAG), () => []),
		}),
		newMarket,
	),
	opened: s.defaulted(s.array(s.string()), () => []),
	made: s.defaulted(s.number(), 0),
	deepest: s.defaulted(s.number(), 0),
	passages: s.defaulted(s.array(s.number()), () => []),
	world: worldSchema(EQUIPMENT),
	economy: s.defaulted(ECONOMY, newEconomy),
	hasGlow: s.defaulted(s.boolean(), false),
	magic: s.defaulted(MAGIC_SCHEMA, noMagic),
	growth: GROWTH,
	cheats: s.defaulted(CHEATS_SCHEMA, noCheats),
	knowsGems: s.defaulted(s.boolean(), false),
	strayPieces: s.defaulted(s.number(), 0),
	findings: s.defaulted(FINDINGS_SCHEMA, noFindings),
	guildmates: s.defaulted(GUILDMATES_SCHEMA, newGuildmates),
	company: s.defaulted(COMPANY_SCHEMA, noCompany),
	requests: REQUESTS_SCHEMA,
	inn: s.defaulted(s.nullable(s.number()), null),
	neighborhood: NEIGHBORHOOD_SCHEMA,
	notices: s.defaulted(s.object({ read: s.array(s.string()) }), noNotices),
	library: s.defaulted(s.nullable(LIBRARY_SCHEMA), null),
	bestiary: s.defaulted(s.nullable(BESTIARY_SCHEMA), null),
});

/** Everything a playthrough keeps between visits. */
const SAVE = s
	.object({
		version: s.literal(SAVE_VERSION),
		seed: s.number(),
		look: LOOK,
		progress: PROGRESS.transform(({ inn, library, ...progress }) => ({
			...progress,
			inn: inn ?? (progress.guildmates.lost?.end === "saved" ? 1 : 0),
			library: library ?? libraryFrom(progress),
		})),
	})
	.transform(({ progress: { bestiary: kept, ...saved }, ...save }) => {
		let progress = { ...saved, requests: withQuarry(save.seed, saved) };
		let bestiary = kept ?? bestiaryFrom(save.seed, progress);
		bestiary.told = stillTrue(bestiary.told);
		if (bestiary.isWhole) fillBestiary(save.seed, { ...progress, bestiary });
		return { ...save, progress: { ...progress, bestiary } };
	});

/** The trip in progress, for a playthrough saved on a floor. */
const TRIP = s.object({ trip: s.defaulted(s.nullable(tripSchema(ITEM)), null) });

/** A playthrough as it is saved. */
export interface Save extends s.InferOutput<typeof SAVE> {
	/** The trip in progress, or null when the character was out of the dungeon. */
	trip: SavedTrip | null;
}

/** Any object of a save that has not been checked yet. */
type Loose = Record<string, unknown>;

/** Whether something is an object, whose fields can be looked at. */
function isLoose(value: unknown): value is Loose {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Brings an older save up to date: a sword, armor and shield from before items become the items in the
 * right hand, on the body and in the left hand, as worn as they were, each hand gets its name of today,
 * and each dropped bag gets a count for its crystals. Anything else is left for the validation to read or refuse.
 */
function modernize(save: unknown): unknown {
	if (!isLoose(save) || !isLoose(save.progress)) return save;
	let { bags, gear, requests, ...progress } = save.progress;
	let kept = Array.isArray(bags)
		? bags.map((bag: unknown) => (isLoose(bag) ? { count: countOf(bag.crystals), ...bag } : bag))
		: bags;
	let gathered = countGathered(requests, partsHeld(progress));
	return {
		...save,
		progress: { ...progress, bags: kept, gear: modernizeGear(gear), requests: gathered },
	};
}

/** How many parts of monsters of each kind a save has in the bag and the chest. */
function partsHeld({ bag, chest }: Loose): Map<unknown, number> {
	let held = new Map<unknown, number>();
	for (let store of [bag, chest]) {
		let items: unknown = isLoose(store) ? store.items : [];
		if (!Array.isArray(items)) continue;
		for (let item of items as unknown[]) {
			if (!isLoose(item) || item.type !== "part" || typeof item.count !== "number") continue;
			held.set(item.part, (held.get(item.part) ?? 0) + item.count);
		}
	}
	return held;
}

/** How many crystals a value of them counts as, for a save that only kept the value: a pouch at most. */
function countOf(crystals: unknown): unknown {
	return typeof crystals === "number" ? Math.min(BAGS.basic.crystals, crystals) : crystals;
}

/** The gear of a save, in the slots of today: the main hand was the right one, and the off hand the left. */
function modernizeGear(gear: unknown): unknown {
	if (!isLoose(gear)) return gear;
	if ("main" in gear) {
		let { main, off = null, ...rest } = gear;
		return { ...rest, right: main, left: off };
	}
	if (!("sword" in gear)) return gear;
	let { armor, shield, sword } = gear;
	return {
		right: isLoose(sword)
			? { ...plainWeapon("old-weapon", "iron", "long-sword"), ...sword }
			: sword,
		left: isLoose(shield) ? { ...plainShield("old-shield", "wood"), ...shield } : shield,
		head: null,
		body: isLoose(armor) ? { ...plainArmor("old-body", "leather", "body"), ...armor } : armor,
		feet: null,
		accessory: null,
	};
}

/**
 * Reads a save the browser kept, which a person or another version may have changed. A trip that cannot
 * be read is left out, and the rest of the playthrough opens without it.
 */
export async function readSave(stored: string): Promise<Result<Save, Error>> {
	let parsed = wrap(() => modernize(JSON.parse(stored)) as Loose);
	if (isFailure(parsed)) return parsed;
	let read = await validate(parsed.data, SAVE);
	if (isFailure(read)) return read;
	let trip = await validate({ trip: parsed.data.trip } as Loose, TRIP);
	return success({ ...read.data, trip: isFailure(trip) ? null : trip.data.trip });
}
