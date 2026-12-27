/**
 * The groups that wait in the Sunken Temple and the floodgate it puts in its rooms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineStyle } from "../style";

import type { Basin } from "./basin";

import { FLOOD, layBasin } from "./basin";

/** The style, as the generator of the floors reads it. */
export const TEMPLE = defineStyle<Basin>({
	id: "temple",
	parties: [
		{ from: 1, species: ["mummy"] },
		{ from: 1, species: ["mosaic-guard"] },
		{ from: 1, species: ["tide-priest"] },
		{ from: 2, species: ["mosaic-guard", "mosaic-guard"] },
		{ from: 2, species: ["mummy", "jelly", "jelly"] },
		{ from: 3, species: ["tide-priest", "crab"] },
		{ from: 3, species: ["mosaic-guard", "eel"] },
		{ from: 4, species: ["mummy", "mummy"] },
		{ from: 4, species: ["tide-priest", "drowned"] },
		{ from: 5, species: ["mummy", "mosaic-guard", "tide-priest"] },
	],
	numbers: FLOOD,
	lay: layBasin,
});
