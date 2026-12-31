/**
 * How runes look wherever a branch of magic is told apart: the icons of their spells, their circle, their
 * light and the cover of their grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { wide } from "../glows";
import { RUNE } from "../runes/colors";

import type { BranchLook } from "./look";

import { BINDING_RUNE } from "./runes/binding-rune";
import { BLAST_RUNE } from "./runes/blast-rune";
import { RUNE_COVER } from "./runes/colors";
import { RUNIC_CIRCLE } from "./runes/runic-circle";
import { RUNE_SIGN } from "./runes/sign";
import { VALKYRIE } from "./runes/valkyrie";

/** The look of runes. */
export const RUNE_LOOK: BranchLook<"runes"> = {
	icons: {
		"blast-rune": { bitmap: BLAST_RUNE },
		"binding-rune": { bitmap: BINDING_RUNE },
		"runic-circle": { bitmap: RUNIC_CIRCLE },
		valkyrie: { bitmap: VALKYRIE },
	},
	circle: { palette: RUNE, floor: "D", line: "b", light: "w", corners: 8, skip: 3 },
	glow: wide("#5878ff", 0.8),
	chant: "#7c9cff",
	aim: "#d0dcff",
	sign: RUNE_SIGN,
	cover: RUNE_COVER.default,
};
