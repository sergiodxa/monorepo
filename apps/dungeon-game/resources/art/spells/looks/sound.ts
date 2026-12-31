/**
 * How sound looks wherever a branch of magic is told apart: the icons of its spells, its circle, its lights and
 * the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { wide } from "../glows";
import { SOUND } from "../sound/colors";

import type { BranchLook } from "./look";

import { BOOM } from "./sound/boom";
import { CELESTIAL_LLAMA } from "./sound/celestial-llama";
import { SOUND_COVER } from "./sound/colors";
import { ECHO_WAVE } from "./sound/echo-wave";
import { RESONANCE } from "./sound/resonance";
import { SOUND_SIGN } from "./sound/sign";

/** The look of sound. */
export const SOUND_LOOK: BranchLook<"sound"> = {
	icons: {
		"echo-wave": { bitmap: ECHO_WAVE },
		boom: { bitmap: BOOM },
		resonance: { bitmap: RESONANCE },
		"celestial-llama": { bitmap: CELESTIAL_LLAMA },
	},
	circle: { palette: SOUND, floor: "D", line: "t", light: "y", corners: 8, skip: 3 },
	glow: wide("#30d0d0", 0.8),
	chant: "#48dcd4",
	aim: "#b8fff4",
	sign: SOUND_SIGN,
	cover: SOUND_COVER.default,
};
