/**
 * A developed city laid out through the player's commands: a street grid off the regional
 * highway, every block zoned, power plants beside the highway and a pump on the nearest water. Benchmarks and
 * experiments found the same town from the same seed, and every refused step is reported.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { ZoneName } from "~/app/services/simulation/catalog";
import type { Command } from "~/app/services/simulation/commands";
import type { Simulation } from "~/app/services/simulation/engine";
import type { Point } from "~/app/services/simulation/geometry";

import { buildRoad, buildStarterUtilities, starterLayout } from "~/app/services/simulation/layouts";

/** Tiles from one street to the next: a six-tile block and its street. */
const BLOCK_PITCH = 7;

/** The zone each block gets, in turn along the grid, weighted towards homes. */
const ZONE_CYCLE: ReadonlyArray<ZoneName> = [
	"residential",
	"residential",
	"mixed",
	"commercial",
	"residential",
	"industrial",
];

/** A step of a layout the engine refused, with the code and message it gave. */
export interface StepRejection {
	step: string;
	code: string;
	message: string;
}

/** How large a grid to lay out: blocks east of the highway, and block rows each side of it. */
export interface GridCityOptions {
	columns: number;
	rows: number;
}

/**
 * Lays out a grid of `columns` by `rows` blocks on each side of a main street continuing the
 * highway east, zones every block, places two diesel generators beside the highway and a water
 * pump on the nearest water. Streets stop short of water, so the grid fits any seed's river; a refused
 * step is reported and the rest still run, so a run always measures the same city for a seed.
 */
export function layoutGridCity(
	sim: Simulation,
	{ columns, rows }: GridCityOptions = { columns: 4, rows: 2 },
): StepRejection[] {
	let rejections: StepRejection[] = [];
	let layout = starterLayout(sim);
	let x = layout.origin.x + 1;
	let y = layout.origin.y;
	let east = x + columns * BLOCK_PITCH;
	let north = y - rows * BLOCK_PITCH;
	let south = y + rows * BLOCK_PITCH;

	let streets: Array<[Point, Point]> = [];
	for (let row = 0; row <= rows; row++) {
		streets.push([
			{ x, y: y - row * BLOCK_PITCH },
			{ x: east, y: y - row * BLOCK_PITCH },
		]);
		if (row > 0) {
			streets.push([
				{ x, y: y + row * BLOCK_PITCH },
				{ x: east, y: y + row * BLOCK_PITCH },
			]);
		}
	}
	for (let column = 0; column <= columns; column++) {
		let street = x + column * BLOCK_PITCH;
		streets.push([
			{ x: street, y },
			{ x: street, y: north },
		]);
		streets.push([
			{ x: street, y },
			{ x: street, y: south },
		]);
	}
	for (let [from, to] of streets) {
		let built = buildRoad(sim, from, to);
		if (isFailure(built))
			rejections.push(rejection(`road ${label(from)}–${label(to)}`, built.error));
	}

	let block = 0;
	for (let column = 0; column < columns; column++) {
		for (let row = -rows; row < rows; row++) {
			let zone = ZONE_CYCLE[block++ % ZONE_CYCLE.length] ?? "residential";
			let area = {
				x: x + column * BLOCK_PITCH + 1,
				y: y + row * BLOCK_PITCH + 1,
				width: BLOCK_PITCH - 1,
				height: BLOCK_PITCH - 1,
			};
			let command: Command = { type: "zone", actor: sim.player, zone, area };
			execute(sim, command, `zone ${zone} at ${label(area)}`, rejections);
		}
	}

	let utilities = buildStarterUtilities(sim, layout);
	if (isFailure(utilities)) rejections.push(rejection("starter utilities", utilities.error));
	let site = { x: layout.plantSite.x - 2, y: layout.plantSite.y };
	let generator: Command = {
		type: "place-building",
		actor: sim.player,
		building: "generator",
		...site,
	};
	execute(sim, generator, `generator at ${label(site)}`, rejections);
	return rejections;
}

/** Executes `command`, recording a refusal under `step`. */
function execute(sim: Simulation, command: Command, step: string, rejections: StepRejection[]) {
	let executed = sim.execute(command);
	if (isFailure(executed)) rejections.push(rejection(step, executed.error));
}

/** A refusal as plain data a report can print. */
function rejection(step: string, error: { code: string; message: string }): StepRejection {
	return { step, code: error.code, message: error.message };
}

/** A tile as `x,y`. */
function label(point: Point): string {
	return `${point.x},${point.y}`;
}
