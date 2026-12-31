/**
 * How ice looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ICE } from "../effect";
import { COLD } from "../glows";

import type { BranchLook } from "./look";

import { BLIZZARD } from "./ice/blizzard";
import { ICE_COVER } from "./ice/colors";
import { ICE_ELEMENTAL } from "./ice/ice-elemental";
import { ICE_PRISON } from "./ice/ice-prison";
import { SHARD } from "./ice/shard";
import { ICE_SIGN } from "./ice/sign";

/** The look of ice. */
export const ICE_LOOK: BranchLook<"ice"> = {
	icons: {
		shard: { bitmap: SHARD },
		blizzard: { bitmap: BLIZZARD },
		"ice-prison": { bitmap: ICE_PRISON },
		"ice-elemental": { bitmap: ICE_ELEMENTAL },
	},
	circle: { palette: ICE, floor: "D", line: "j", light: "w", corners: 6, skip: 2 },
	glow: COLD,
	chant: "#70ccf4",
	aim: "#d0f4ff",
	sign: ICE_SIGN,
	cover: ICE_COVER.default,
};
