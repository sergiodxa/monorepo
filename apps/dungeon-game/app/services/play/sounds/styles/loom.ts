/**
 * What the Loom sounds like: its detail, and each of its monsters before it strikes and as it does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { LOOM_SPECIES } from "~/app/services/game/styles/loom/species";

import type { Recipes } from "./voices";

/** The recipes, with a signal and an attack for each monster. */
export const loom = {} as const satisfies Recipes<(typeof LOOM_SPECIES)[number]>;
