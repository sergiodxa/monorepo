/**
 * A cube of salt on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { LAIR_PALETTE } from "../lair-palette";

/** A cube of salt on the floor. */
export const CUBE: Bitmap = drawn([".gg.", "ghhu", "hhuv", ".uv."], LAIR_PALETTE);
