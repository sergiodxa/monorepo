/**
 * The size of a drawing on the far wall, in pixels. Shared by the enormous things of the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { TILE } from "../../sketch";

/** The size of a drawing on the far wall, in pixels. */
export const WALL = { width: TILE * 10, height: TILE * 3 } as const;
