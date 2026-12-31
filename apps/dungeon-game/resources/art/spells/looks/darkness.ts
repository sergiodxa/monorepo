/**
 * How darkness looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { DARKNESS } from "../effect";
import { wide } from "../glows";

import type { BranchLook } from "./look";

import { DARKNESS_COVER } from "./darkness/colors";
import { ECLIPSE } from "./darkness/eclipse";
import { MIST } from "./darkness/mist";
import { SHADOW } from "./darkness/shadow";
import { DARKNESS_SIGN } from "./darkness/sign";
import { VENOM_DART } from "./darkness/venom-dart";

/** The look of darkness. */
export const DARKNESS_LOOK: BranchLook<"darkness"> = {
	icons: {
		"venom-dart": { bitmap: VENOM_DART },
		mist: { bitmap: MIST },
		eclipse: { bitmap: ECLIPSE },
		shadow: { bitmap: SHADOW },
	},
	circle: { palette: DARKNESS, floor: "d", line: "P", light: "p", corners: 5, skip: 2 },
	glow: wide("#a040e0", 0.8),
	chant: "#e880f0",
	aim: "#f0b8ff",
	sign: DARKNESS_SIGN,
	cover: DARKNESS_COVER.default,
};
