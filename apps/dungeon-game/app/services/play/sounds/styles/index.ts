/**
 * The sounds of every style, in one list. Each new name goes at the end of its own file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { aerie } from "./aerie";
import { bronze } from "./bronze";
import { burrow } from "./burrow";
import { castle } from "./castle";
import { catacombs } from "./catacombs";
import { caves } from "./caves";
import { crypt } from "./crypt";
import { dragons } from "./dragons";
import { elementals } from "./elementals";
import { fortress } from "./fortress";
import { garden } from "./garden";
import { gate } from "./gate";
import { ghosts } from "./ghosts";
import { golems } from "./golems";
import { labyrinth } from "./labyrinth";
import { lair } from "./lair";
import { loom } from "./loom";
import { marsh } from "./marsh";
import { mine } from "./mine";
import { mountain } from "./mountain";
import { reef } from "./reef";
import { rivers } from "./rivers";
import { serpents } from "./serpents";
import { slimes } from "./slimes";
import { swamp } from "./swamp";
import { temple } from "./temple";
import { trades } from "./trades";
import { wild } from "./wild";

/** The recipes, each given the number of its variant to shift by. */
export const styles = {
	...mine,
	...labyrinth,
	...marsh,
	...loom,
	...temple,
	...reef,
	...rivers,
	...bronze,
	...crypt,
	...lair,
	...mountain,
	...castle,
	...gate,
	...fortress,
	...serpents,
	...swamp,
	...aerie,
	...garden,
	...catacombs,
	...burrow,
	...dragons,
	...caves,
	...wild,
	...slimes,
	...elementals,
	...golems,
	...ghosts,
	...trades,
};
