/**
 * A tuft of grass.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** A tuft of grass. */
export const TUFT: Bitmap = drawn(["a..a.", ".b.b.", "db.bd", ".ddd."], TOWN_PALETTE);
