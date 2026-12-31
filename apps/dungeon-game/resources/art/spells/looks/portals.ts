/**
 * How portals look wherever a branch of magic is told apart: the icons of their spells, their circle, their
 * light and the cover of their grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { wide } from "../glows";
import { PORTAL } from "../portals/colors";

import type { BranchLook } from "./look";

import { BLINK } from "./portals/blink";
import { PORTAL_COVER } from "./portals/colors";
import { PORTAL_SIGN } from "./portals/sign";
import { SWAP } from "./portals/swap";
import { TWO_DOORS } from "./portals/two-doors";
import { WINGED_MESSENGER } from "./portals/winged-messenger";

/** The look of portals. */
export const PORTAL_LOOK: BranchLook<"portals"> = {
	icons: {
		blink: { bitmap: BLINK },
		swap: { bitmap: SWAP },
		"two-doors": { bitmap: TWO_DOORS },
		"winged-messenger": { bitmap: WINGED_MESSENGER },
	},
	circle: { palette: PORTAL, floor: "D", line: "B", light: "y", corners: 4, skip: 1 },
	glow: wide("#8cd8ff", 0.75),
	chant: "#90ecff",
	aim: "#e0f8ff",
	sign: PORTAL_SIGN,
	cover: PORTAL_COVER.default,
};
