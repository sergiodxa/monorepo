/**
 * The clasp of ice on the coat of Skadi.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The clasp of ice on the coat of Skadi. */
export const SNOWFLAKE: Bitmap = drawn(
	["...oo...", "..oiio..", ".oicIio.", "oiciIIio", ".oicIio.", "..oiIo..", "...oo..."],
	STATUE_COLORS,
);
