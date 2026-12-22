/**
 * A city's opening: the steps that found a developed start, from any command to a ready-made
 * town. Scenarios, experiments and benchmarks all build their starting cities from these steps,
 * so a start is the same city from the same seed wherever it is founded.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import * as s from "remix/data-schema";

import type { ZoneName } from "./catalog";
import type { Command } from "./commands";
import type { Simulation } from "./engine";
import type { Point } from "./geometry";
import type { TaxRates } from "./types";

import {
	buildRoad,
	buildStarterUtilities,
	buildWatersidePump,
	layoutStarterCity,
	starterLayout,
} from "./layouts";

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
	| { type: "custom"; label: string; command: (sim: Simulation) => Command };

/** A tile in JSON. */
const POINT = s.object({ x: s.number(), y: s.number() });

/** The zone names a `zone` command accepts. */
const ZONE_NAMES = [
	"none",
	"residential",
	"commercial",
	"industrial",
	"mixed",
] as const satisfies ReadonlyArray<ZoneName>;

/** The taxes a `set-tax-rate` command accepts. */
const TAX_NAMES = ["income", "business"] as const satisfies ReadonlyArray<keyof TaxRates>;

/** An opening step in JSON: any command or built-in layout, each told apart by its `type`. */
export const OPENING_STEP = s.variant("type", {
	"place-building": s.object({
		type: s.literal("place-building"),
		actor: s.optional(s.string()),
		building: s.string(),
		x: s.number(),
		y: s.number(),
	}),
	"build-road": s.object({
		type: s.literal("build-road"),
		actor: s.optional(s.string()),
		from: POINT,
		to: POINT,
		design: s.optional(s.string()),
	}),
	zone: s.object({
		type: s.literal("zone"),
		actor: s.optional(s.string()),
		zone: s.enum_(ZONE_NAMES),
		area: s.object({ x: s.number(), y: s.number(), width: s.number(), height: s.number() }),
	}),
	demolish: s.object({
		type: s.literal("demolish"),
		actor: s.optional(s.string()),
		x: s.number(),
		y: s.number(),
	}),
	"set-tax-rate": s.object({
		type: s.literal("set-tax-rate"),
		actor: s.optional(s.string()),
		tax: s.enum_(TAX_NAMES),
		rate: s.number(),
	}),
	layout: s.object({ type: s.literal("layout"), layout: s.enum_(["starter", "grid"] as const) }),
	"starter-utilities": s.object({ type: s.literal("starter-utilities") }),
	"water-pump": s.object({ type: s.literal("water-pump") }),
});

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
