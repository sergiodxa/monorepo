/**
 * The groups that wait in the Orc Fortress and the braziers that light its rooms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineStyle } from "../style";

import type { Braziers } from "./braziers";

import { BRAZIERS, layBraziers } from "./braziers";

/** The style, as the generator of the floors reads it. */
export const FORTRESS = defineStyle<Braziers>({
	id: "fortress",
	parties: [
		{ from: 1, species: ["orc"] },
		{ from: 1, species: ["orc-crossbow"] },
		{ from: 1, species: ["common-cyclops"] },
		{ from: 1, species: ["ogre"] },
		{ from: 2, species: ["orc", "orc-crossbow"] },
		{ from: 2, species: ["ogre", "imp"] },
		{ from: 2, species: ["orc", "orc"] },
		{ from: 3, species: ["common-cyclops", "orc"] },
		{ from: 3, species: ["ogre", "orc-crossbow"] },
		{ from: 3, species: ["orc", "orc", "smith-shade"] },
	],
	numbers: BRAZIERS,
	lay: layBraziers,
});
