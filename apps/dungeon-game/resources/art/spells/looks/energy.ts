/**
 * How energy looks wherever a branch of magic is told apart: the icons of its spells, its circle, its lights and
 * the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ENERGY } from "../energy/colors";
import { wide } from "../glows";

import type { BranchLook } from "./look";

import { ENERGY_COVER } from "./energy/colors";
import { ENERGY_BEAM } from "./energy/energy-beam";
import { ENERGY_ORB } from "./energy/energy-orb";
import { ENERGY_SPIRIT } from "./energy/energy-spirit";
import { OVERFLOW } from "./energy/overflow";
import { ENERGY_SIGN } from "./energy/sign";

/** The look of energy. */
export const ENERGY_LOOK: BranchLook<"energy"> = {
	icons: {
		"energy-orb": { bitmap: ENERGY_ORB },
		"energy-beam": { bitmap: ENERGY_BEAM },
		overflow: { bitmap: OVERFLOW },
		"energy-spirit": { bitmap: ENERGY_SPIRIT },
	},
	circle: { palette: ENERGY, floor: "D", line: "e", light: "w", corners: 7, skip: 2 },
	glow: wide("#a48cff", 0.95),
	chant: "#c8b2ff",
	aim: "#efe6ff",
	sign: ENERGY_SIGN,
	cover: ENERGY_COVER.default,
};
