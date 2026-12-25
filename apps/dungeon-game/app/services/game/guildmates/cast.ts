/**
 * The adventurers of the Guild besides the character: who they are and the god each one worships, one
 * apiece. The first three have been in the town since the beginning, and bring its news.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GodId } from "../types";

/** Every adventurer of the Guild: Ragnar, Ingrid, Fermín, Mirta, Bosco, Lía, Tadeo, Sunna, Amaru and Casilda. */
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
};

/** Whether somebody is an adventurer of the Guild, instead of a neighbor. */
export function isGuildmate(id: string): id is GuildmateId {
	return (GUILDMATES as ReadonlyArray<string>).includes(id);
}
