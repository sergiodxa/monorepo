/**
 * What the Swamp sounds like: its detail, and a signal and an attack for each of its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SWAMP_SPECIES } from "~/app/services/game/styles/swamp/species";

import type { Recipes } from "./voices";

/** The recipes. */
export const swamp = {} as const satisfies Recipes<(typeof SWAMP_SPECIES)[number]>;
