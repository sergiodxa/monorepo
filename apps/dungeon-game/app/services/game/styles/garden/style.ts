/**
 * The groups that wait in the Wild Garden and the briars it lays in its rooms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineStyle } from "../style";

import type { Briars } from "./briars";

import { BRIARS, layBriars } from "./briars";

/** The style, as the generator of the floors reads it. */
export const GARDEN = defineStyle<Briars>({
	id: "garden",
	parties: [
		{ from: 1, species: ["boar"] },
		{ from: 1, species: ["snap-plant"] },
		{ from: 1, species: ["cactus"] },
		{ from: 2, species: ["mandrake"] },
		{ from: 2, species: ["boar", "boar"] },
		{ from: 2, species: ["snap-plant", "wasp", "wasp"] },
		{ from: 2, species: ["cactus", "hunter"] },
		{ from: 3, species: ["mandrake", "boar"] },
		{ from: 3, species: ["snap-plant", "cactus"] },
		{ from: 3, species: ["sprite", "boar"] },
		{ from: 3, species: ["mandrake", "snap-plant", "spider"] },
	],
	numbers: BRIARS,
	lay: layBriars,
});
