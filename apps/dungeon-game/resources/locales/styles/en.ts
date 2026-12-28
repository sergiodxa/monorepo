/**
 * The texts of every style of floors, by the name of the style, and the names of the monsters that came
 * with them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import bronze from "./en/bronze";
import caves from "./en/caves";
import crypt from "./en/crypt";
import labyrinth from "./en/labyrinth";
import lair from "./en/lair";
import loom from "./en/loom";
import marsh from "./en/marsh";
import mine from "./en/mine";
import reef from "./en/reef";
import rivers from "./en/rivers";
import temple from "./en/temple";
import wild from "./en/wild";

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
