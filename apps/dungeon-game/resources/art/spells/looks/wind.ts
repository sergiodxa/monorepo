/**
 * How wind looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { WIND } from "../effect";
import { wide } from "../glows";

import type { BranchLook } from "./look";

import { AIR_ELEMENTAL } from "./wind/air-elemental";
import { WIND_COVER } from "./wind/colors";
import { GUST } from "./wind/gust";
import { HURRICANE } from "./wind/hurricane";
import { WIND_SIGN } from "./wind/sign";
import { WHIRLWIND } from "./wind/whirlwind";

/** The look of wind. */
export const WIND_LOOK: BranchLook<"wind"> = {
	icons: {
		gust: { bitmap: GUST },
		whirlwind: { bitmap: WHIRLWIND },
		hurricane: { bitmap: HURRICANE },
		"air-elemental": { bitmap: AIR_ELEMENTAL },
	},
	circle: { palette: WIND, floor: "D", line: "j", light: "w", corners: 5, skip: 1 },
	glow: wide("#60e0a0", 0.7),
	chant: "#84e8b8",
	aim: "#d4ffe4",
	sign: WIND_SIGN,
	cover: WIND_COVER.default,
};
