/**
 * How earth looks wherever a branch of magic is told apart: the icons of its spells, its circle, its
 * lights and the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { EARTH } from "../effect";
import { wide } from "../glows";

import type { BranchLook } from "./look";

import { EARTH_COVER } from "./earth/colors";
import { EARTHQUAKE } from "./earth/earthquake";
import { GOLEM } from "./earth/golem";
import { ROCK } from "./earth/rock";
import { EARTH_SIGN } from "./earth/sign";
import { SPIKES } from "./earth/spikes";

/** The look of earth. */
export const EARTH_LOOK: BranchLook<"earth"> = {
	icons: {
		rock: { bitmap: ROCK },
		spikes: { bitmap: SPIKES },
		earthquake: { bitmap: EARTHQUAKE },
		golem: { bitmap: GOLEM },
	},
	circle: { palette: EARTH, floor: "D", line: "r", light: "w", corners: 4, skip: 1 },
	glow: wide("#c08850", 0.6),
	chant: "#dcb888",
	aim: "#f0d8a8",
	sign: EARTH_SIGN,
	cover: EARTH_COVER.default,
};
