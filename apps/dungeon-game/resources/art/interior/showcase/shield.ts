/**
 * A shield on show.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { SHOWCASE_COLORS } from "./colors";

/** A shield on show. */
export const SHIELD: Bitmap = drawn(
	["rrryrrR", "rwryrRR", "rrryrRR", "yyyYyyz", "rrryrRR", ".rryRR.", "..ryR..", "...z..."],
	SHOWCASE_COLORS,
);
