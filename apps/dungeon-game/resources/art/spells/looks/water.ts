/**
 * How water looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { WATER } from "../effect";
import { wide } from "../glows";

import type { BranchLook } from "./look";

import { WATER_COVER } from "./water/colors";
import { CYCLOPS } from "./water/cyclops";
import { GEYSER } from "./water/geyser";
import { WATER_SIGN } from "./water/sign";
import { TIDAL_WAVE } from "./water/tidal-wave";
import { WATER_JET } from "./water/water-jet";

/** The look of water. */
export const WATER_LOOK: BranchLook<"water"> = {
	icons: {
		"water-jet": { bitmap: WATER_JET },
		geyser: { bitmap: GEYSER },
		"tidal-wave": { bitmap: TIDAL_WAVE },
		cyclops: { bitmap: CYCLOPS },
	},
	circle: { palette: WATER, floor: "D", line: "j", light: "w", corners: 5, skip: 2 },
	glow: wide("#3c9cf0", 0.9),
	chant: "#3c98e8",
	aim: "#c4ecff",
	sign: WATER_SIGN,
	cover: WATER_COVER.default,
};
