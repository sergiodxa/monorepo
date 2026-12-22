/**
 * A city's opening: the steps that found a developed start, from any command to a ready-made
 * town. Scenarios, experiments and benchmarks all build their starting cities from these steps,
 * so a start is the same city from the same seed wherever it is founded.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { ZoneName } from "./catalog";
import type { Command } from "./commands";
import type { Simulation } from "./engine";
import type { Point, Rect } from "./geometry";
import type { GeneratorId } from "./opening-schema";

import { elevationAt } from "./elevation";
import { rectTiles } from "./geometry";
import {
	buildRoad,
	buildStarterUtilities,
	buildWatersidePump,
	layoutStarterCity,
	starterLayout,
} from "./layouts";
import { GENERATORS } from "./opening-schema";

/** `T` without `K`, for each member of a union in turn. */
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** A command as an opening writes it: the actor defaults to the player's government. */
export type CommandStep = DistributiveOmit<Command, "actor"> & { actor?: string };

/**
 * One step of an opening. Besides any command, a step can lay out a ready-made city (`starter`,
 * the four-block town, or `grid`, a larger zoned street grid), place the starter town's
 * generator and pump, or a pump alone on the nearest water with a street to it. A TypeScript
 * opening may compute a command from the live world.
 */
export type Step =
	| CommandStep
	| { type: "layout"; layout: "starter" | "grid" }
	| { type: "starter-utilities" }
	| { type: "water-pump" }
	| {
			type: "generate";
			generator: GeneratorId;
			version: number;
			columns?: number;
			rows?: number;
			services?: boolean;
	  }
	| { type: "custom"; label: string; command: (sim: Simulation) => Command };

/** A step the engine refused, with the code and message it gave. */
export interface StepRejection {
	step: string;
	code: string;
	message: string;
}

/** Runs every step in order as the player, and returns the refusals; a refused step stops none. */
export function applyOpening(sim: Simulation, steps: ReadonlyArray<Step>): StepRejection[] {
	let rejections: StepRejection[] = [];
	for (let step of steps) runStep(sim, step, (rejection) => rejections.push(rejection));
	return rejections;
}

/** Runs one step as the player, reporting each refusal; the steps after it still run. */
export function runStep(sim: Simulation, step: Step, reject: (rejection: StepRejection) => void) {
	switch (step.type) {
		case "layout": {
			if (step.layout === "grid") {
				for (let rejection of layoutGridCity(sim)) reject(rejection);
				return;
			}
			let laid = layoutStarterCity(sim);
			if (isFailure(laid)) reject(rejection("starter layout", laid.error));
			return;
		}
		case "generate": {
			let current = GENERATORS[step.generator].version;
			if (step.version !== current) {
				let message = `${step.generator} is at version ${current}, not ${step.version}`;
				reject({
					step: `generate ${step.generator}@${step.version}`,
					code: "unknown-version",
					message,
				});
				return;
			}
			let grid = { columns: step.columns ?? 4, rows: step.rows ?? 2, services: step.services };
			for (let refused of layoutGridCity(sim, grid)) reject(refused);
			return;
		}
		case "starter-utilities": {
			let built = buildStarterUtilities(sim);
			if (isFailure(built)) reject(rejection("starter utilities", built.error));
			return;
		}
		case "water-pump": {
			let built = buildWatersidePump(sim);
			if (isFailure(built)) reject(rejection("water pump", built.error));
			return;
		}
		case "custom": {
			let executed = sim.execute(step.command(sim));
			if (isFailure(executed)) reject(rejection(step.label, executed.error));
			return;
		}
		default: {
			let command = { ...step, actor: step.actor ?? sim.player } as Command;
			let executed = sim.execute(command);
			if (isFailure(executed)) reject(rejection(describeCommand({ ...command }), executed.error));
		}
	}
}

/** A command as a short line, such as `set-tax-rate income 0.25`. */
function describeCommand(command: Record<string, unknown>): string {
	let fields = Object.entries(command)
		.filter(([key]) => key !== "type" && key !== "actor")
		.map(([, value]) => (typeof value === "string" ? value : JSON.stringify(value)));
	return [String(command.type), ...fields].join(" ");
}

/** Tiles from one street to the next: a six-tile block and its street. */
export const BLOCK_PITCH = 7;

/** The zone each block gets, in turn along the grid, weighted towards homes. */
const ZONE_CYCLE: ReadonlyArray<ZoneName> = [
	"residential",
	"residential",
	"mixed",
	"commercial",
	"residential",
	"industrial",
];

/**
 * How large a grid to lay out: blocks east of the highway, and block rows each side of it, and
 * whether it is laid out as a town people live in, with its school, clinic and parks.
 */
export interface GridCityOptions {
	columns: number;
	rows: number;
	services?: boolean;
	/** Every this-many-th street each way, counted from the main street, is a four-lane avenue. */
	avenueEvery?: number;
	/** Tiles from one street to the next, its block one tile narrower: seven unless given. */
	blockPitch?: number;
	/**
	 * The column of the grid's westernmost street, for a grid that reaches back west past the
	 * highway's end over the starter's plant sites, so it lays no starter plants; the tile after
	 * the highway's end unless given.
	 */
	west?: number;
}

/**
 * Lays out a grid of `columns` by `rows` blocks on each side of a main street continuing the
 * highway east, zones every block, places two diesel generators beside the highway and a water
 * pump on the nearest water. Streets stop short of water, so the grid fits any seed's river; a refused
 * step is reported and the rest still run, so a run always measures the same city for a seed.
 */
export function layoutGridCity(
	sim: Simulation,
	{
		columns,
		rows,
		services = false,
		avenueEvery = 0,
		blockPitch = BLOCK_PITCH,
		west,
	}: GridCityOptions = { columns: 4, rows: 2 },
): StepRejection[] {
	let rejections: StepRejection[] = [];
	let layout = starterLayout(sim);
	let x = west ?? layout.origin.x + 1;
	let y = layout.origin.y;
	let east = x + columns * blockPitch;
	let north = y - rows * blockPitch;
	let south = y + rows * blockPitch;

	let streets: Array<[Point, Point, string | undefined]> = [];
	let designOf = (line: number) =>
		avenueEvery > 0 && line > 0 && line % avenueEvery === 0 ? "avenue-4" : undefined;
	for (let row = 0; row <= rows; row++) {
		streets.push([
			{ x, y: y - row * blockPitch },
			{ x: east, y: y - row * blockPitch },
			designOf(row),
		]);
		if (row > 0) {
			streets.push([
				{ x, y: y + row * blockPitch },
				{ x: east, y: y + row * blockPitch },
				designOf(row),
			]);
		}
	}
	for (let column = 0; column <= columns; column++) {
		let street = x + column * blockPitch;
		streets.push([{ x: street, y }, { x: street, y: north }, designOf(column)]);
		streets.push([{ x: street, y }, { x: street, y: south }, designOf(column)]);
	}
	for (let [from, to, design] of streets) {
		let built = buildRoad(sim, from, to, design);
		if (isFailure(built))
			rejections.push(rejection(`road ${label(from)}–${label(to)}`, built.error));
	}

	let block = 0;
	let civic = services;
	for (let column = 0; column < columns; column++) {
		for (let row = -rows; row < rows; row++) {
			let zone = ZONE_CYCLE[block++ % ZONE_CYCLE.length] ?? "residential";
			let area = {
				x: x + column * blockPitch + 1,
				y: y + row * blockPitch + 1,
				width: blockPitch - 1,
				height: blockPitch - 1,
			};
			if (civic && zone === "commercial") {
				civic = false;
				placeCivicBlock(sim, area, rejections);
				continue;
			}
			let command: Command = { type: "zone", actor: sim.player, zone, area };
			execute(sim, command, `zone ${zone} at ${label(area)}`, rejections);
			if (services) finishBlock(sim, zone, area, rejections);
		}
	}

	if (west !== undefined) return rejections;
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

/**
 * A town's civic block: a school along its north street, a clinic in its south-east corner and a
 * park in its south-west, each fronting a street, so pupils and patients reach them from day one.
 */
function placeCivicBlock(sim: Simulation, area: Rect, rejections: StepRejection[]) {
	let sites: Array<[string, Point]> = [
		["school", { x: area.x, y: area.y }],
		["clinic", { x: area.x + area.width - 3, y: area.y + area.height - 3 }],
		["park", { x: area.x, y: area.y + area.height - 2 }],
	];
	for (let [building, site] of sites) {
		let command: Command = { type: "place-building", actor: sim.player, building, ...site };
		execute(sim, command, `${building} at ${label(site)}`, rejections);
	}
}

/**
 * Makes every lot of a town's block buildable: a park takes the middle of a block of homes or
 * shops, which no street reaches, and a mixed-use block is graded level, since its three-storey
 * buildings stand only on ground that falls a metre or less.
 */
function finishBlock(sim: Simulation, zone: ZoneName, area: Rect, rejections: StepRejection[]) {
	if (zone === "residential" || zone === "commercial") {
		let site = { x: area.x + 2, y: area.y + 2 };
		let park: Command = { type: "place-building", actor: sim.player, building: "park", ...site };
		execute(sim, park, `park at ${label(site)}`, rejections);
		return;
	}
	if (zone !== "mixed") return;
	let heights = [...rectTiles(area)].map((tile) => elevationAt(sim.world, tile));
	if (Math.max(...heights) - Math.min(...heights) <= 1) return;
	let sorted = heights.sort((a, b) => a - b);
	let elevation = sorted[Math.floor(sorted.length / 2)] ?? 0;
	let grade: Command = { type: "grade", actor: sim.player, area, elevation };
	execute(sim, grade, `grade ${label(area)} to ${elevation} m`, rejections);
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
