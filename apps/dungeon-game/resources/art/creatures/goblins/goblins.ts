/**
 * What both goblins are drawn on. Shared by the drawings of the goblins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { FEET, FRAME } from "./body";

/** What both goblins are drawn on. */
export const GOBLINS = { ...FRAME, feet: FEET, shadow: 0.9, rest: "side" } as const;
