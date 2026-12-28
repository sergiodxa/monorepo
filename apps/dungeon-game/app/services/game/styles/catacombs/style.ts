/**
 * The groups that wait in the Catacombs and the slabs of bones it lays in its rooms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineStyle } from "../style";

import type { BoneSlabs } from "./bone-slabs";

import { BONE_SLABS, laySlabs } from "./bone-slabs";

/** The style, as the generator of the floors reads it. */
export const CATACOMBS = defineStyle<BoneSlabs>({
	id: "catacombs",
	parties: [
		{ from: 1, species: ["zombie"] },
		{ from: 1, species: ["ghoul"] },
		{ from: 1, species: ["skeleton", "skeleton-mage"] },
		{ from: 1, species: ["crawling-hand", "crawling-hand"] },
		{ from: 2, species: ["zombie", "crawling-hand"] },
		{ from: 2, species: ["ghoul", "ghoul"] },
		{ from: 2, species: ["skeleton", "archer", "skeleton-mage"] },
		{ from: 3, species: ["zombie", "skeleton-mage"] },
		{ from: 3, species: ["ghoul", "crawling-hand", "crawling-hand"] },
		{ from: 3, species: ["zombie", "ghoul"] },
	],
	numbers: BONE_SLABS,
	lay: laySlabs,
});
