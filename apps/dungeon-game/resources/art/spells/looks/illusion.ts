/**
 * How illusion looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { wide } from "../glows";
import { ILLUSION } from "../illusion/colors";

import type { BranchLook } from "./look";

import { ILLUSION_COVER } from "./illusion/colors";
import { CONFUSION } from "./illusion/confusion";
import { DECOY } from "./illusion/decoy";
import { DOUBLE } from "./illusion/double";
import { INVISIBILITY } from "./illusion/invisibility";
import { ILLUSION_SIGN } from "./illusion/sign";

/** The look of illusion. */
export const ILLUSION_LOOK: BranchLook<"illusion"> = {
	icons: {
		decoy: { bitmap: DECOY },
		invisibility: { bitmap: INVISIBILITY },
		confusion: { bitmap: CONFUSION },
		double: { bitmap: DOUBLE },
	},
	circle: { palette: ILLUSION, floor: "D", line: "P", light: "c", corners: 8, skip: 3 },
	glow: wide("#ff70b0", 0.8),
	chant: "#ff90c8",
	aim: "#ffc8e4",
	sign: ILLUSION_SIGN,
	cover: ILLUSION_COVER.default,
};
