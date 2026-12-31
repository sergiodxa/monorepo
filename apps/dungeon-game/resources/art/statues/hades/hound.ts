/**
 * One head of the hound at the feet of Hades.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** One head of the hound at the feet of Hades. */
export const HOUND: Bitmap = drawn(
	["oo...oo", "oAo.oAo", "oAAAAAo", "oAzAzDo", "oaAAADo", ".oaADo.", ".ooDoo.", "..ooo.."],
	STATUE_COLORS,
);
