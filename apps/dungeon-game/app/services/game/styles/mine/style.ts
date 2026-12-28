/**
 * The groups that wait in the Abandoned Mine and the rails it lays in its rooms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineStyle } from "../style";

import type { Rails } from "./rails";

import { CART, layRails } from "./rails";

/** The style, as the generator of the floors reads it. */
export const MINE = defineStyle<Rails>({
	id: "mine",
	parties: [
		{ from: 1, species: ["rock-worm"] },
		{ from: 1, species: ["muki"] },
		{ from: 1, species: ["ghost-miner"] },
		{ from: 1, species: ["orc"] },
		{ from: 2, species: ["rock-worm", "rock-worm"] },
		{ from: 2, species: ["muki", "skeleton"] },
		{ from: 2, species: ["troll"] },
		{ from: 3, species: ["ghost-miner", "ghost-miner"] },
		{ from: 3, species: ["orc", "goblin-archer"] },
		{ from: 3, species: ["rock-worm", "goblin-archer"] },
		{ from: 4, species: ["guard", "muki"] },
		{ from: 4, species: ["orc", "orc"] },
		{ from: 4, species: ["ghost-miner", "bat", "bat"] },
		{ from: 5, species: ["troll", "muki"] },
		{ from: 5, species: ["rock-worm", "muki", "ghost-miner"] },
	],
	numbers: CART,
	lay: layRails,
});
