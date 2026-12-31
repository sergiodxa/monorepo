/**
 * How fire looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { FIRE } from "../effect";

import type { BranchLook } from "./look";

import { FIRE_COVER } from "./fire/colors";
import { FIRE_ELEMENTAL } from "./fire/fire-elemental";
import { FIREBALL } from "./fire/fireball";
import { METEOR } from "./fire/meteor";
import { FIRE_SIGN } from "./fire/sign";
import { WALL_OF_FLAMES } from "./fire/wall-of-flames";

/** The look of fire. */
export const FIRE_LOOK: BranchLook<"fire"> = {
	icons: {
		fireball: { bitmap: FIREBALL },
		"wall-of-flames": { bitmap: WALL_OF_FLAMES },
		meteor: { bitmap: METEOR },
		"fire-elemental": { bitmap: FIRE_ELEMENTAL },
	},
	circle: { palette: FIRE, floor: "D", line: "r", light: "f", corners: 3, skip: 1 },
	glow: {
		rings: [
			[22, 0.3],
			[40, 0.2],
			[60, 0.13],
			[80, 0.06],
		],
		tint: "#ff9a3c",
	},
	chant: "#f47c2c",
	aim: "#ffd0a0",
	sign: FIRE_SIGN,
	cover: FIRE_COVER.default,
};
