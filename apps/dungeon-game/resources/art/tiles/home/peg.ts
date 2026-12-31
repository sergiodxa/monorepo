/**
 * The peg of a beam.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { HOME_PALETTE } from "../palettes";

/** The peg of a beam. */
export const PEG: Bitmap = drawn([".VV.", "V00V", "V0VV", ".VV."], HOME_PALETTE);
