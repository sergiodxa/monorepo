/**
 * A rag of the carpet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { drawn } from "../../../tileset";
import { PALETTE } from "../palette";

/** A rag of the carpet. */
export const RAG: Bitmap = drawn(["PP..", "PQPP", ".PQ."], PALETTE);
