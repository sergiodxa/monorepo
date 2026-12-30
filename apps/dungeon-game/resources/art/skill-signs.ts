/**
 * The medals of the skills: a sign for each thing that earns one, and a sign of its own for each unique
 * skill, on the same round piece. They tell the cards of a new skill apart before reading them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Deed, EarnedSkill, UniqueSkill } from "~/app/services/game/growth/types";

import { SKILLS } from "~/app/services/game/growth/skills";
import { isUnique } from "~/app/services/game/growth/uniques";

import type { Grid, Palette } from "./sprite";

/** What a sign stands for. */
export type Sign = Deed | UniqueSkill;

/** The side of a sign, and of the medal it goes on, in pixels of the drawing. */
const SIDES = { sign: 10, medal: 16 } as const;

/** The signs, in the bright and the middle color of the medal, and its dark. */
export const SKILL_SIGNS: Readonly<Record<Sign, Grid>> = {
	magic: [
		"....bb....",
		"....bb....",
		"...bbbb...",
		"..bbmmbb..",
		"bbbmmmmbbb",
		"bbbmmmmbbb",
		"..bbmmbb..",
		"...bbbb...",
		"....bb....",
		"....bb....",
	],
	melee: [
		"....bb....",
		"....bm....",
		"....bm....",
		"....bm....",
		"....bm....",
		"....bm....",
		".bbbbmmmm.",
		"....kk....",
		"....bm....",
		"...bbmm...",
	],
	bow: [
		"...bb.....",
		"....mbb...",
		"....m.bb..",
		"b...m..bb.",
		"bbbbbbbbbb",
		"b...m..bb.",
		"....m.bb..",
		"....mbb...",
		"...bb.....",
		"..........",
	],
	hurt: [
		"..........",
		".bbb..bbb.",
		"bbbbk.mbbb",
		"bbbk.mmmmm",
		"bbbbk.mmmm",
		".bbbbk.mm.",
		"..bbk.mm..",
		"...bbkm...",
		"....bm....",
		"..........",
	],
	surrounded: [
		"..........",
		"...mmmm...",
		"....mm....",
		".m..kk..m.",
		".mmkbbkmm.",
		".mmkbbkmm.",
		".m..kk..m.",
		"....mm....",
		"...mmmm...",
		"..........",
	],
	dodged: [
		"..mmmm....",
		".mm..bb...",
		"mm....bb..",
		"m......b..",
		"m...bbbbbb",
		"m....bbbb.",
		"mm....bb..",
		".mm.......",
		"..mmmmm...",
		"..........",
	],
	guarded: [
		".bbbbbbbb.",
		".bbbbmmmm.",
		".bbbbmmmm.",
		".bbbbmmmm.",
		".mmmmbbbb.",
		".mmmmbbbb.",
		".mmmmbbbb.",
		"..mmmbbb..",
		"...mmbb...",
		"....mb....",
	],
	unseen: [
		"..........",
		"..........",
		"...bbbb...",
		".bbmmmmbb.",
		"bbmmkkmmbb",
		"bbmmkkmmbb",
		".bbmmmmbb.",
		"...bbbb...",
		"..........",
		"..........",
	],
	deep: [
		"..........",
		".bbb......",
		".mmb......",
		".mmbbb....",
		".mmmmb....",
		".mmmmbbb..",
		".mmmmmmb..",
		".mmmmmmbb.",
		".mmmmmmmm.",
		"..........",
	],
	stronger: [
		"..........",
		".b......b.",
		".bb....bb.",
		".mbbbbbbm.",
		"..bbbbbb..",
		"..kkbbkk..",
		"..bkbbkb..",
		"..bbbbbb..",
		"...mkkm...",
		"...bbbb...",
	],
	fought: [
		"..........",
		".bb....mm.",
		".bbb..mmm.",
		"..bbbmmm..",
		"...bbmm...",
		"...mmbb...",
		".mmmm.bbb.",
		"..mm...bb.",
		".m.m..b.b.",
		"..........",
	],
	"last-flame": [
		"....b.....",
		"....bb....",
		"...bbb....",
		"..bbmb.b..",
		"..bmmbbb..",
		".bbmmmmbb.",
		".bmmkkmmb.",
		".bmkkkkmb.",
		"..bmkkmb..",
		"...bbbb...",
	],
	oath: [
		"..........",
		"..bb......",
		"..bbbbbb..",
		"..bmbbbbb.",
		"..bmmmmb..",
		"..bmmmmmm.",
		"..bm......",
		"..bm......",
		"..bm......",
		".bbbb.....",
	],
	"void-step": [
		"....mmm...",
		"..mm...mm.",
		".m......m.",
		".....bb..m",
		"bbbbbbbb.m",
		"bbbbbbbb.m",
		".....bb..m",
		".m......m.",
		"..mm...mm.",
		"....mmm...",
	],
	echo: [
		"..........",
		"......m...",
		"..b....m..",
		"..b..m..m.",
		"bbbbb.m.m.",
		"bbbbb.m.m.",
		"..b..m..m.",
		"..b....m..",
		"......m...",
		"..........",
	],
};

/** The sign of a skill: its own for a unique one, or the one of what earns it. */
export function signOf(skill: EarnedSkill["skill"]): Sign {
	return isUnique(skill) ? skill : SKILLS[skill].deed;
}

/** What the medal has at a point where the sign is clear: a dark edge, a lit rim and a deep middle. */
function medalAt(x: number, y: number): string {
	let [across, down] = [x - (SIDES.medal - 1) / 2, y - (SIDES.medal - 1) / 2];
	let far = Math.hypot(across, down);
	if (far > 8) return ".";
	if (far > 7) return "k";
	if (far > 6) return across + down < 0 ? "b" : "m";
	return "d";
}

/** The medal of a sign, whole. */
export function medalOf(sign: Sign): Grid {
	let edge = (SIDES.medal - SIDES.sign) / 2;
	return Array.from({ length: SIDES.medal }, (_, y) =>
		Array.from({ length: SIDES.medal }, (_column, x) => {
			let key = SKILL_SIGNS[sign][y - edge]?.[x - edge] ?? ".";
			return key === "." ? medalAt(x, y) : key;
		}).join(""),
	);
}

/** The colors of a medal, from the three of a light: its heart, its middle and its edge. */
export function medalColors([b, m, d]: readonly [string, string, string]): Palette {
	return { b, m, d, k: "#0a0818" };
}
