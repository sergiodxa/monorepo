/**
 * How lightning looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { LIGHTNING } from "../effect";
import { COLD } from "../glows";

import type { BranchLook } from "./look";

import { CHAIN_LIGHTNING } from "./lightning/chain-lightning";
import { LIGHTNING_COVER } from "./lightning/colors";
import { LIGHTNING_SIGN } from "./lightning/sign";
import { SPARK } from "./lightning/spark";
import { STORM } from "./lightning/storm";
import { THUNDER_ELEMENTAL } from "./lightning/thunder-elemental";

/** The look of lightning. */
export const LIGHTNING_LOOK: BranchLook<"lightning"> = {
	icons: {
		spark: { bitmap: SPARK },
		"chain-lightning": { bitmap: CHAIN_LIGHTNING },
		storm: { bitmap: STORM },
		"thunder-elemental": { bitmap: THUNDER_ELEMENTAL },
	},
	circle: { palette: LIGHTNING, floor: "D", line: "v", light: "y", corners: 8, skip: 2 },
	glow: COLD,
	chant: "#fff078",
	aim: "#fff8b0",
	sign: LIGHTNING_SIGN,
	cover: LIGHTNING_COVER.default,
};
