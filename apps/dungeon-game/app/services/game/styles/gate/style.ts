/**
 * The groups that wait in the Gate of Demons and the glyphs carved in its floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineStyle } from "../style";

import type { Glyphs } from "./glyphs";

import { GLYPHS, layGlyphs } from "./glyphs";

/** The style, as the generator of the floors reads it. */
export const GATE = defineStyle<Glyphs>({
	id: "gate",
	parties: [
		{ from: 1, species: ["live-bomb"] },
		{ from: 1, species: ["succubus"] },
		{ from: 1, species: ["cerberus"] },
		{ from: 1, species: ["greater-demon"] },
		{ from: 2, species: ["live-bomb", "live-bomb", "imp"] },
		{ from: 2, species: ["succubus", "imp"] },
		{ from: 2, species: ["greater-demon", "live-bomb"] },
		{ from: 3, species: ["cerberus", "live-bomb"] },
		{ from: 3, species: ["succubus", "salamander"] },
		{ from: 3, species: ["greater-demon", "succubus"] },
	],
	numbers: GLYPHS,
	lay: layGlyphs,
});
