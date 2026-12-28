/**
 * What the Wild Garden sounds like: its detail, and a signal and an attack for each of its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GARDEN_SPECIES } from "~/app/services/game/styles/garden/species";

import type { Recipes } from "./voices";

/** The recipes. */
export const garden = {} as const satisfies Recipes<(typeof GARDEN_SPECIES)[number]>;
