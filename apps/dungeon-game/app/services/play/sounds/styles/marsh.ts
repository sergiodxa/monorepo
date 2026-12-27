/**
 * What the Marsh sounds like: its detail, and each of its monsters before it strikes and as it does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MARSH_SPECIES } from "~/app/services/game/styles/marsh/species";

import type { Recipes } from "./voices";

/** The recipes, with a signal and an attack for each monster. */
export const marsh = {} as const satisfies Recipes<(typeof MARSH_SPECIES)[number]>;
