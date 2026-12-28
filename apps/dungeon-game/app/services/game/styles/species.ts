/**
 * The names of every monster that came with a style, which the list of species ends with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { BRONZE_SPECIES } from "./bronze/species";
import { CAVES_SPECIES } from "./caves/species";
import { CRYPT_SPECIES } from "./crypt/species";
import { LABYRINTH_SPECIES } from "./labyrinth/species";
import { LAIR_SPECIES } from "./lair/species";
import { LOOM_SPECIES } from "./loom/species";
import { MARSH_SPECIES } from "./marsh/species";
import { MINE_SPECIES } from "./mine/species";
import { REEF_SPECIES } from "./reef/species";
import { RIVERS_SPECIES } from "./rivers/species";
import { TEMPLE_SPECIES } from "./temple/species";
import { WILD_SPECIES } from "./wild/species";

/** The monsters of every style, style by style. */
export const STYLE_SPECIES = [
	...MINE_SPECIES,
	...LABYRINTH_SPECIES,
	...MARSH_SPECIES,
	...LOOM_SPECIES,
	...TEMPLE_SPECIES,
	...REEF_SPECIES,
	...RIVERS_SPECIES,
	...BRONZE_SPECIES,
	...CRYPT_SPECIES,
	...LAIR_SPECIES,
	...CAVES_SPECIES,
	...WILD_SPECIES,
] as const;

/** A monster that came with a style. */
export type StyleSpecies = (typeof STYLE_SPECIES)[number];
