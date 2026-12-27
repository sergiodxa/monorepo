/**
 * What the Crypt sounds like: its detail, and each of its monsters before it strikes and as it does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CRYPT_SPECIES } from "~/app/services/game/styles/crypt/species";

import type { Recipes } from "./voices";

/** The recipes, with a signal and an attack for each monster. */
export const crypt = {} as const satisfies Recipes<(typeof CRYPT_SPECIES)[number]>;
