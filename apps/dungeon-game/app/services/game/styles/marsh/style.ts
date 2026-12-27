/**
 * The groups that wait in the Mushroom Marsh and the puffballs that grow in its rooms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineStyle } from "../style";

import type { Puffs } from "./puffs";

import { growPuffs, PUFFS } from "./puffs";

/** The style, as the generator of the floors reads it. */
export const MARSH = defineStyle<Puffs>({
	id: "marsh",
	parties: [
		{ from: 1, species: ["burst-cap", "burst-cap"] },
		{ from: 1, species: ["toad"] },
		{ from: 1, species: ["marsh-witch"] },
		{ from: 2, species: ["burst-cap", "burst-cap", "burst-cap"] },
		{ from: 2, species: ["burst-cap", "burst-cap", "hunter"] },
		{ from: 3, species: ["toad", "wasp", "wasp"] },
		{ from: 3, species: ["marsh-witch", "toad"] },
		{ from: 4, species: ["toad", "burst-cap", "burst-cap"] },
		{ from: 4, species: ["marsh-witch", "treant"] },
		{ from: 5, species: ["toad", "toad"] },
		{ from: 5, species: ["marsh-witch", "toad", "burst-cap"] },
	],
	numbers: PUFFS,
	lay: growPuffs,
});
