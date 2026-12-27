/**
 * The groups that wait in the Frozen Crypt and the clear ice it lays in its rooms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineStyle } from "../style";

import type { Patches } from "./patches";

import { CLEAR_ICE, layIce } from "./ice";
import { isOnPatch } from "./patches";

/** The style, as the generator of the floors reads it. */
export const CRYPT = defineStyle<Patches>({
	id: "crypt",
	parties: [
		{ from: 1, species: ["frozen-knight"] },
		{ from: 1, species: ["haunted-sword", "haunted-sword"] },
		{ from: 1, species: ["banshee"] },
		{ from: 2, species: ["haunted-sword", "haunted-sword", "haunted-sword"] },
		{ from: 2, species: ["frozen-knight", "wisp"] },
		{ from: 3, species: ["banshee", "ice-wolf"] },
		{ from: 3, species: ["frozen-knight", "haunted-sword"] },
		{ from: 4, species: ["frozen-knight", "frost-archer"] },
		{ from: 4, species: ["banshee", "haunted-sword", "haunted-sword"] },
		{ from: 5, species: ["frozen-knight", "haunted-sword", "banshee"] },
	],
	numbers: CLEAR_ICE,
	lay: layIce,
	changes: (laid, at) => (isOnPatch(laid, at) ? { slide: CLEAR_ICE.slide } : null),
});
