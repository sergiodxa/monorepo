/**
 * The names of every monster that came with a style, which the list of species ends with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { AERIE_SPECIES } from "./aerie/species";
import { BRONZE_SPECIES } from "./bronze/species";
import { BURROW_SPECIES } from "./burrow/species";
import { CASTLE_SPECIES } from "./castle/species";
import { CATACOMBS_SPECIES } from "./catacombs/species";
import { CAVES_SPECIES } from "./caves/species";
import { CRYPT_SPECIES } from "./crypt/species";
import { DRAGONS_SPECIES } from "./dragons/species";
import { ELEMENTALS_SPECIES } from "./elementals/species";
import { FORTRESS_SPECIES } from "./fortress/species";
import { GARDEN_SPECIES } from "./garden/species";
import { GATE_SPECIES } from "./gate/species";
import { GHOSTS_SPECIES } from "./ghosts/species";
import { GOLEMS_SPECIES } from "./golems/species";
import { LABYRINTH_SPECIES } from "./labyrinth/species";
import { LAIR_SPECIES } from "./lair/species";
import { LOOM_SPECIES } from "./loom/species";
import { MARSH_SPECIES } from "./marsh/species";
import { MINE_SPECIES } from "./mine/species";
import { MOUNTAIN_SPECIES } from "./mountain/species";
import { REEF_SPECIES } from "./reef/species";
import { RIVERS_SPECIES } from "./rivers/species";
import { SERPENTS_SPECIES } from "./serpents/species";
import { SLIMES_SPECIES } from "./slimes/species";
import { SWAMP_SPECIES } from "./swamp/species";
import { TEMPLE_SPECIES } from "./temple/species";
import { TRADES_SPECIES } from "./trades/species";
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
	...MOUNTAIN_SPECIES,
	...CASTLE_SPECIES,
	...GATE_SPECIES,
	...FORTRESS_SPECIES,
	...SERPENTS_SPECIES,
	...SWAMP_SPECIES,
	...AERIE_SPECIES,
	...GARDEN_SPECIES,
	...CATACOMBS_SPECIES,
	...BURROW_SPECIES,
	...DRAGONS_SPECIES,
	...CAVES_SPECIES,
	...WILD_SPECIES,
	...SLIMES_SPECIES,
	...ELEMENTALS_SPECIES,
	...GOLEMS_SPECIES,
	...GHOSTS_SPECIES,
	...TRADES_SPECIES,
] as const;

/** A monster that came with a style. */
export type StyleSpecies = (typeof STYLE_SPECIES)[number];
