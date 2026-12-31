/**
 * The clasp of the cloth of Poseidon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../tileset";
import { STATUE_COLORS } from "../colors";

/** The clasp of the cloth of Poseidon. */
export const CLASP: Bitmap = drawn([".ooo.", "ozyyo", "oyYYo", "oyYYo", ".ooo."], STATUE_COLORS);
