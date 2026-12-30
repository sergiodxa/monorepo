/**
 * What a save keeps of a trip in progress, and how it is validated: where the character is and how they
 * are, and what each floor walked differs in from a new one, which the seed builds again when it is read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { SavedAlly } from "../allies/company";
import type { AllyKind } from "../allies/kinds/index";
import type { Walker } from "../allies/state";
import type { SavedCompanion } from "../companions/company";
import type { Trait } from "../foes/traits";
import type { Trip } from "../growth/types";
import type { SavedMount } from "../mounts/riding";
import type { Facing, FoeSpecies, Item, Vector } from "../types";
import type { StratumId } from "../world/types";

import { ALLY_KINDS } from "../allies/kinds/index";
import { CRYSTAL_VALUES } from "../balance";
import { COMPANION_IDS } from "../companions/cast";
import { TRAITS } from "../foes/traits";
import { GUILDMATES } from "../guildmates/cast";
import { SAVED_SPELL } from "../magic/progress";
import { TRAVELERS } from "../requests/tales";
import { SPECIES } from "../types";
import { STRATA } from "../world/types";

/** A foe that a new floor would not have where it is. It wakes up healthy, standing where it was. */
export interface SavedFoe extends Vector {
	id: number;
	species: FoeSpecies;
	strong: boolean;
	rare: boolean;
	might: number;
	protection: number;
	life: number;
	isMission?: boolean | undefined;
	isGiant?: boolean | undefined;
	isSmall?: boolean | undefined;
	/** Whether it came out of another foe, so it leaves no items. */
	isSpawned?: boolean | undefined;
	/** Whether it serves a king; missing in a save from before there were any. */
	serves?: boolean | undefined;
	/** Whether it carries no shield, for a species that has one. */
	isBare?: boolean | undefined;
	/** What a champion has on top of its species; missing for a plain foe. */
	traits?: Trait[] | undefined;
	/** What a body that got up still has on it. */
	risen?: Item | undefined;
	/** The stratum a guardian is made of. */
	stratum?: StratumId | undefined;
	/** The rival it is, which is the one that says how strong it is. */
	rival?: string | undefined;
	/** The request somebody made about it, which is what says how strong it is. */
	request?: string | undefined;
	/** Whether it is the veteran of its floor, which the seed says everything else of. */
	isVeteran?: true | undefined;
}

/** What a room differs in from the same one of a new floor. A missing field is as a new one has it. */
export interface RoomChanges {
	id: number;
	isVisited?: boolean | undefined;
	/** The foes that fell, by their number, when the ones left are all of a new floor. */
	gone?: number[] | undefined;
	/** Every foe left, when some of them are not the ones of a new floor. */
	foes?: SavedFoe[] | undefined;
	/** How many are left of its horde once it has begun; 0 once it fell. */
	horde?: number | undefined;
	crystals?: (Vector & { size: number })[] | undefined;
	/** The items on the floor, and whether the character left each one there on purpose. */
	loot?: (Vector & { item: Item; isLeft?: boolean | undefined })[] | undefined;
	/** Whether its campfire was already used. */
	isBurnt?: boolean | undefined;
	/** Whether its chest is open, and whoever fell there searched. */
	isOpen?: boolean | undefined;
	isSearched?: boolean | undefined;
	/** What was used of the detail of its style, by number. */
	spent?: number[] | undefined;
}

/** A floor walked on the trip, as it was left. */
export interface SavedFloor {
	floor: number;
	/** The day it was first walked, which decides who waited in it. */
	day: number;
	/** Whether the outbreak of today came after it was walked, so clearing it ends nothing. */
	isQuiet?: boolean | undefined;
	/** Whether its foes sleep, hunt and keep themselves busy; missing for a floor walked before they did. */
	isLively?: boolean | undefined;
	/** The kinds that kept away from it, if any did. */
	scarce?: FoeSpecies[] | undefined;
	rooms: RoomChanges[];
}

/** A trip in progress. */
export interface SavedTrip extends Vector {
	floor: number;
	room: number;
	facing: Facing;
	wounds: number;
	stamina: number;
	mana: number;
	/** Seconds left of each ailment, and the stamina the poison takes each second. */
	burning: number;
	slowed: number;
	poisoned: number;
	venom: number;
	/** Seconds left of a stamina potion; missing without one, and in a save from before there were any. */
	tireless?: number | undefined;
	/** The animal the character rides, missing without one or from a save before them. */
	mount?: SavedMount | undefined;
	/** The value of the crystals in the bag, and how many they are. */
	carried: number;
	shards: number;
	/** Seconds since it began. */
	elapsed: number;
	/** What the growth remembers of it. */
	memory: Trip;
	floors: SavedFloor[];
	/** Who fights beside the character; missing when nobody does, and in a save from before the allies. */
	allies?: SavedAlly[] | undefined;
	/** The companions of the trip; missing with nobody hired, and in a save from before they fought. */
	companions?: SavedCompanion[] | undefined;
	/** The neighbor being taken to a floor, or the adventurer being brought home; missing without one, and in a save from before anybody asked. */
	escort?: SavedCompanion<Walker> | undefined;
	/** The last foe beaten that a spell can raise; missing when there is none, and in an older save. */
	lastBeaten?: FoeSpecies | undefined;
	/** The lucky pieces worn since the character came to the floor; missing without any, and in an older save. */
	lucky?: ReadonlyArray<string> | undefined;
}

/** A number that counts something, from 0 up. */
const AMOUNT = s.number().refine((value) => value >= 0, "Never less than nothing");

/** A number of a room, a floor or a day. */
const WHOLE = AMOUNT.refine(Number.isInteger, "Always whole");

/** A flag that is only written when it is needed. */
const FLAG = s.optional(s.boolean());

const FOE = {
	id: WHOLE,
	species: s.enum_(SPECIES),
	x: s.number(),
	y: s.number(),
	strong: s.boolean(),
	rare: s.boolean(),
	might: AMOUNT,
	protection: AMOUNT,
	life: AMOUNT,
	isMission: FLAG,
	isGiant: FLAG,
	isSmall: FLAG,
	isSpawned: FLAG,
	serves: FLAG,
	isBare: FLAG,
	traits: s.optional(s.array(s.enum_(TRAITS))),
	stratum: s.optional(s.enum_(STRATA)),
	rival: s.optional(s.string()),
	request: s.optional(s.string()),
	isVeteran: s.optional(s.literal(true)),
};

const CRYSTAL = s.object({
	x: s.number(),
	y: s.number(),
	size: WHOLE.refine((size) => size < CRYSTAL_VALUES.length, "Not the size of a crystal"),
});

/**
 * Which ally one is. A guard or a stone of runes of an older save comes back as the archer or the valkyrie its
 * spell calls now.
 */
const KIND = s.union([
	s.enum_(ALLY_KINDS),
	s.literal("guard").transform((): AllyKind => "archer"),
	s.literal("sentinel").transform((): AllyKind => "valkyrie"),
]);

const ALLY = s.object({
	kind: KIND,
	level: WHOLE.refine((level) => level >= 1, "Levels begin at 1"),
	life: AMOUNT.refine((life) => life <= 1, "A share of its life"),
	x: s.number(),
	y: s.number(),
	isWoven: FLAG,
	hasRescued: FLAG,
	species: s.optional(s.enum_(SPECIES)),
});

const BODY = {
	life: AMOUNT.refine((life) => life <= 1, "A share of their life"),
	x: s.number(),
	y: s.number(),
	wasHelped: FLAG,
	knelt: s.optional(AMOUNT),
};

const COMPANION = s.object({ who: s.enum_(COMPANION_IDS), ...BODY });

const ESCORT = s.object({ who: s.enum_([...TRAVELERS, ...GUILDMATES] as const), ...BODY });

const MEMORY = s.object({
	floor: WHOLE,
	fight: s.nullable(
		s.object({ isTouched: s.boolean(), basics: s.number(), usedMore: s.boolean() }),
	),
	attempt: s.nullable(
		s
			.object({
				left: WHOLE,
				escapes: WHOLE,
				spare: s.optional(WHOLE),
				spells: s.optional(s.array(SAVED_SPELL)),
				cast: s.optional(s.number()),
			})
			.transform(({ cast, escapes, left, spare, spells }) => ({
				left,
				escapes,
				...(spare === undefined ? {} : { spare }),
				...(spells === undefined ? {} : { spells }),
				...(cast === undefined ? {} : { cast }),
			})),
	),
	isFlameSpent: s.boolean(),
	healed: s.defaulted(s.array(WHOLE), []),
	wished: s.defaulted(s.array(WHOLE), []),
});

/** A trip in a save, with items in the shape the rest of the save gives them. */
export function tripSchema(item: s.Schema<unknown, Item>): s.Schema<unknown, SavedTrip> {
	let loot = s.object({ x: s.number(), y: s.number(), item, isLeft: FLAG });
	let room = s.object({
		id: WHOLE,
		isVisited: FLAG,
		gone: s.optional(s.array(s.number())),
		foes: s.optional(s.array(s.object({ ...FOE, risen: s.optional(item) }))),
		horde: s.optional(WHOLE),
		crystals: s.optional(s.array(CRYSTAL)),
		loot: s.optional(s.array(loot)),
		isBurnt: FLAG,
		isOpen: FLAG,
		isSearched: FLAG,
		spent: s.optional(s.array(s.number())),
	});
	return s.object({
		floor: WHOLE,
		room: WHOLE,
		x: s.number(),
		y: s.number(),
		facing: s.enum_(["down", "up", "left", "right"] as const),
		wounds: AMOUNT,
		stamina: AMOUNT,
		mana: AMOUNT,
		burning: AMOUNT,
		slowed: AMOUNT,
		poisoned: AMOUNT,
		venom: AMOUNT,
		tireless: s.optional(AMOUNT),
		mount: s.optional(
			s.object({
				isRidden: s.boolean(),
				vigor: AMOUNT,
				hearts: WHOLE,
				hasFled: s.boolean(),
			}),
		),
		carried: AMOUNT,
		shards: WHOLE,
		elapsed: AMOUNT,
		memory: MEMORY,
		floors: s.array(
			s.object({
				floor: WHOLE,
				day: WHOLE,
				isQuiet: FLAG,
				isLively: FLAG,
				scarce: s.optional(s.array(s.enum_(SPECIES))),
				rooms: s.array(room),
			}),
		),
		allies: s.optional(s.array(ALLY)),
		companions: s.optional(s.array(COMPANION)),
		escort: s.optional(ESCORT),
		lastBeaten: s.optional(s.enum_(SPECIES)),
		lucky: s.optional(s.array(s.string())),
	});
}
