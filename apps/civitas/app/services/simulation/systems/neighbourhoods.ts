/**
 * The neighbourhoods system: at each month's start it names the areas people have come to live
 * or work in and notes which neighbourhoods merged or parted as main roads and water changed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";

import { MONTH } from "../calendar";
import { updateNeighbourhoods } from "../neighbourhoods";

/** Runs in `settle`, after the census, so it counts the month's residents and workers. */
export const neighbourhoods: System = {
	name: "neighbourhoods",
	interval: MONTH,
	owns: ["neighbourhoods"],
	phases: {
		settle({ world }) {
			updateNeighbourhoods(world);
		},
	},
};
