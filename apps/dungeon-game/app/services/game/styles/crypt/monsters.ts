/**
 * The monsters of the Frozen Crypt, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { CRYPT_SPECIES } from "./species";

import { BANSHEE } from "./banshee";
import { FROZEN_KNIGHT } from "./frozen-knight";
import { HAUNTED_SWORD } from "./haunted-sword";

/** What each monster of the style is. */
export const CRYPT_MONSTERS = {
	"frozen-knight": FROZEN_KNIGHT,
	"haunted-sword": HAUNTED_SWORD,
	banshee: BANSHEE,
} as const satisfies Record<(typeof CRYPT_SPECIES)[number], Monster>;
