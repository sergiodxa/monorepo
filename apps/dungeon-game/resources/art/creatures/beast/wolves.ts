/**
 * What both wolves share. Shared by the drawings of the wolves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../figure";

/** The room a wolf takes, wide enough for its leap. */
export const FRAME = { width: 44, height: 34 } as const;

/** Where a wolf stands. */
const FEET: Point = [22, 30];

/** What both wolves share. */
export const WOLVES = { ...FRAME, feet: FEET, shadow: 1.2, rest: "back" } as const;
