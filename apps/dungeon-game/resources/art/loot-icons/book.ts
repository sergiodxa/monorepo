/**
 * The icon of the book of a mage in every metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { keysOf } from "../bitmap";

import { STONE } from "./book/stone";
import { stamped } from "./cover";
import { FOCUS_ICONS } from "./focus-colors";

/** A mage's book, with a crystal on its cover. */
export const BOOK = Bitmap.parse(stamped(keysOf(STONE)), { palettes: FOCUS_ICONS });
