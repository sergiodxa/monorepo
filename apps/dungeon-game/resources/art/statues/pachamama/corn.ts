/**
 * The corn in the hands of Pachamama.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The corn in the hands of Pachamama. */
export const CORN: Bitmap = drawn(
	[
		"...ooo...",
		"..ozzyo..",
		"..ozyzyo.",
		"..oyzyYo.",
		"..ozyzYo.",
		"..oyzyYo.",
		"oboyyyoao",
		"obbooobao",
		".obbbaao.",
		"..ooooo..",
	],
	STATUE_COLORS,
);
