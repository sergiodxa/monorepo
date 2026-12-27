/**
 * What the Lair sounds like: its detail, and each of its monsters before it strikes and as it does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { LAIR_SPECIES } from "~/app/services/game/styles/lair/species";

import type { Recipes } from "./voices";

/** The recipes, with a signal and an attack for each monster. */
export const lair = {} as const satisfies Recipes<(typeof LAIR_SPECIES)[number]>;
