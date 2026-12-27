/**
 * The groups that wait in the City of Bronze and the belts it lays in its rooms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineStyle } from "../style";

import type { Belts } from "./belts";

import { BELT, layBelts } from "./belts";

/** The style, as the generator of the floors reads it. */
export const BRONZE = defineStyle<Belts>({
	id: "bronze",
	parties: [
		{ from: 1, species: ["automaton"] },
		{ from: 1, species: ["bronze-hound", "bronze-hound"] },
		{ from: 1, species: ["bronze-owl"] },
		{ from: 2, species: ["automaton", "imp"] },
		{ from: 2, species: ["bronze-owl", "bronze-hound"] },
		{ from: 3, species: ["bronze-owl", "automaton"] },
		{ from: 3, species: ["bronze-hound", "bronze-hound", "turret"] },
		{ from: 4, species: ["automaton", "automaton"] },
		{ from: 4, species: ["bronze-owl", "bronze-hound", "bronze-hound"] },
		{ from: 5, species: ["automaton", "bronze-hound", "bronze-hound", "bronze-owl"] },
	],
	numbers: BELT,
	lay: layBelts,
});
