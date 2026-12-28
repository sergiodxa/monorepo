/**
 * What the character did during a level, and how much each thing weighs when the god chooses a skill. A
 * thing done more than usual stands out, so the skill reads as a consequence of how they play.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Deed, LevelRecord } from "./types";

import { TYPICAL, WEIGHTS } from "./balance";
import { DEEDS } from "./types";

/** The record of a level that has just begun. */
export function emptyRecord(): LevelRecord {
	return {
		deeds: {
			magic: 0,
			melee: 0,
			bow: 0,
			hurt: 0,
			surrounded: 0,
			dodged: 0,
			guarded: 0,
			unseen: 0,
			deep: 0,
			stronger: 0,
			fought: 0,
		},
		feats: {
			tyr: 0,
			neith: 0,
			kagutsuchi: 0,
			athena: 0,
			thor: 0,
			hermes: 0,
			pollux: 0,
			skadi: 0,
			illapa: 0,
			hecate: 0,
			shu: 0,
			pachamama: 0,
			amaterasu: 0,
			morrigan: 0,
			hades: 0,
			ogun: 0,
			cernunnos: 0,
			odin: 0,
			loki: 0,
			hephaestus: 0,
			poseidon: 0,
		},
		fights: 0,
		fled: 0,
		isWhole: true,
	};
}

/** The weight of a deed: nothing for one never done, and more than its share for one done a lot. */
export function weightOf({ deeds }: LevelRecord, deed: Deed): number {
	let amount = Math.min(WEIGHTS.most, deeds[deed] / TYPICAL[deed]);
	return amount ** WEIGHTS.contrast * (deed === "fought" ? WEIGHTS.fought : 1);
}

/** What the character did most, against what is common, or null at the very start. */
export function mainDeed(record: LevelRecord): Deed | null {
	let [first] = [...DEEDS].sort((a, b) => weightOf(record, b) - weightOf(record, a));
	return first !== undefined && weightOf(record, first) > 0 ? first : null;
}
