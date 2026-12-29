/**
 * The groups that wait in the Swamp and the holes of its mud that let bubbles of gas out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineStyle } from "../style";

import type { Vents } from "./bubbles";

import { BUBBLES, layVents } from "./bubbles";

/** The style, as the generator of the floors reads it. */
export const SWAMP = defineStyle<Vents>({
	id: "swamp",
	parties: [
		{ from: 1, species: ["lizardman"] },
		{ from: 1, species: ["fishman"] },
		{ from: 1, species: ["octopus"] },
		{ from: 1, species: ["kappa"] },
		{ from: 2, species: ["fishman", "fishman"] },
		{ from: 2, species: ["lizardman", "octopus"] },
		{ from: 2, species: ["kappa", "jelly"] },
		{ from: 2, species: ["lizardman", "eel"] },
		{ from: 3, species: ["kappa", "octopus"] },
		{ from: 3, species: ["lizardman", "lizardman"] },
		{ from: 3, species: ["fishman", "fishman", "octopus"] },
		{ from: 3, species: ["kappa", "crab"] },
	],
	numbers: BUBBLES,
	lay: layVents,
});
