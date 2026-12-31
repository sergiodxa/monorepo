/**
 * The grimoires of a branch seen from their backs, as they stand on a shelf: each rank has a height of its
 * own and one gold band more than the one before, so the four of a branch are told apart at a glance.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellElement, SpellRank } from "~/app/services/game/magic/spells";

import { SPELL_RANKS } from "~/app/services/game/magic/spells";

import type { Plate } from "./bitmap";
import type { Palette } from "./sprite";

import { bitmapOf } from "./bitmap";
import { BRANCH_LOOKS } from "./spells/looks/index";

/** How tall the book of each rank is; the different heights keep a shelf from looking like a wall. */
const HEIGHTS: Readonly<Record<SpellRank, number>> = {
	basic: 26,
	advanced: 30,
	superior: 28,
	ancestral: 32,
};

/** The colors of the place of a book nobody got yet: a shade of the wood behind it. */
const SHADE: Palette = { c: "#2c1c22", C: "#26181e", D: "#20141a", g: "#2c1c22", x: "#26181e" };

/** The back of the grimoire of a rank, six wide, with its bands near the foot and a mark near the head. */
function backOf(rank: SpellRank): string[] {
	let height = HEIGHTS[rank];
	let bands = SPELL_RANKS.indexOf(rank) + 1;
	return Array.from({ length: height }, (_, y) => {
		let fromFoot = height - 1 - y;
		if (y === 0) return ".cccc.";
		if (fromFoot >= 2 && fromFoot <= bands * 2 && fromFoot % 2 === 0) return "gggggD";
		if (y >= 5 && y <= 8) return y === 5 || y === 8 ? "cCxxCD" : "cxxxxD";
		return fromFoot === 0 ? "DDDDDD" : "cCCCCD";
	});
}

/** The backs already drawn, by their branch, their rank and whether they are a shade. */
const SPINES = new Map<string, Plate>();

/** The back of a grimoire, or its shade on the wood while the character never got it. */
export function spineOf(element: SpellElement, rank: SpellRank, isGot: boolean): Plate {
	let name = `${isGot ? element : "shade"} ${rank}`;
	let known = SPINES.get(name);
	if (known !== undefined) return known;
	let palette = isGot ? { g: "#f0c048", ...BRANCH_LOOKS[element].cover } : SHADE;
	let spine = { bitmap: bitmapOf({ grid: backOf(rank), palette }) };
	SPINES.set(name, spine);
	return spine;
}
