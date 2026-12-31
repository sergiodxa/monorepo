/**
 * How necromancy looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { NECROMANCY } from "../effect";
import { wide } from "../glows";

import type { BranchLook } from "./look";

import { NECROMANCY_COVER } from "./necromancy/colors";
import { RAISE_FALLEN } from "./necromancy/raise-fallen";
import { NECROMANCY_SIGN } from "./necromancy/sign";
import { SKELETON_ARCHER } from "./necromancy/skeleton-archer";
import { SKELETON_MAGE } from "./necromancy/skeleton-mage";
import { SKELETON_WARRIOR } from "./necromancy/skeleton-warrior";

/** The look of necromancy. */
export const NECROMANCY_LOOK: BranchLook<"necromancy"> = {
	icons: {
		"skeleton-warrior": { bitmap: SKELETON_WARRIOR },
		"skeleton-archer": { bitmap: SKELETON_ARCHER },
		"skeleton-mage": { bitmap: SKELETON_MAGE },
		"raise-fallen": { bitmap: RAISE_FALLEN },
	},
	circle: { palette: NECROMANCY, floor: "D", line: "S", light: "b", corners: 7, skip: 3 },
	glow: wide("#40e0b0", 0.8),
	chant: "#90ffd8",
	aim: "#c0ffe8",
	sign: NECROMANCY_SIGN,
	cover: NECROMANCY_COVER.default,
};
