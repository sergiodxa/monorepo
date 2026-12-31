/**
 * How war looks where a branch is told from the others: the icons of its spells, the circle of its chants and
 * the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { wide } from "../glows";
import { WAR } from "../war/colors";

import type { BranchLook } from "./look";

import { BANNER } from "./war/banner";
import { BATTLE_CRY } from "./war/battle-cry";
import { WAR_COVER } from "./war/colors";
import { WAR_SIGN } from "./war/sign";
import { STANDARD_BEARER } from "./war/standard-bearer";
import { TERROR } from "./war/terror";

/** The look of war. */
export const WAR_LOOK: BranchLook<"war"> = {
	icons: {
		"battle-cry": { bitmap: BATTLE_CRY },
		banner: { bitmap: BANNER },
		terror: { bitmap: TERROR },
		"standard-bearer": { bitmap: STANDARD_BEARER },
	},
	circle: { palette: WAR, floor: "D", line: "R", light: "y", corners: 4, skip: 1 },
	glow: wide("#ff6858", 0.6),
	chant: "#ff8070",
	aim: "#ffc8c0",
	sign: WAR_SIGN,
	cover: WAR_COVER.default,
};
