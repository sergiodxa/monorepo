/**
 * The groups that wait in the Harpies' Nest and the lanes the wind takes in its rooms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineStyle } from "../style";

import type { Lane } from "./gusts";

import { GUSTS, layLane } from "./gusts";

/** The style, as the generator of the floors reads it. */
export const AERIE = defineStyle<Lane>({
	id: "aerie",
	parties: [
		{ from: 1, species: ["harpy"] },
		{ from: 1, species: ["griffin"] },
		{ from: 1, species: ["feathered-bear"] },
		{ from: 2, species: ["harpy", "harpy"] },
		{ from: 2, species: ["harpy", "treant"] },
		{ from: 2, species: ["griffin", "wasp", "wasp"] },
		{ from: 2, species: ["feathered-bear", "hunter"] },
		{ from: 3, species: ["griffin", "harpy"] },
		{ from: 3, species: ["feathered-bear", "harpy"] },
		{ from: 3, species: ["harpy", "harpy", "sprite"] },
		{ from: 3, species: ["griffin", "spider", "spider"] },
	],
	numbers: GUSTS,
	lay: layLane,
});
