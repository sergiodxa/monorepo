/**
 * The shape a restored world must have before its first tick: each top-level field's kind, and
 * every building's own fields. A save is outside data, read back from storage the page does not
 * control, so restoring checks it here and refuses one a tick would crash on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { WorldState } from "./types";

/** Any plain object, whatever its keys. */
const OBJECT = s.object({}, { unknownKeys: "passthrough" });

/** A list of anything; the system that reads it checks its entries. */
const LIST = s.array(s.any());

/** Students of one higher-education programme in one year, on the city's roll or away. */
const HIGHER_COHORT = s.object({
	programme: s.string(),
	from: s.string(),
	year: s.number(),
	students: s.number(),
});

/** An object of plain objects, keyed by id. */
const RECORD = s.record(s.string(), OBJECT);

/** The fields every system reads from a building; the optional ones are checked where read. */
const BUILDING = s.object(
	{
		id: s.string(),
		type: s.string(),
		x: s.number(),
		y: s.number(),
		width: s.number(),
		height: s.number(),
		owner: s.string(),
		status: s.string(),
		network: s.nullable(s.number()),
		connected: s.boolean(),
		service: s.object({ electricity: s.number(), water: s.number() }),
		residents: s.number(),
		workers: s.number(),
	},
	{ unknownKeys: "passthrough" },
);

/**
 * The schema each field of the current shape must satisfy. Typed over every `WorldState` key, so
 * a new field does not compile until it says what kind it is.
 */
const FIELD_SHAPES: { [Field in keyof Required<WorldState>]: s.Schema<unknown, unknown> } = {
	version: s.number(),
	config: OBJECT,
	content: OBJECT,
	time: s.number(),
	nextId: s.number(),
	nextEventSeq: s.number(),
	random: RECORD,
	layers: RECORD,
	roads: s.object({ nodes: RECORD, segments: RECORD }, { unknownKeys: "passthrough" }),
	utilities: RECORD,
	territories: RECORD,
	governance: OBJECT,
	aggregates: RECORD,
	agreements: RECORD,
	chambers: RECORD,
	bills: RECORD,
	opinion: OBJECT,
	governments: RECORD,
	player: s.object({ government: s.string() }, { unknownKeys: "passthrough" }),
	city: OBJECT,
	accounts: RECORD,
	buildings: s.record(s.string(), BUILDING),
	parcels: s.optional(RECORD),
	travel: s.optional(OBJECT),
	waste: s.optional(OBJECT),
	litter: s.optional(OBJECT),
	sanitationGrace: s.optional(s.number()),
	riverBasin: s.optional(
		s.object({
			treated: s.number(),
			works: s.optional(s.object({ from: s.number(), until: s.number(), target: s.number() })),
		}),
	),
	riverDredging: s.optional(
		s.array(s.object({ from: s.number(), to: s.number(), done: s.number() })),
	),
	walls: s.optional(s.record(s.string(), s.number())),
	canals: s.optional(
		s.array(
			s.object({
				id: s.string(),
				tiles: s.array(s.number()),
				mouths: s.number(),
				stillSince: s.optional(s.number()),
			}),
		),
	),
	riverQuality: s.optional(
		s.object({
			bod: s.array(s.number()),
			bed: s.array(s.number()),
			rubbish: s.optional(s.array(s.number())),
		}),
	),
	sanitationOverflow: s.optional(
		s.object({ day: s.number(), buildings: s.record(s.string(), s.number()) }),
	),
	traffic: s.optional(OBJECT),
	developerCredit: s.optional(OBJECT),
	connections: LIST,
	population: RECORD,
	events: LIST,
	ledger: OBJECT,
	populationFlows: OBJECT,
	meter: OBJECT,
	stats: OBJECT,
	history: LIST,
	debt: OBJECT,
	providers: RECORD,
	advances: LIST,
	schools: LIST,
	revenueSharing: LIST,
	weather: OBJECT,
	aquifers: LIST,
	river: OBJECT,
	deposits: LIST,
	floods: LIST,
	neighbourhoods: LIST,
	exportMarket: OBJECT,
	serviceRepute: s.optional(s.object({ school: s.number(), care: s.number() })),
	wageLevel: s.optional(s.number()),
	limits: s.optional(
		s.object({
			territories: s.array(s.string()),
			centre: s.optional(s.object({ x: s.number(), y: s.number() })),
		}),
	),
	higherRoll: s.optional(s.array(HIGHER_COHORT)),
	studyingAway: s.optional(s.array(HIGHER_COHORT)),
	privateRoll: s.optional(s.array(HIGHER_COHORT)),
	privateCampuses: s.optional(
		s.record(
			s.string(),
			s.object({
				shortIntakes: s.number(),
				closing: s.nullable(s.number()),
				closed: s.boolean(),
			}),
		),
	),
	fuel: s.optional(OBJECT),
	transit: s.optional(OBJECT),
};

/**
 * Each field of `state` whose value is the wrong kind, as `field: what is wrong`, with the path to
 * the first bad entry inside it; none for a state in the current shape.
 */
export function malformedFields(state: WorldState): string[] {
	let fields = state as unknown as Record<string, unknown>;
	let found: string[] = [];
	for (let [field, schema] of Object.entries(FIELD_SHAPES)) {
		let parsed = s.parseSafe(schema as s.Schema<unknown, unknown>, fields[field]);
		if (parsed.success) continue;
		let [issue] = parsed.issues;
		let path = (issue?.path ?? []).map((key) => (typeof key === "object" ? key.key : key));
		found.push(`${[field, ...path].join(".")}: ${issue?.message ?? "has the wrong shape"}`);
	}
	return found;
}
