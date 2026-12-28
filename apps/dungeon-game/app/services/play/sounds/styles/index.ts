/**
 * The sounds of every style, in one list. Each new name goes at the end of its own file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { bronze } from "./bronze";
import { caves } from "./caves";
import { crypt } from "./crypt";
import { labyrinth } from "./labyrinth";
import { lair } from "./lair";
import { loom } from "./loom";
import { marsh } from "./marsh";
import { mine } from "./mine";
import { reef } from "./reef";
import { rivers } from "./rivers";
import { temple } from "./temple";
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
	...caves,
	...wild,
};
