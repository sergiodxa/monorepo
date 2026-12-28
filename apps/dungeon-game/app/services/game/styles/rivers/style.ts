/**
 * The groups that wait in the Rivers of Lava and the cracks it opens in its rooms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineStyle } from "../style";

import type { Cracks } from "./jets";

import { JET, layCracks } from "./jets";

/** The style, as the generator of the floors reads it. */
export const RIVERS = defineStyle<Cracks>({
	id: "rivers",
	parties: [
		{ from: 1, species: ["magma-snail"] },
		{ from: 1, species: ["ash-bird"] },
		{ from: 1, species: ["lava-snake"] },
		{ from: 2, species: ["ash-bird", "ash-bird"] },
		{ from: 2, species: ["magma-snail", "imp"] },
		{ from: 2, species: ["lava-snake", "lava-snake"] },
		{ from: 2, species: ["salamander", "ash-bird"] },
		{ from: 3, species: ["magma-snail", "ash-bird"] },
		{ from: 3, species: ["lava-snake", "imp", "imp"] },
		{ from: 3, species: ["magma-snail", "ash-bird", "lava-snake"] },
	],
	numbers: JET,
	lay: layCracks,
});
