/**
 * The small signs that give away who waits hidden, for a player who looks: eyes that open in the grass
 * with a thread that shakes, and a shadow with bubbles under the water.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "./effect";

import { eel } from "./signs/eel";
import { spider } from "./signs/spider";

/** The sign of each species that waits hidden, by the place it waits on. */
export const HIDING_SIGNS: Readonly<Record<"spider" | "eel", Animation>> = { spider, eel };
