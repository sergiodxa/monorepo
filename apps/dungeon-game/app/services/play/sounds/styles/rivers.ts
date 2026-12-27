/**
 * What the Rivers of Fire sounds like: its detail, and each of its monsters before it strikes and as it does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RIVERS_SPECIES } from "~/app/services/game/styles/rivers/species";

import type { Recipes } from "./voices";

/** The recipes, with a signal and an attack for each monster. */
export const rivers = {} as const satisfies Recipes<(typeof RIVERS_SPECIES)[number]>;
