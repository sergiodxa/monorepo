/**
 * Example experiment: the starter town powered by a diesel generator against a solar farm, each
 * beside the highway, with the region's grid still available to both. The generator costs less
 * to build and more to run, and produces more; the run shows how those trade over 20 years.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Command } from "~/app/services/simulation/commands";
import type { Simulation } from "~/app/services/simulation/engine";

import { starterLayout } from "~/app/services/simulation/layouts";

import type { ExperimentDefinition } from "../definition";

/** A government building for the player, `dx`, `dy` tiles from the starter layout's plant lot. */
function onPlantLot(building: string, dx = 0, dy = 0) {
	return (sim: Simulation): Command => {
		let site = starterLayout(sim).plantSite;
		return {
			type: "place-building",
			actor: sim.player,
			building,
			x: site.x + dx,
			y: site.y + dy,
		};
	};
}

/** Twenty years of the starter town, sampled monthly, compared every five years. */
export default {
	name: "solar-vs-diesel",
	description: "The starter town's power from a diesel generator against a solar farm",
	base: {
		seed: "civitas",
		script: [{ type: "layout", layout: "starter" }, { type: "water-pump" }],
	},
	variants: [
		{
			name: "diesel",
			description: "A 400 kW diesel generator on the plant lot north of the highway",
			changes: [
				{
					commands: [
						{ type: "custom", label: "diesel generator", command: onPlantLot("generator") },
					],
				},
			],
		},
		{
			name: "solar",
			description: "A 300 kW solar farm over the plant lot, its 4×4 footprint on the highway",
			changes: [
				{
					commands: [{ type: "custom", label: "solar farm", command: onPlantLot("solar", -2, -2) }],
				},
			],
		},
	],
	duration: { years: 20 },
	sampleEvery: { months: 1 },
	checkpoints: [{ years: 5 }, { years: 10 }, { years: 15 }],
} satisfies ExperimentDefinition;
