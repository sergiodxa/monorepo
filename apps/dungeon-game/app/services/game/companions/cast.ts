/**
 * The adventurers of the Guild as companions: how each one fights, with what in their hands, and the
 * signature move that opens a foe. What their god teaches is the touch of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DamageType } from "../damage";
import type { GuildmateId } from "../guildmates/cast";

import { GUILDMATES } from "../guildmates/cast";

/** Everybody who can be hired: the adventurers of the Guild, and the one who went before once they are home. */
export const COMPANION_IDS = [...GUILDMATES, "noa"] as const;

/** Somebody who can be hired. */
export type CompanionId = (typeof COMPANION_IDS)[number];

/** Whether somebody can be hired, instead of a neighbor. */
export function isCompanion(id: string): id is CompanionId {
	return (COMPANION_IDS as ReadonlyArray<string>).includes(id);
}

/** The ways of fighting the Guild teaches. */
export const WAYS = ["guard", "archer", "heavy", "quick", "mage", "caller"] as const;

/** One of those ways. */
export type GuildWay = (typeof WAYS)[number];

/** The way of a companion: one of the Guild, or the duel of the one who went before. */
export type FightingWay = GuildWay | "duel";

/** What a companion holds in a fight; an axe is only theirs. */
export type CompanionWeapon =
	| "short-sword"
	| "long-sword"
	| "heavy-sword"
	| "spear"
	| "trident"
	| "hammer"
	| "dagger"
	| "axe"
	| "cestus"
	| "bow"
	| "sling"
	| "chakram"
	| "staff"
	| "scepter";

/** What the companions who call somebody call. It is a part of them: nobody can hurt it or count it. */
export type Helper = "raven" | "bone-hound" | "hound";

/** What the touch of their god leaves on a foe, besides the wound: most for whoever takes the signature move. */
export type Touch = "stun" | "push" | "pierce" | "burn" | "slow" | "poison";

/** How somebody fights as a companion. */
export interface CompanionStyle {
	way: FightingWay;
	weapon: CompanionWeapon;
	/** Whether the other hand carries a shield, or another weapon like the first. */
	offhand: "shield" | "twin" | null;
	/** The damage of their hits. */
	damage: DamageType;
	touch: Touch;
	helper?: Helper;
}

/** How an adventurer of the Guild fights. */
export interface GuildStyle extends CompanionStyle {
	way: GuildWay;
}

/** How each of them fights. Every one has a single signature move, so its texts go by who makes it. */
export const COMPANIONS: Readonly<Record<GuildmateId, GuildStyle>> = {
	"adventurer-1": {
		way: "guard",
		weapon: "long-sword",
		offhand: "shield",
		damage: "slash",
		touch: "stun",
	},
	"adventurer-2": {
		way: "archer",
		weapon: "bow",
		offhand: null,
		damage: "pierce",
		touch: "pierce",
	},
	"adventurer-3": {
		way: "guard",
		weapon: "spear",
		offhand: "shield",
		damage: "fire",
		touch: "burn",
	},
	"adventurer-4": {
		way: "guard",
		weapon: "short-sword",
		offhand: "shield",
		damage: "slash",
		touch: "push",
	},
	"adventurer-5": {
		way: "heavy",
		weapon: "hammer",
		offhand: null,
		damage: "lightning",
		touch: "stun",
	},
	"adventurer-6": {
		way: "quick",
		weapon: "dagger",
		offhand: "twin",
		damage: "pierce",
		touch: "slow",
	},
	"adventurer-7": {
		way: "quick",
		weapon: "cestus",
		offhand: "twin",
		damage: "blunt",
		touch: "stun",
	},
	"adventurer-8": {
		way: "quick",
		weapon: "axe",
		offhand: "twin",
		damage: "ice",
		touch: "slow",
	},
	"adventurer-9": {
		way: "archer",
		weapon: "bow",
		offhand: null,
		damage: "lightning",
		touch: "stun",
	},
	"adventurer-10": {
		way: "mage",
		weapon: "staff",
		offhand: null,
		damage: "darkness",
		touch: "slow",
	},
	"adventurer-11": {
		way: "mage",
		weapon: "scepter",
		offhand: null,
		damage: "wind",
		touch: "push",
	},
	"adventurer-12": {
		way: "guard",
		weapon: "scepter",
		offhand: "shield",
		damage: "earth",
		touch: "slow",
	},
	"adventurer-13": {
		way: "mage",
		weapon: "scepter",
		offhand: null,
		damage: "light",
		touch: "stun",
	},
	"adventurer-14": {
		way: "caller",
		weapon: "dagger",
		offhand: null,
		damage: "darkness",
		touch: "poison",
		helper: "raven",
	},
	"adventurer-15": {
		way: "caller",
		weapon: "staff",
		offhand: null,
		damage: "darkness",
		touch: "slow",
		helper: "bone-hound",
	},
	"adventurer-16": {
		way: "heavy",
		weapon: "heavy-sword",
		offhand: null,
		damage: "slash",
		touch: "push",
	},
	"adventurer-17": {
		way: "caller",
		weapon: "staff",
		offhand: null,
		damage: "earth",
		touch: "slow",
		helper: "hound",
	},
	"adventurer-18": {
		way: "heavy",
		weapon: "hammer",
		offhand: null,
		damage: "blunt",
		touch: "burn",
	},
	"adventurer-19": {
		way: "quick",
		weapon: "dagger",
		offhand: "twin",
		damage: "darkness",
		touch: "poison",
	},
	"adventurer-20": {
		way: "heavy",
		weapon: "hammer",
		offhand: null,
		damage: "fire",
		touch: "burn",
	},
	"adventurer-21": {
		way: "quick",
		weapon: "trident",
		offhand: null,
		damage: "water",
		touch: "push",
	},
};
