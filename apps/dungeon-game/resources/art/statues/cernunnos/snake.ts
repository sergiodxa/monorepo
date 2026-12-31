/**
 * The snake with horns that Cernunnos holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The snake with horns that Cernunnos holds. */
export const SNAKE: Bitmap = drawn(
	[
		"....ooooo",
		"..oozyyYo",
		".ozyyYYoo",
		".oyyYoo..",
		"ozyYo....",
		"oyYo.....",
		"oyYo.....",
		".oo......",
	],
	STATUE_COLORS,
);
