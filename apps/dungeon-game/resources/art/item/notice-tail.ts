/**
 * The tail of the bubble of a foe.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { SPEECH } from "./speech-colors";

/** The tail of that bubble, whose first row opens its lower edge. */
export const NOTICE_TAIL = Bitmap.parse(["ossso", ".oso.", "..o.."], { palettes: SPEECH });
