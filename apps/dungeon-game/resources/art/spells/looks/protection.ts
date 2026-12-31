/**
 * The look of protection: the icons of its spells, the circle under a chant, its light and the cover of its grimoires,
 * of white marble with a shield of bronze.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { wide } from "../glows";
import { PROTECTION } from "../protection/colors";

import type { BranchLook } from "./look";

import { BARRIER } from "./protection/barrier";
import { PROTECTION_COVER } from "./protection/colors";
import { MARBLE_WARRIOR } from "./protection/marble-warrior";
import { MEDUSA_GAZE } from "./protection/medusa-gaze";
import { SHIELD_WALL } from "./protection/shield-wall";
import { PROTECTION_SIGN } from "./protection/sign";

/** The look of protection. */
export const PROTECTION_LOOK: BranchLook<"protection"> = {
	icons: {
		barrier: { bitmap: BARRIER },
		"shield-wall": { bitmap: SHIELD_WALL },
		"medusa-gaze": { bitmap: MEDUSA_GAZE },
		"marble-warrior": { bitmap: MARBLE_WARRIOR },
	},
	circle: { palette: PROTECTION, floor: "D", line: "Y", light: "w", corners: 6, skip: 1 },
	glow: wide("#f8c860", 0.6),
	chant: "#ffdc88",
	aim: "#fff0c8",
	sign: PROTECTION_SIGN,
	cover: PROTECTION_COVER.default,
};
