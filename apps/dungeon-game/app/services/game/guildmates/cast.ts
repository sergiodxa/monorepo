/**
 * The adventurers of the Guild besides the character: who they are and the god each one worships, one
 * apiece. The first three have been in the town since the beginning, and bring its news.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GodId } from "../types";

/**
 * Every adventurer of the Guild, one for each god and in the order of the gods: Ragnar, Ingrid, Fermín,
 * Mirta, Bosco, Lía, Tadeo, Sunna, Amaru, Casilda, Nilo, Saturnina, Haru, Maeve, Zoilo, Dayo, Olwen, Einar, Lope,
 * Melina and Marina.
 */
export const GUILDMATES = [
	"adventurer-1",
	"adventurer-2",
	"adventurer-3",
	"adventurer-4",
	"adventurer-5",
	"adventurer-6",
	"adventurer-7",
	"adventurer-8",
	"adventurer-9",
	"adventurer-10",
	"adventurer-11",
	"adventurer-12",
	"adventurer-13",
	"adventurer-14",
	"adventurer-15",
	"adventurer-16",
	"adventurer-17",
	"adventurer-18",
	"adventurer-19",
	"adventurer-20",
	"adventurer-21",
] as const;

/** One of those adventurers. */
export type GuildmateId = (typeof GUILDMATES)[number];

/** The god each adventurer worships. */
export const WORSHIPS: Readonly<Record<GuildmateId, GodId>> = {
	"adventurer-1": "tyr",
	"adventurer-2": "neith",
	"adventurer-3": "kagutsuchi",
	"adventurer-4": "athena",
	"adventurer-5": "thor",
	"adventurer-6": "hermes",
	"adventurer-7": "pollux",
	"adventurer-8": "skadi",
	"adventurer-9": "illapa",
	"adventurer-10": "hecate",
	"adventurer-11": "shu",
	"adventurer-12": "pachamama",
	"adventurer-13": "amaterasu",
	"adventurer-14": "morrigan",
	"adventurer-15": "hades",
	"adventurer-16": "ogun",
	"adventurer-17": "cernunnos",
	"adventurer-18": "odin",
	"adventurer-19": "loki",
	"adventurer-20": "hephaestus",
	"adventurer-21": "poseidon",
};

/**
 * The adventurers a playthrough has: one for each god it began with, so the Guild of one that began with
 * fewer gods keeps the people the character already knows.
 */
export function guildOf(gods: number = GUILDMATES.length): ReadonlyArray<GuildmateId> {
	return GUILDMATES.slice(0, gods);
}

/** Whether somebody is an adventurer of the Guild, instead of a neighbor. */
export function isGuildmate(id: string): id is GuildmateId {
	return (GUILDMATES as ReadonlyArray<string>).includes(id);
}
