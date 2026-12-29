/**
 * The groups that wait in the Oni Mountain and the war drums that stand in its rooms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineStyle } from "../style";

import type { Drums } from "./war-drum";

import { DRUMS, standDrum } from "./war-drum";

/** The style, as the generator of the floors reads it. */
export const MOUNTAIN = defineStyle<Drums>({
	id: "mountain",
	parties: [
		{ from: 1, species: ["oni"] },
		{ from: 1, species: ["werewolf"] },
		{ from: 1, species: ["two-tailed-cat"] },
		{ from: 1, species: ["wendigo"] },
		{ from: 2, species: ["troll"] },
		{ from: 2, species: ["two-tailed-cat", "wisp", "wisp"] },
		{ from: 2, species: ["werewolf", "ice-wolf"] },
		{ from: 3, species: ["oni", "two-tailed-cat"] },
		{ from: 3, species: ["troll", "frost-archer"] },
		{ from: 3, species: ["werewolf", "wendigo"] },
	],
	numbers: DRUMS,
	lay: standDrum,
});
