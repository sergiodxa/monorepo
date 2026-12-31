/**
 * A round leaf on the floor of the forest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";

import { PALETTE } from "./palette";

/** A round leaf on the floor of the forest. */
export const ROUND_LEAF: Bitmap = drawn([".lo", "loo", "ok."], PALETTE);
