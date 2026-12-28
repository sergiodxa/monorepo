/**
 * The saved shape of the character's growth, for the playthrough's own schema to include. A save from
 * before levels lacks it, and reads as the first level.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import { GODS } from "../types";

import { growthOfOldSave } from "./layers";
import { SKILL_IDS } from "./skills";
import { DEEDS, FEAT_NAMES, UNIQUE_SKILLS } from "./types";

/** The feat of a god who came after the first playthroughs, which have none of it. */
const LATER_FEAT = s.defaulted(s.number(), 0);

/** A layer of the five attributes. */
const LAYER = s.object({
	strength: s.number(),
	endurance: s.number(),
	dexterity: s.number(),
	agility: s.number(),
	magic: s.number(),
});

/** What the character did during the level. */
const RECORD = s.object({
	deeds: s.object({
		magic: s.number(),
		melee: s.number(),
		bow: s.number(),
		hurt: s.number(),
		surrounded: s.number(),
		dodged: s.number(),
		guarded: s.number(),
		unseen: s.number(),
		deep: s.number(),
		stronger: s.number(),
		fought: s.number(),
	}),
	feats: s.object({
		tyr: s.number(),
		neith: s.number(),
		kagutsuchi: s.number(),
		athena: LATER_FEAT,
		thor: LATER_FEAT,
		hermes: LATER_FEAT,
		pollux: LATER_FEAT,
		skadi: LATER_FEAT,
		illapa: LATER_FEAT,
		hecate: LATER_FEAT,
		shu: LATER_FEAT,
		pachamama: LATER_FEAT,
		amaterasu: LATER_FEAT,
		morrigan: LATER_FEAT,
		hades: LATER_FEAT,
		ogun: LATER_FEAT,
		cernunnos: LATER_FEAT,
		odin: LATER_FEAT,
		loki: LATER_FEAT,
		hephaestus: LATER_FEAT,
		poseidon: LATER_FEAT,
	}),
	fights: s.number(),
	fled: s.number(),
	isWhole: s.boolean(),
});

/** Where the god's mission stands. */
const MISSION = s.variant("state", {
	open: s.object({ state: s.literal("open"), tries: s.number() }),
	taken: s.object({
		state: s.literal("taken"),
		tries: s.number(),
		god: s.enum_(GODS),
		floor: s.number(),
	}),
	won: s.object({ state: s.literal("won"), tries: s.number(), god: s.enum_(GODS) }),
});

/** A skill, with the level and the deed that brought it. */
const EARNED = s.object({
	skill: s.enum_([...UNIQUE_SKILLS, ...SKILL_IDS]),
	level: s.number(),
	deed: s.enum_([...DEEDS, "secret"] as const),
});

/** The character's growth, as `progress.growth` of a save. */
export const GROWTH = s.defaulted(
	s.object({
		layers: s.array(LAYER),
		skills: s.array(EARNED),
		choices: s.defaulted(
			s.array(s.object({ level: s.number(), options: s.array(EARNED) })),
			() => [],
		),
		record: RECORD,
		secrets: s.array(s.enum_(UNIQUE_SKILLS)),
		mission: MISSION,
		asked: s.defaulted(s.array(s.enum_(FEAT_NAMES)), () => []),
	}),
	growthOfOldSave,
);
