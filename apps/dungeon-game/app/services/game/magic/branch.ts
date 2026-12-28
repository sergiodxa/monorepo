/**
 * What a branch of magic declares: its spells with their numbers, what they leave in a room, and how a
 * foe casts it. Everything else about the spells is worked out from these declarations.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DamageType } from "../damage";
import type { ShotMove, SlamMove } from "../foes/moves";
import type { BranchObject } from "../types";

import type { Improvement, SpellEffect, SpellRank } from "./spells";

/** A number at level 1, and the one it reaches at the level of the last effect. */
export interface Growth {
	from: number;
	to: number;
}

/**
 * What every spell has. The ones that hit again and again take a little life each time, and the power and
 * the bite of one that calls an ally are those of the ally's hits.
 */
export interface SpellNumbers {
	power: Growth;
	mana: Growth;
	/** Seconds before it can be cast again. */
	cooldown: Growth;
	/** Seconds its button is held before it leaves; zero for one that leaves at once. */
	chant: number;
	/** The life each of its hits takes once it is through the armor; a common foe has 1. */
	bite: number;
	/** How far away it reaches, or finds a foe to land on. */
	range: number;
}

/** What flies: its speed, the size of what it touches, and how many leave once multiplied. */
export interface BoltNumbers {
	speed: number;
	radius: number;
	count: number;
	/** The angle between two of them, in radians. */
	spread: number;
	/** The radians each second it turns toward the foe closest to its way, for one that flies after them. */
	turns?: number;
}

/** What a hit gives back: for each one, and the most in a cast. */
export interface Returned {
	gives: "mana" | "stamina";
	each: number;
	most: number;
}

/** A spell as its branch declares it. */
export interface SpellData {
	rank: SpellRank;
	/** The effects it has from the first level, which no improvement tells about. */
	innate?: ReadonlyArray<SpellEffect>;
	/** Its improvements, from the first level to the last. */
	improvements: ReadonlyArray<Improvement>;
	numbers: SpellNumbers;
	/** The damage it does, for one that does another than its branch. */
	damage?: DamageType;
	/** What it throws, for one that flies. */
	bolt?: BoltNumbers;
	/** How a bolt that explodes does it, for one that bursts in its own way. */
	explosion?: { radius: number; share: number; bite: number };
	/**
	 * For one that leaves with the press and goes on until its button is let go: the seconds it lasts at the least,
	 * paid for as it leaves, and the ones after which it asks for its whole wait. Its mana is then the price of each
	 * second, and its cooldown starts when it ends, shorter for one let go earlier.
	 */
	held?: { least: number; full: number };
	/** The share of a foe's armor its hits get past, from 0 to 1. */
	ignores?: number;
	/** Seconds it leaves a foe unable to act, once it stuns. */
	stun?: number;
	/** Seconds a foe is poisoned after it touches it, once it poisons. */
	poison?: number;
	/** How fast it pushes, plain and once it pushes harder, for one whose own nature is to push. */
	push?: { plain: number; strong: number };
	/** What its hits give back, once it has the effect of the same name. */
	returns?: Returned;
}

/** What a foe adds to the numbers every spell of a foe shares. */
type OfFoe<Move extends { id: string }> = Omit<
	Move,
	"cost" | "id" | "range" | "rest" | "windup"
> & { windup?: number };

/** A branch of magic. */
export interface Branch {
	/** The damage its spells do; an ally one calls does its own. */
	damage: DamageType;
	/**
	 * Whether its spells are as strong as the weapon in the hands and do its type of damage, whatever the
	 * magic of whoever casts them.
	 */
	isWielded?: boolean;
	/** What multiplies the strength of a wielded branch for whoever fights with their fists; 1 when missing. */
	fists?: number;
	/** Whether heavy foes give in less to its pushes. */
	sways?: boolean;
	/** The object for the other hand made for it, which is found and sold only while a branch names it. */
	object?: BranchObject;
	/** Its spells, from basic to the last rank, which is the order every list keeps. */
	spells: Readonly<Record<string, SpellData>>;
	/** The kinds of place its spells keep in a room, and of thing that is about to land. */
	zones: ReadonlyArray<string>;
	falls: ReadonlyArray<string>;
	/** The numbers of its places and landings by name, which the wiki can quote. */
	shapes: Readonly<Record<string, object>>;
	/** What a foe who knows it casts: a shot, and a blow on the floor learned later. */
	foe: readonly [OfFoe<ShotMove>, OfFoe<SlamMove>];
}

/** Checks the declaration of a branch and keeps the names of its spells for the types. */
export function branch<const Declared extends Branch>(declared: Declared): Declared {
	return declared;
}
