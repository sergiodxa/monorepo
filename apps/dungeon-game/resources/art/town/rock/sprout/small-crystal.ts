/**
 * A small crystal that grows from the rock.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** A small crystal that grows from the rock. */
export const SMALL_CRYSTAL: Bitmap = drawn(
	["...0..", "..0g0.", "..0!0.", ".0g!?0", ".0!?0.", "00!?00", ".0000."],
	TOWN_PALETTE,
);
