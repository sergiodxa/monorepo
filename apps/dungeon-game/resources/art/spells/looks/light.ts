/**
 * How light looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { LIGHT } from "../effect";
import { wide } from "../glows";

import type { BranchLook } from "./look";

import { LIGHT_COVER } from "./light/colors";
import { HEALING } from "./light/healing";
import { LIGHT_ELEMENTAL } from "./light/light-elemental";
import { RAY_OF_LIGHT } from "./light/ray-of-light";
import { SANCTUARY } from "./light/sanctuary";
import { LIGHT_SIGN } from "./light/sign";

/** The look of light. */
export const LIGHT_LOOK: BranchLook<"light"> = {
	icons: {
		"ray-of-light": { bitmap: RAY_OF_LIGHT },
		sanctuary: { bitmap: SANCTUARY },
		healing: { bitmap: HEALING },
		"light-elemental": { bitmap: LIGHT_ELEMENTAL },
	},
	circle: { palette: LIGHT, floor: "D", line: "Y", light: "w", corners: 12, skip: 5 },
	glow: wide("#fff0b8", 1.3),
	reach: 1.6,
	chant: "#fff8d0",
	aim: "#ffffe8",
	sign: LIGHT_SIGN,
	cover: LIGHT_COVER.default,
};
