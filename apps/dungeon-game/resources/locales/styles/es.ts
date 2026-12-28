/**
 * The texts of every style of floors in Rioplatense Spanish, by the name of the style, and the names of the monsters that came
 * with them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import bronze from "./es/bronze";
import caves from "./es/caves";
import crypt from "./es/crypt";
import labyrinth from "./es/labyrinth";
import lair from "./es/lair";
import loom from "./es/loom";
import marsh from "./es/marsh";
import mine from "./es/mine";
import reef from "./es/reef";
import rivers from "./es/rivers";
import temple from "./es/temple";
import wild from "./es/wild";

export default { mine, labyrinth, marsh, loom, temple, reef, rivers, bronze, crypt, lair };

/** The name of each monster of a style, for the list with those of every species. */
export const SPECIES_TEXTS = {
	...mine.species,
	...labyrinth.species,
	...marsh.species,
	...loom.species,
	...temple.species,
	...reef.species,
	...rivers.species,
	...bronze.species,
	...crypt.species,
	...lair.species,
	...caves.species,
	...wild.species,
};

/** The name of each attack of those monsters, by the id of its move, for the wiki. */
export const ATTACK_TEXTS = {
	...mine.attacks,
	...labyrinth.attacks,
	...marsh.attacks,
	...loom.attacks,
	...temple.attacks,
	...reef.attacks,
	...rivers.attacks,
	...bronze.attacks,
	...crypt.attacks,
	...lair.attacks,
	...caves.attacks,
	...wild.attacks,
};
