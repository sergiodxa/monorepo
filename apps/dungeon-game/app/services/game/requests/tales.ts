/**
 * What each person of the town may ask for, in the order of their texts. Everybody has at least one request
 * that can be done on any floor, a foe or something to find, so a new character can always be asked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PartKind, Townsperson } from "../types";

/** The things people lose below or send there, each with a drawing. */
export const THINGS = [
	"cane",
	"bread",
	"toy",
	"lamp",
	"boots",
	"flower",
	"map",
	"book",
	"pot",
	"letter",
	"parcel",
	"gloves",
	"kite",
	"button",
	"shovel",
	"hammer",
	"lamb",
	"stone",
	"mask",
	"bird",
] as const;

/** One of those things. */
export type Thing = (typeof THINGS)[number];

/**
 * Who is met below because of a request: Teo, who has tried every trade in the town and got lost in all of
 * them, Elvira, who lives down there, and Rufo, who sells from floor to floor.
 */
export const STRANGERS = ["teo", "elvira", "rufo"] as const;

/** One of those people. */
export type Stranger = (typeof STRANGERS)[number];

/** One request a person may make, before the day gives it a floor. */
export type Tale =
	/** A foe, and whether whoever asks goes along to see it beaten. */
	| { kind: "foe"; comes?: true }
	| { kind: "bring"; part: PartKind }
	| { kind: "find"; thing: Thing }
	| { kind: "meet"; who: Stranger }
	| { kind: "deliver"; thing: Thing; who: Stranger };

const FOE: Tale = { kind: "foe" };

/** A foe somebody wants to be there for. */
const TOGETHER: Tale = { kind: "foe", comes: true };

/** Something to bring back from a floor. */
function find(thing: Thing): Tale {
	return { kind: "find", thing };
}

/** Something the foes of a kind leave, to bring from below. */
function bring(part: PartKind): Tale {
	return { kind: "bring", part };
}

/** Something to take to somebody below. */
function deliver(thing: Thing, who: Stranger): Tale {
	return { kind: "deliver", thing, who };
}

/** Somebody who is late, always the same one. */
const MEET: Tale = { kind: "meet", who: "teo" };

/** The requests of each person. A new one goes at the end of its list, since a save remembers their places. */
export const TALES = {
	"neighbor-1": [FOE, find("cane"), deliver("letter", "elvira")],
	"neighbor-2": [bring("bone"), deliver("bread", "elvira"), FOE],
	"neighbor-3": [find("toy"), bring("wing"), FOE],
	"neighbor-4": [FOE, find("lamp"), MEET],
	"neighbor-5": [deliver("boots", "rufo"), MEET, find("pot")],
	"neighbor-6": [find("flower"), deliver("flower", "elvira"), bring("hide")],
	"neighbor-7": [find("button"), bring("hide"), deliver("gloves", "rufo")],
	"neighbor-8": [FOE, find("stone"), bring("wing")],
	"adventurer-1": [TOGETHER, find("boots"), TOGETHER],
	"adventurer-2": [find("map"), MEET, deliver("map", "rufo")],
	"adventurer-3": [FOE, bring("hide"), deliver("lamp", "elvira")],
	"adventurer-4": [MEET, find("book"), FOE],
	"adventurer-5": [find("pot"), bring("bone"), deliver("pot", "elvira")],
	"adventurer-6": [deliver("letter", "rufo"), find("parcel"), MEET],
	"adventurer-7": [FOE, find("gloves"), bring("hide")],
	"adventurer-8": [FOE, find("stone"), FOE],
	"adventurer-9": [FOE, find("lamp"), bring("wing")],
	"adventurer-10": [find("book"), bring("wing"), TOGETHER],
	"adventurer-11": [find("kite"), bring("hide"), deliver("kite", "rufo")],
	"adventurer-12": [deliver("parcel", "elvira"), TOGETHER, find("shovel")],
	"adventurer-13": [find("lamp"), deliver("lamp", "rufo"), TOGETHER],
	"adventurer-14": [bring("fang"), find("button"), TOGETHER],
	"adventurer-15": [bring("bone"), find("shovel"), TOGETHER],
	"adventurer-16": [TOGETHER, find("hammer"), MEET],
	"adventurer-17": [find("lamb"), TOGETHER, deliver("parcel", "rufo")],
	"adventurer-18": [find("hammer"), deliver("stone", "elvira"), TOGETHER],
	"adventurer-19": [find("mask"), TOGETHER, MEET],
	"adventurer-20": [find("bird"), bring("wing"), deliver("bird", "elvira")],
	"adventurer-21": [find("boots"), deliver("letter", "rufo"), TOGETHER],
} as const satisfies Readonly<Record<Townsperson, ReadonlyArray<Tale>>>;

/**
 * The neighbors who may ask to be taken to a floor. None of them keeps a counter of the town, and Pipa is too
 * little to go.
 */
export const TRAVELERS = [
	"neighbor-1",
	"neighbor-2",
	"neighbor-4",
	"neighbor-5",
	"neighbor-6",
] as const satisfies ReadonlyArray<Townsperson>;

/** One of those neighbors. */
export type Traveler = (typeof TRAVELERS)[number];

/** Everybody who may ask for something. */
export const ASKERS = Object.keys(TALES) as [Townsperson, ...Townsperson[]];
