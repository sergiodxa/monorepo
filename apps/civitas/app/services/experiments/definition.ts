/**
 * What an experiment is: a base world and opening script, two or more variants that differ by
 * config changes and commands at set times, and how long to run and how often to sample. A
 * definition is a TypeScript module or a JSON file; a JSON file is checked against a schema.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import * as s from "remix/data-schema";

import type { ZoneName } from "~/app/services/simulation/catalog";
import type { Command } from "~/app/services/simulation/commands";
import type { Simulation } from "~/app/services/simulation/engine";
import type {
	MigrationConfig,
	PriceList,
	TaxRates,
	TickLength,
	WorldConfig,
} from "~/app/services/simulation/types";

import { DAY, HOUR, MONTH, YEAR } from "~/app/services/simulation/calendar";
import { TICK_LENGTHS } from "~/app/services/simulation/types";

/** A stretch of simulated time; the parts add up, so `{ years: 1, months: 6 }` is 18 months. */
export interface Span {
	years?: number;
	months?: number;
	days?: number;
	hours?: number;
}

/** The scenarios a definition can found its world in, by the name a JSON file uses. */
export const SCENARIOS = ["argentina"] as const;

/** One scenario's name. */
export type ScenarioName = (typeof SCENARIOS)[number];

/**
 * Settings a variant may change on a running world: prices, the links to the region, how
 * households weigh a move, and the tick length. The map's size, seed and scale were fixed when the world was generated.
 */
export interface ConfigPatch {
	prices?: Partial<PriceList>;
	connections?: Partial<WorldConfig["connections"]>;
	migration?: Partial<MigrationConfig>;
	minutesPerTick?: TickLength;
}

/** Settings the base world is founded with; anything left out takes the engine's default. */
export interface BaseConfig extends ConfigPatch {
	width?: number;
	height?: number;
	tileSizeMeters?: number;
	elevationStep?: number;
	startingFunds?: number;
	startingInvestment?: number;
}

/** `T` without `K`, for each member of a union in turn. */
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** A command as a definition writes it: the actor defaults to the player's government. */
export type CommandStep = DistributiveOmit<Command, "actor"> & { actor?: string };

/**
 * One step of a script. Besides any command, a step can lay out a ready-made city (`starter`,
 * the four-block town, or `grid`, a larger zoned street grid), place the starter town's
 * generator and pump, or a pump alone on the nearest water with a street to it. A TypeScript definition may compute a command from the live world.
 */
export type Step =
	| CommandStep
	| { type: "layout"; layout: "starter" | "grid" }
	| { type: "starter-utilities" }
	| { type: "water-pump" }
	| { type: "custom"; label: string; command: (sim: Simulation) => Command };

/** What a variant does at one moment, measured from the start every variant shares. */
export interface TimedChange {
	/** @default the start */
	at?: Span;
	/** Applied first, so commands at the same moment already see it. */
	config?: ConfigPatch;
	commands?: Step[];
}

/** One arm of an experiment. */
export interface Variant {
	name: string;
	description?: string;
	changes?: TimedChange[];
}

/** A whole experiment. */
export interface ExperimentDefinition {
	name: string;
	description: string;
	base: {
		/** @default "argentina" */
		scenario?: ScenarioName;
		seed: string;
		config?: BaseConfig;
		/** Run at the founding minute, before the start every variant is cloned from. */
		script?: Step[];
		/** Simulated time to run the base for after its script and before the clone. */
		warmup?: Span;
	};
	variants: Variant[];
	duration: Span;
	sampleEvery: Span;
	/** Moments to print a comparison at besides the end. */
	checkpoints?: Span[];
}

/** Minutes in `span`. */
export function minutes(span: Span = {}): number {
	return (
		(span.years ?? 0) * YEAR +
		(span.months ?? 0) * MONTH +
		(span.days ?? 0) * DAY +
		(span.hours ?? 0) * HOUR
	);
}

/** `minutes` in the largest whole units, such as `2 years`, `1 year 6 months` or `45 days`. */
export function elapsed(minutes: number): string {
	let parts: string[] = [];
	let rest = minutes;
	for (let [unit, size] of [
		["year", YEAR],
		["month", MONTH],
		["day", DAY],
		["hour", HOUR],
	] as const) {
		let count = Math.floor(rest / size);
		rest -= count * size;
		if (count > 0) parts.push(`${count} ${unit}${count === 1 ? "" : "s"}`);
	}
	return parts.length === 0 ? "0 days" : parts.join(" ");
}

/** A count of simulated time, whole or fractional, at or above zero. */
const AMOUNT = s
	.number()
	.refine((value) => Number.isFinite(value) && value >= 0, "A number at or above zero");

/** A span in JSON. */
const SPAN = s.object({
	years: s.optional(AMOUNT),
	months: s.optional(AMOUNT),
	days: s.optional(AMOUNT),
	hours: s.optional(AMOUNT),
});

/** A tile in JSON. */
const POINT = s.object({ x: s.number(), y: s.number() });

/** Prices a JSON definition may set, each a number. */
const PRICES = s.object({
	electricityImport: s.optional(s.number()),
	waterImport: s.optional(s.number()),
	electricityTariff: s.optional(s.number()),
	waterTariff: s.optional(s.number()),
	wage: s.optional(s.number()),
	rentPerSquareMeter: s.optional(s.number()),
	migrantSavings: s.optional(s.number()),
	earthworks: s.optional(s.number()),
	reclamation: s.optional(s.number()),
	road: s.optional(s.number()),
	schoolShortfall: s.optional(s.number()),
	healthcareShortfall: s.optional(s.number()),
	recreationValue: s.optional(s.number()),
});

/** Regional links a JSON definition may set, each a number. */
const CONNECTIONS = s.object({
	electricityImport: s.optional(s.number()),
	waterImport: s.optional(s.number()),
	regionalJobs: s.optional(s.number()),
	industrialMarket: s.optional(s.number()),
	regionalLabor: s.optional(s.number()),
});

/** How households weigh a move, in JSON, each a number. */
const MIGRATION = s.object({
	referenceIncome: s.optional(s.number()),
	elasticity: s.optional(s.number()),
	arrivalShare: s.optional(s.number()),
	departureShare: s.optional(s.number()),
	movingCost: s.optional(s.number()),
	paybackMonths: s.optional(s.number()),
});

/** The settings a variant may patch, in JSON. */
const CONFIG_PATCH = {
	prices: s.optional(PRICES),
	connections: s.optional(CONNECTIONS),
	migration: s.optional(MIGRATION),
	minutesPerTick: s.optional(s.enum_(TICK_LENGTHS)),
};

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

/** A script step in JSON: any command or built-in layout, each told apart by its `type`. */
const STEP = s.variant("type", {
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

/** A timed change in JSON. */
const CHANGE = s.object({
	at: s.optional(SPAN),
	config: s.optional(s.object(CONFIG_PATCH)),
	commands: s.optional(s.array(STEP)),
});

/** A variant in JSON. */
const VARIANT = s.object({
	name: s.string(),
	description: s.optional(s.string()),
	changes: s.optional(s.array(CHANGE)),
});

/** A whole definition in JSON. */
const DEFINITION = s.object({
	name: s.string(),
	description: s.string(),
	base: s.object({
		scenario: s.optional(s.enum_(SCENARIOS)),
		seed: s.string(),
		config: s.optional(
			s.object({
				...CONFIG_PATCH,
				width: s.optional(s.number()),
				height: s.optional(s.number()),
				tileSizeMeters: s.optional(s.number()),
				elevationStep: s.optional(s.number()),
				startingFunds: s.optional(s.number()),
				startingInvestment: s.optional(s.number()),
			}),
		),
		script: s.optional(s.array(STEP)),
		warmup: s.optional(SPAN),
	}),
	variants: s.array(VARIANT),
	duration: SPAN,
	sampleEvery: SPAN,
	checkpoints: s.optional(s.array(SPAN)),
});

/**
 * Checks a definition read from JSON against the schema, then the rules every definition
 * follows; the engine still checks each command when it runs, and reports any it refuses.
 */
export async function parseDefinition(
	input: unknown,
): Promise<Result<ExperimentDefinition, Error>> {
	let parsed = await validate(input as Record<string, unknown>, DEFINITION);
	if (isFailure(parsed)) return parsed;
	return checkDefinition(parsed.data as ExperimentDefinition);
}

/**
 * Checks the rules a definition's types cannot: two or more variants with distinct names, and
 * a duration and sampling interval longer than zero. A TypeScript module is checked with this.
 */
export function checkDefinition(
	definition: ExperimentDefinition,
): Result<ExperimentDefinition, Error> {
	let names = definition.variants.map((variant) => variant.name);
	if (names.length < 2) return failure(new Error("An experiment needs two or more variants"));
	if (new Set(names).size !== names.length) {
		return failure(new Error("Every variant needs its own name"));
	}
	if (minutes(definition.duration) <= 0)
		return failure(new Error("The duration must be above zero"));
	if (minutes(definition.sampleEvery) <= 0) {
		return failure(new Error("The sampling interval must be above zero"));
	}
	return success(definition);
}
