/**
 * The groups that wait in the Cursed Castle and the chandeliers that hang in its rooms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineStyle } from "../style";

import type { Chandeliers } from "./chandeliers";

import { CHANDELIERS, hangChandeliers } from "./chandeliers";

/** The style, as the generator of the floors reads it. */
export const CASTLE = defineStyle<Chandeliers>({
	id: "castle",
	parties: [
		{ from: 1, species: ["empty-armor"] },
		{ from: 1, species: ["spell-book", "spell-book"] },
		{ from: 1, species: ["vampire"] },
		{ from: 1, species: ["dark-mage"] },
		{ from: 2, species: ["headless-rider"] },
		{ from: 2, species: ["empty-armor", "spell-book"] },
		{ from: 2, species: ["dark-mage", "wisp", "wisp"] },
		{ from: 3, species: ["vampire", "ice-wolf"] },
		{ from: 3, species: ["headless-rider", "spell-book"] },
		{ from: 3, species: ["dark-mage", "empty-armor"] },
	],
	numbers: CHANDELIERS,
	lay: hangChandeliers,
});
