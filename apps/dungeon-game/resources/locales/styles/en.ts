/**
 * The texts of every style of floors, by the name of the style, and the names of the monsters that came
 * with them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import aerie from "./en/aerie";
import bronze from "./en/bronze";
import burrow from "./en/burrow";
import castle from "./en/castle";
import catacombs from "./en/catacombs";
import caves from "./en/caves";
import crypt from "./en/crypt";
import dragons from "./en/dragons";
import elementals from "./en/elementals";
import fortress from "./en/fortress";
import garden from "./en/garden";
import gate from "./en/gate";
import ghosts from "./en/ghosts";
import golems from "./en/golems";
import labyrinth from "./en/labyrinth";
import lair from "./en/lair";
import loom from "./en/loom";
import marsh from "./en/marsh";
import mine from "./en/mine";
import mountain from "./en/mountain";
import reef from "./en/reef";
import rivers from "./en/rivers";
import serpents from "./en/serpents";
import slimes from "./en/slimes";
import swamp from "./en/swamp";
import temple from "./en/temple";
import trades from "./en/trades";
import wild from "./en/wild";

export default {
	mine,
	labyrinth,
	marsh,
	loom,
	temple,
	reef,
	rivers,
	bronze,
	crypt,
	lair,
	burrow,
	catacombs,
	garden,
	aerie,
	swamp,
	serpents,
	fortress,
	gate,
	castle,
	mountain,
	dragons,
};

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
	...mountain.species,
	...castle.species,
	...gate.species,
	...fortress.species,
	...serpents.species,
	...swamp.species,
	...aerie.species,
	...garden.species,
	...catacombs.species,
	...burrow.species,
	...dragons.species,
	...caves.species,
	...wild.species,
	...elementals.species,
	...golems.species,
	...ghosts.species,
	...trades.species,
	...slimes.species,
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
	...mountain.attacks,
	...castle.attacks,
	...gate.attacks,
	...fortress.attacks,
	...serpents.attacks,
	...swamp.attacks,
	...aerie.attacks,
	...garden.attacks,
	...catacombs.attacks,
	...burrow.attacks,
	...dragons.attacks,
	...caves.attacks,
	...wild.attacks,
	...elementals.attacks,
	...golems.attacks,
	...ghosts.attacks,
	...trades.attacks,
	...slimes.attacks,
};
