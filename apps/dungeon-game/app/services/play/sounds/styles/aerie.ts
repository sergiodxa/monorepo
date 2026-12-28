/**
 * What the Harpies' Nest sounds like: its detail, and a signal and an attack for each of its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AERIE_SPECIES } from "~/app/services/game/styles/aerie/species";

import type { Recipes } from "./voices";

/** The recipes. */
export const aerie = {} as const satisfies Recipes<(typeof AERIE_SPECIES)[number]>;
