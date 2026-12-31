/**
 * How the forge looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { FORGE } from "../forge/colors";
import { wide } from "../glows";

import type { BranchLook } from "./look";

import { FORGE_COVER } from "./forge/colors";
import { ENCHANTED_EDGE } from "./forge/enchanted-edge";
import { FLOATING_SHIELD } from "./forge/floating-shield";
import { LIVING_ARMOR } from "./forge/living-armor";
import { FORGE_SIGN } from "./forge/sign";
import { SWORD_RAIN } from "./forge/sword-rain";

/** The look of the forge. */
export const FORGE_LOOK: BranchLook<"forge"> = {
	icons: {
		"enchanted-edge": { bitmap: ENCHANTED_EDGE },
		"floating-shield": { bitmap: FLOATING_SHIELD },
		"sword-rain": { bitmap: SWORD_RAIN },
		"living-armor": { bitmap: LIVING_ARMOR },
	},
	circle: { palette: FORGE, floor: "D", line: "r", light: "f", corners: 6, skip: 1 },
	glow: wide("#ff9848", 0.65),
	chant: "#ffc070",
	aim: "#ffe0b0",
	sign: FORGE_SIGN,
	cover: FORGE_COVER.default,
};
