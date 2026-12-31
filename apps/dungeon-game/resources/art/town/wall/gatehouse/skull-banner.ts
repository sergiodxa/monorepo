/**
 * The banner of the gatehouse, with its emblem and its two tails.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { TOWN_PALETTE } from "../../palette";

/** The banner of the gatehouse, with its emblem and its two tails. */
export const SKULL_BANNER: Bitmap = drawn(
	["u.uu.u", "uuuuuv", ".uuuv.", ".u00v.", ".uuuv.", ".uuuv.", ".u00v.", "uu00vv", "uuuuvv"],
	TOWN_PALETTE,
);
