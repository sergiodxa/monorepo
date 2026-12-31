/**
 * The lines of the chest of Poseidon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The lines of the chest of Poseidon. */
export const CHEST: Bitmap = drawn(
	["DDDD.DDDD", "...DDD...", "....D....", "....D....", ".DDDDDDD.", "....D...."],
	STATUE_COLORS,
);
