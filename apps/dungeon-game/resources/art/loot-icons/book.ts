/**
 * The icon of the book of a mage in every metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Grid } from "../sprite";

import { stamped } from "./cover";
import { FOCUS_ICONS } from "./focus-colors";

/** The stone on the cover of a mage's book, where a grimoire has the sign of its element. */
const STONE: Grid = ["...x...", "..xxy..", ".xxyyz.", "xxyyyzz", ".yyyzz.", "..yzz..", "...z..."];

/** A mage's book, with a crystal on its cover. */
export const BOOK = Bitmap.parse(stamped(STONE), { palettes: FOCUS_ICONS });
