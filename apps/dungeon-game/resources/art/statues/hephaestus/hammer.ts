/**
 * The head of the hammer of Hephaestus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The head of the hammer of Hephaestus. */
export const HAMMER: Bitmap = drawn(
	["ooooooooooo", "oaccbbbbaDo", "oabbbbbaaDo", "oaabbaaaDDo", "ooooooooooo"],
	STATUE_COLORS,
);
