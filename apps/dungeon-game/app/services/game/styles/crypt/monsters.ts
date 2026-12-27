/**
 * The monsters of the Frozen Crypt, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { CRYPT_SPECIES } from "./species";

/** What each monster of the style is. */
export const CRYPT_MONSTERS = {} as const satisfies Record<(typeof CRYPT_SPECIES)[number], Monster>;
