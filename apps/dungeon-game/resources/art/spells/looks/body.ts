/**
 * How the body looks wherever a branch of magic is told apart: the icons of its spells, its circle, its lights and
 * the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { BODY } from "../body/colors";
import { wide } from "../glows";

import type { BranchLook } from "./look";

import { CASTOR } from "./body/castor";
import { BODY_COVER } from "./body/colors";
import { FAR_FIST } from "./body/far-fist";
import { FRENZY } from "./body/frenzy";
import { HARD_SKIN } from "./body/hard-skin";
import { BODY_SIGN } from "./body/sign";

/** The look of the body. */
export const BODY_LOOK: BranchLook<"body"> = {
	icons: {
		"far-fist": { bitmap: FAR_FIST },
		"hard-skin": { bitmap: HARD_SKIN },
		frenzy: { bitmap: FRENZY },
		castor: { bitmap: CASTOR },
	},
	circle: { palette: BODY, floor: "D", line: "r", light: "s", corners: 5, skip: 2 },
	glow: wide("#ff5868", 0.7),
	chant: "#ff8c94",
	aim: "#ffd0cc",
	sign: BODY_SIGN,
	cover: BODY_COVER.default,
};
