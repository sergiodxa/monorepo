/**
 * How metal looks wherever a branch of magic is told apart: the icons of its spells, its circle, its lights and the
 * cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { wide } from "../glows";
import { METAL } from "../metal/colors";

import type { BranchLook } from "./look";

import { CHAINS } from "./metal/chains";
import { METAL_COVER } from "./metal/colors";
import { IRON_BEAST } from "./metal/iron-beast";
import { MAGNET } from "./metal/magnet";
import { NAIL } from "./metal/nail";
import { METAL_SIGN } from "./metal/sign";

/** The look of metal. */
export const METAL_LOOK: BranchLook<"metal"> = {
	icons: {
		nail: { bitmap: NAIL },
		chains: { bitmap: CHAINS },
		magnet: { bitmap: MAGNET },
		"iron-beast": { bitmap: IRON_BEAST },
	},
	circle: { palette: METAL, floor: "D", line: "m", light: "s", corners: 4, skip: 1 },
	glow: wide("#a8c8f0", 0.7),
	chant: "#c8d8f4",
	aim: "#e4ecfa",
	sign: METAL_SIGN,
	cover: METAL_COVER.default,
};
