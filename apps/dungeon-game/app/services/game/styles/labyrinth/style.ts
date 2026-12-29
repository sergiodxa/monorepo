/**
 * The groups that wait in the Labyrinth, and the hoof prints and the statues it lays in its rooms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineStyle } from "../style";

import type { Maze } from "./maze";

import { layMaze, MAZE } from "./maze";

/** The style, as the generator of the floors reads it. */
export const LABYRINTH = defineStyle<Maze>({
	id: "labyrinth",
	parties: [
		{ from: 1, species: ["young-bull"] },
		{ from: 1, species: ["gargoyle"] },
		{ from: 1, species: ["bull-devotee"] },
		{ from: 2, species: ["gargoyle", "gargoyle"] },
		{ from: 2, species: ["young-bull", "goblin"] },
		{ from: 2, species: ["young-bull", "young-bull"] },
		{ from: 2, species: ["bull-devotee", "archer"] },
		{ from: 3, species: ["gargoyle", "skeleton", "skeleton"] },
		{ from: 3, species: ["bull-devotee", "young-bull"] },
		{ from: 3, species: ["bull-devotee", "gargoyle", "young-bull"] },
		{ from: 1, species: ["common-minotaur"], after: "caves" },
		{ from: 3, species: ["common-minotaur", "bull-devotee"], after: "caves" },
	],
	numbers: MAZE,
	lay: layMaze,
});
