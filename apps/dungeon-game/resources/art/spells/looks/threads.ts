/**
 * How threads look wherever a branch of magic is told apart: the icons of their spells, their circle, their
 * light and the cover of their grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { wide } from "../glows";
import { THREAD } from "../threads/colors";

import type { BranchLook } from "./look";

import { THREAD_COVER } from "./threads/colors";
import { GIANT_SPIDER } from "./threads/giant-spider";
import { NEEDLE } from "./threads/needle";
import { THREAD_SIGN } from "./threads/sign";
import { TIED_FATES } from "./threads/tied-fates";
import { WEB } from "./threads/web";

/** The look of threads. */
export const THREAD_LOOK: BranchLook<"threads"> = {
	icons: {
		needle: { bitmap: NEEDLE },
		web: { bitmap: WEB },
		"tied-fates": { bitmap: TIED_FATES },
		"giant-spider": { bitmap: GIANT_SPIDER },
	},
	circle: { palette: THREAD, floor: "D", line: "b", light: "y", corners: 8, skip: 2 },
	glow: wide("#ffe0c0", 0.8),
	chant: "#f8f0e0",
	aim: "#fff4e0",
	sign: THREAD_SIGN,
	cover: THREAD_COVER.default,
};
