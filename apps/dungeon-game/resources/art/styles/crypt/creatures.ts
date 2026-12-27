/**
 * How the monsters of the Crypt look, one file for each beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CRYPT_SPECIES } from "~/app/services/game/styles/crypt/species";

import type { StyleCreature } from "../look";

import { BANSHEE } from "./banshee";
import { FROZEN_KNIGHT } from "./frozen-knight";
import { HAUNTED_SWORD } from "./haunted-sword";

/** The monsters by species. */
export const CRYPT_CREATURES = {
	"frozen-knight": FROZEN_KNIGHT,
	"haunted-sword": HAUNTED_SWORD,
	banshee: BANSHEE,
} as const satisfies Record<(typeof CRYPT_SPECIES)[number], StyleCreature>;
