/**
 * The JSON shape of opening steps and the table of generators they may name. It depends on
 * nothing in the engine, so content packs and experiment files validate steps with it while the
 * engine is still loading.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { ZoneName } from "./catalog";
import type { TaxRates } from "./types";

/**
 * Generators: engine code that lays out part of an opening from parameters, so a pack names a
 * generator and passes data. Each has a version, bumped whenever its output for the same seed
 * and parameters changes; a step that names another version is refused rather than reinterpreted.
 */
export const GENERATORS = {
	/** A zoned street grid off the highway with its power plants and a waterside pump. */
	"grid-town": { version: 1 },
} as const;

/** A generator's id. */
export type GeneratorId = keyof typeof GENERATORS;

/** Every generator's id, as a JSON step may name one. */
const GENERATOR_IDS = ["grid-town"] as const satisfies ReadonlyArray<GeneratorId>;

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
const TAX_NAMES = [
	"income",
	"business",
	"property1",
	"property2",
	"property3",
	"property4",
	"property5",
	"property",
] as const satisfies ReadonlyArray<keyof TaxRates | "property">;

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
	generate: s.object({
		type: s.literal("generate"),
		generator: s.enum_(GENERATOR_IDS),
		version: s.number(),
		columns: s.optional(s.number().refine((n) => Number.isInteger(n) && n >= 1 && n <= 32)),
		rows: s.optional(s.number().refine((n) => Number.isInteger(n) && n >= 1 && n <= 32)),
		services: s.optional(s.boolean()),
	}),
});
