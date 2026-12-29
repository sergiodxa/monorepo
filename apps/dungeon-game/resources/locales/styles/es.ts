/**
 * The texts of every style of floors in Rioplatense Spanish, by the name of the style, and the names of the monsters that came
 * with them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import aerie from "./es/aerie";
import bronze from "./es/bronze";
import burrow from "./es/burrow";
import castle from "./es/castle";
import catacombs from "./es/catacombs";
import caves from "./es/caves";
import crypt from "./es/crypt";
import dragons from "./es/dragons";
import elementals from "./es/elementals";
import fortress from "./es/fortress";
import garden from "./es/garden";
import gate from "./es/gate";
import ghosts from "./es/ghosts";
import golems from "./es/golems";
import labyrinth from "./es/labyrinth";
import lair from "./es/lair";
import loom from "./es/loom";
import marsh from "./es/marsh";
import mine from "./es/mine";
import mountain from "./es/mountain";
import reef from "./es/reef";
import rivers from "./es/rivers";
import serpents from "./es/serpents";
import slimes from "./es/slimes";
import swamp from "./es/swamp";
import temple from "./es/temple";
import trades from "./es/trades";
import wild from "./es/wild";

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
