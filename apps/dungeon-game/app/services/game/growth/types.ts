/**
 * What the character's growth is made of: the finished layers, the skills, what they did during the
 * level and their god's mission, all of it saved; and the trip, which starts over at the entrance.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellId } from "../magic/spells";
import type { Attributes } from "../progress";
import type { GodId } from "../types";

import type { SkillId } from "./skills";

/** What a character can do enough of to earn a skill, in the order the god counts it. */
export const DEEDS = [
	"magic",
	"melee",
	"bow",
	"hurt",
	"surrounded",
	"dodged",
	"guarded",
	"unseen",
	"deep",
	"stronger",
	"fought",
] as const;

/** One of the things that earn a skill. */
export type Deed = (typeof DEEDS)[number];

/** The skills with a secret condition. A character has at most one. */
export const UNIQUE_SKILLS = ["last-flame", "oath", "void-step", "echo"] as const;

/** A skill with a secret condition. */
export type UniqueSkill = (typeof UNIQUE_SKILLS)[number];

/** A skill the character has. */
export interface EarnedSkill {
	skill: SkillId | UniqueSkill;
	/** The level that brought it. */
	level: number;
	/** What earned it, for the god to explain; `secret` for a unique one. */
	deed: Deed | "secret";
}

/** What the character did since the level began. */
export interface LevelRecord {
	/** How much of each deed; `deep` is the floors reached inside the level's own stratum. */
	deeds: Record<Deed, number>;
	/** Times the feat each god looks for was done. */
	feats: Record<GodId, number>;
	/** Fights begun, and fights left with a foe still awake. */
	fights: number;
	fled: number;
	/** Whether it covers the level from its beginning; false in a playthrough older than the record. */
	isWhole: boolean;
}

/** The god's mission to level up. */
export type MissionState =
	/** Not begun: locked or offered, by what {@link missionStatus} answers. */
	| { state: "open"; tries: number }
	/** Accepted and waiting on its floor. */
	| { state: "taken"; tries: number; god: GodId; floor: number }
	/** Won, until the character asks the statue for the new level. */
	| { state: "won"; tries: number; god: GodId };

/** Everything about growth that a playthrough saves. The current layer is `Progress.attributes`. */
export interface GrowthProgress {
	/** The layers of the levels already left behind, the first one first. */
	layers: Attributes[];
	skills: EarnedSkill[];
	/** What the levels whose skill is still to be chosen offer. */
	choices: SkillChoice[];
	record: LevelRecord;
	/** The secret conditions met during this level. */
	secrets: UniqueSkill[];
	mission: MissionState;
}

/** The skills a new level offers, for the player to keep one. */
export interface SkillChoice {
	level: number;
	options: EarnedSkill[];
}

/** The fight going on. */
export interface FightLog {
	/** Whether an attack reached the character's body or armor. */
	isTouched: boolean;
	/** Basic spells cast, and whether anything stronger was used. */
	basics: number;
	usedMore: boolean;
}

/** A mission in progress. */
export interface Attempt {
	/** The foes left to fall, or 1 while anything else is still to be done. */
	left: number;
	/** The hiding places the prey already left. */
	escapes: number;
	/** The different spells that already reached the group, when several have to. */
	spells?: ReadonlyArray<SpellId>;
	/** Whether part of the group that has to fall at once already did, and by which cast. */
	cast?: number;
	/** The last swing that felled one of the group, and how many it did. */
	swing?: { number: number; felled: number };
}

/** What the growth remembers of a trip, from the dungeon's entrance to the way out. */
export interface Trip {
	floor: number;
	fight: FightLog | null;
	/** The mission in progress, once it has begun. */
	attempt: Attempt | null;
	/** Whether Last Flame already saved the character on this trip. */
	isFlameSpent: boolean;
	/** The floors where the light of Healing already treated a wound. */
	healed: ReadonlyArray<number>;
}

/**
 * What a hit was made with. `fire` is what burns afterwards, `returned` a foe's own attack, and `ally` what
 * somebody called by a spell did.
 */
export type Harm = "melee" | "bow" | "spell" | "fire" | "returned" | "ally";

/**
 * What a hit was besides, which the feats of the gods look for: `combo` is the one that completes a long
 * one, `woven` the spell that was not the same as the one before, `reaped` a swing that has reached more than
 * one foe, `sprouted` an earth spell after a blocked hit, `charged` a charged attack or an arrow drawn all the way, and `returned` a foe's own attack given back.
 */
export type StrikeMark =
	| "heavy"
	| "fist"
	| "swift"
	| "combo"
	| "jump"
	| "woven"
	| "reaped"
	| "sprouted"
	| "charged"
	| "returned";

/** Something that happened in the dungeon, told by whoever runs the fight. */
export type Happening =
	/** The character reached a floor, by any way. */
	| { kind: "arrived"; floor: number }
	/** The foes of a room noticed the character; `isMission` when they are the mission's. */
	| { kind: "fight"; isMission: boolean }
	/** A hit of the character's reached a foe. `isUnseen` when it had not noticed them. */
	| {
			kind: "struck";
			with: Harm;
			near: number;
			isMission: boolean;
			isUnseen?: boolean;
			marks?: ReadonlyArray<StrikeMark>;
			/** The spell it was, when it was one. */
			spell?: SpellId;
	  }
	/** A spell was cast. */
	| { kind: "cast"; isBasic: boolean }
	/** An attack reached the character; one roll that several pass through counts once. */
	| {
			kind: "attacked";
			result: "dodged" | "parried" | "blocked" | "stopped" | "wounded";
			/** Whether the blessing of whoever holds their ground was on them. */
			isFirm?: boolean;
			/** Whether the weapon in hand fills both, and so can never parry. */
			isTwoHanded?: boolean;
	  }
	/** A foe fell. `isUnseen` when the blow landed before it noticed. */
	| {
			kind: "felled";
			with: Harm;
			isStrong: boolean;
			isBoss: boolean;
			isUnseen: boolean;
			isMission: boolean;
			isSlowed?: boolean;
			isPoisoned?: boolean;
			/** Whether the hit that beat it was one of light. */
			isLit?: boolean;
			/** The cast it fell by, when a spell did it. */
			cast?: number;
			/** The swing it fell to, when a weapon in the hand did it. */
			swing?: number;
			/** The wounds the character had. */
			wounds: number;
	  }
	/** No foe of the room is left. */
	| { kind: "cleared" }
	/** The character left a room, by any way, with a foe awake. The prey gets away with it. */
	| { kind: "fled"; isMission: boolean }
	/** The prey was awake for too long and got away. */
	| { kind: "escaped" }
	/** The character found the first tracks of the prey. */
	| { kind: "tracked" }
	/** A foe was pushed against something solid. */
	| { kind: "slammed" }
	/** The character was away from the ground they defend for too long. */
	| { kind: "strayed" }
	/** The character came into the room of what has to be stolen or onto the ground to defend, or left the way in to cross the floor. */
	| { kind: "ventured" }
	/** The character took what had to be stolen, or reached the way down untouched. */
	| { kind: "achieved" }
	/** The character fell. */
	| { kind: "fallen" }
	/** The character left the dungeon on foot or with the stone. */
	| { kind: "left" };

/** Why a mission was lost. */
export type MissionLoss =
	| "fallen"
	| "fled"
	| "weapon"
	| "escaped"
	| "left"
	| "seen"
	| "caught"
	| "apart"
	| "alike"
	| "strayed"
	| "clean";

/** What the page tells the player after something happened. */
export type GrowthNews =
	/** The god has a mission to offer as far as the feat goes. */
	| { kind: "feat"; god: GodId }
	| { kind: "mission-began"; god: GodId }
	| { kind: "mission-won"; god: GodId }
	| { kind: "mission-lost"; god: GodId; reason: MissionLoss }
	/** The prey went to its next hiding place, and has this many left after it. */
	| { kind: "prey-moved"; left: number }
	/** A wave fell, and the next one is coming, with this many after it. */
	| { kind: "wave-fell"; left: number }
	/** One more spell reached the group that has to meet several, with this many still to come. */
	| { kind: "spell-met"; left: number }
	/** A secret condition was met; the page only hints that something changed. */
	| { kind: "stirred" };
