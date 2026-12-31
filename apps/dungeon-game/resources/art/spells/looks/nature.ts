/**
 * How nature looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { wide } from "../glows";
import { NATURE } from "../nature/colors";

import type { BranchLook } from "./look";

import { BEAR } from "./nature/bear";
import { NATURE_COVER } from "./nature/colors";
import { HAWK } from "./nature/hawk";
import { NATURE_SIGN } from "./nature/sign";
import { WHITE_STAG } from "./nature/white-stag";
import { WOLF } from "./nature/wolf";

/** The look of nature. */
export const NATURE_LOOK: BranchLook<"nature"> = {
	icons: {
		wolf: { bitmap: WOLF },
		hawk: { bitmap: HAWK },
		bear: { bitmap: BEAR },
		"white-stag": { bitmap: WHITE_STAG },
	},
	circle: { palette: NATURE, floor: "D", line: "J", light: "i", corners: 8, skip: 3 },
	glow: wide("#a0e048", 0.8),
	chant: "#c4f468",
	aim: "#ecffb8",
	sign: NATURE_SIGN,
	cover: NATURE_COVER.default,
};
