/**
 * The content pack format: a JSON document of building types and scenarios, checked against a
 * schema before anything reads it. Packs are data only, so a pack can add content the engine's
 * mechanics already understand and nothing a player imports ever runs code.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import * as s from "remix/data-schema";

import type {
	BuildingCategory,
	BuildingType,
	Capabilities,
	DensityTier,
	Zone,
} from "~/app/services/simulation/catalog";
import type { Scenario } from "~/app/services/simulation/scenario";
import type { Power } from "~/app/services/simulation/types";

import { OPENING_STEP } from "~/app/services/simulation/opening-schema";

/** The pack format this app reads; older formats are migrated forward when they exist. */
export const PACK_FORMAT = 1;

/** The kinds of content a pack may hold today; each has the mechanic that reads it. */
export const CONTENT_KINDS = ["buildings", "scenarios"] as const;

/** One kind of content. */
export type ContentKind = (typeof CONTENT_KINDS)[number];

/**
 * Kinds the format reserves for mechanics still to come. A pack that sets one is refused, so no
 * pack depends on a schema written before the rules that read it.
 */
export const RESERVED_KINDS = [
	"technologies",
	"eras",
	"policies",
	"resources",
	"industries",
	"patterns",
	"vehicles",
] as const;

/** A building type as a pack holds it. */
export interface BuildingTypeData extends Omit<
	BuildingType,
	"zones" | "requires" | "capabilities"
> {
	zones?: Zone[];
	/** Technology ids new construction of the type needs available. */
	requires?: string[];
	capabilities: Capabilities;
	/** Ids this type was known by before a rename, so old saves still find it. */
	aliases?: string[];
}

/** A scenario as a pack holds it. */
export interface ScenarioData extends Scenario {
	/** Ids this scenario was known by before a rename. */
	aliases?: string[];
}

/** A pack another pack builds on, at a range of its versions. */
export interface PackRequirement {
	id: string;
	/** A caret range (`^1.2.0`), an exact version, or `*` for any. */
	version: string;
}

/** A content pack, after its schema check. */
export interface ContentPack {
	/** Lowercase `a-z0-9-`, unique and never reused. */
	id: string;
	/** Semantic version; a change that alters results bumps at least the minor version. */
	version: string;
	format: typeof PACK_FORMAT;
	name: string;
	requires?: PackRequirement[];
	buildings?: Record<string, BuildingTypeData>;
	scenarios?: Record<string, ScenarioData>;
	/**
	 * Density tiers, lowest first; the last pack in load order that lists them replaces the
	 * whole list, so a pack adds a tier by restating every tier.
	 */
	densities?: DensityTier[];
	/** Field-level changes to entries a required pack defines, by kind and then id. */
	overrides?: Partial<Record<ContentKind, Record<string, Record<string, unknown>>>>;
	/** Labels and colours the page may use for ids it does not know; the engine ignores it. */
	presentation?: Record<string, { label?: string; color?: string }>;
}

/** Why a pack, or a set of packs, was refused. */
export type ContentErrorCode =
	| "invalid-pack"
	| "unsupported-kind"
	| "bad-id"
	| "duplicate-pack"
	| "missing-requirement"
	| "requirement-cycle"
	| "duplicate-entry"
	| "override-without-requirement"
	| "unknown-entry"
	| "override-conflict"
	| "missing-playable"
	| "missing-player"
	| "missing-funder"
	| "unknown-reference"
	| "duplicate-id"
	| "invalid-densities"
	| "invalid-posts";

/** A refused pack or set of packs, with the reason as a code and where it was found. */
export class ContentError extends Error {
	readonly code: ContentErrorCode;
	/** The pack and the path inside it, like `rioplatense: buildings.conventillo.width`. */
	readonly path: string;

	constructor(code: ContentErrorCode, path: string, message: string) {
		super(message);
		this.name = "ContentError";
		this.code = code;
		this.path = path;
	}
}

/** Pack ids and the part of an entry id before a slash. */
const PACK_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** An entry's own name: core's ids predate packs and are camelCase, as saves hold them. */
const ENTRY_NAME = /^[a-z][A-Za-z0-9-]*$/;

/** Semantic versions without build metadata. */
const VERSION = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

/** Every capability the engine reads; a pack naming another is refused. */
const CAPABILITY_KEYS = [
	"housing",
	"dwellings",
	"dwellingArea",
	"jobs",
	"electricityProduction",
	"waterProduction",
	"waterStorage",
	"busBerths",
	"electricityDemand",
	"waterDemand",
	"education",
	"higherEducation",
	"primaryCare",
	"emergencyCare",
	"diagnostics",
	"beds",
	"operations",
	"intensiveCare",
	"careSupplies",
	"recreation",
	"exportsPerWorker",
	"sunlight",
	"cooling",
	"internetProduction",
	"internetDemand",
	"gasProduction",
	"wastewaterTreatment",
	"wastewaterLift",
	"gasDemand",
	"electricityPrice",
	"gasPerKWh",
	"heating",
	"laboratories",
	"computerLabs",
	"workshops",
	"pm25",
	"nox",
	"soundPower",
	"wasteTrucks",
	"wasteFill",
	"wastePerTonne",
	"wasteSorting",
	"wasteDiverted",
	"wasteBurning",
] as const satisfies ReadonlyArray<keyof Capabilities>;

/** Every power a scenario's government may hold. */
const POWERS = [
	"taxation",
	"urban-planning",
	"transportation",
	"infrastructure",
	"education",
	"healthcare",
	"public-spending",
	"foreign-policy",
	"regulation",
	"policing",
	"ports",
	"commuter-rail",
	"urban-services",
] as const satisfies ReadonlyArray<Power>;

/** A count, size or price: a finite number of at least zero. */
const AMOUNT = s.number().refine((value) => value >= 0, "Must be zero or more");

/** A tile count of one or more. */
const SIZE = s
	.number()
	.refine((value) => Number.isInteger(value) && value >= 1, "Must be 1 or more");

/** A building's capabilities, every one optional and none unknown. */
const CAPABILITIES = s.object(
	Object.fromEntries(CAPABILITY_KEYS.map((key) => [key, s.optional(AMOUNT)])),
	{ unknownKeys: "error" },
);

/** What a building's ground must offer. */
const SITE = s.object(
	{
		maxSlope: s.optional(AMOUNT),
		minElevation: s.optional(s.number()),
		maxElevation: s.optional(s.number()),
		coastal: s.optional(s.boolean()),
		waterside: s.optional(s.boolean()),
		load: s.optional(AMOUNT),
	},
	{ unknownKeys: "error" },
);

/** A building type. */
const BUILDING = s.object(
	{
		id: s.string(),
		name: s.string(),
		label: s.string(),
		category: s.enum_([
			"residential",
			"commercial",
			"industrial",
			"mixed",
			"education",
			"health",
			"power",
			"water",
			"park",
			"port",
			"waste",
			"transport",
		] as const satisfies ReadonlyArray<BuildingCategory>),
		width: SIZE,
		height: SIZE,
		constructionCost: AMOUNT,
		constructionDays: AMOUNT,
		monthlyUpkeep: AMOUNT,
		developer: s.enum_(["zone", "government", "firm"] as const),
		zones: s.optional(s.array(s.enum_([1, 2, 3, 4] as const))),
		site: s.optional(SITE),
		requires: s.optional(s.array(s.string())),
		waterSource: s.optional(s.enum_(["well", "intake", "aqueduct"] as const)),
		trunkCostPerMeter: s.optional(AMOUNT),
		outfall: s.optional(s.boolean()),
		odour: s.optional(s.boolean()),
		leaches: s.optional(s.boolean()),
		catchesRubbish: s.optional(s.number()),
		riverCleaning: s.optional(
			s.object({ removes: AMOUNT, reaches: s.number() }, { unknownKeys: "error" }),
		),
		treatment: s.optional(s.object({ bod: AMOUNT, nitrogen: AMOUNT }, { unknownKeys: "error" })),
		expansion: s.optional(s.string()),
		scale: s.optional(s.enum_(["major"] as const)),
		extracts: s.optional(
			s.object({ resource: s.string(), perDay: AMOUNT }, { unknownKeys: "error" }),
		),
		floors: s.optional(SIZE),
		posts: s.optional(s.record(s.string(), AMOUNT)),
		minimumPopulation: s.optional(AMOUNT),
		teaches: s.optional(s.array(s.string())),
		capabilities: CAPABILITIES,
		aliases: s.optional(s.array(s.string())),
	},
	{ unknownKeys: "error" },
);

/** A density tier. */
const DENSITY = s.object(
	{
		id: s.string(),
		maxFloors: s.nullable(SIZE),
		zones: s.array(s.enum_([1, 2, 3, 4] as const)),
		minLocationRent: AMOUNT,
	},
	{ unknownKeys: "error" },
);

/** A territory of a scenario. */
const TERRITORY = s.object(
	{
		id: s.string(),
		kind: s.string(),
		name: s.string(),
		shortName: s.optional(s.string()),
		parent: s.nullable(s.string()),
		playable: s.optional(s.boolean()),
	},
	{ unknownKeys: "error" },
);

/** A government of a scenario. */
const GOVERNMENT = s.object(
	{
		id: s.string(),
		name: s.string(),
		jurisdiction: s.string(),
		powers: s.array(s.enum_(POWERS)),
		taxRates: s.object(
			{
				income: AMOUNT,
				business: AMOUNT,
				property1: AMOUNT,
				property2: AMOUNT,
				property3: AMOUNT,
				property4: AMOUNT,
				property5: AMOUNT,
			},
			{ unknownKeys: "error" },
		),
		levies: s.array(
			s.enum_([
				"income",
				"business",
				"property1",
				"property2",
				"property3",
				"property4",
				"property5",
			] as const),
		),
		members: s.optional(s.array(s.string())),
		funder: s.optional(s.boolean()),
		player: s.optional(s.boolean()),
	},
	{ unknownKeys: "error" },
);

/** A revenue-sharing rule: shares of a collector's pooled taxes, to governments or named pools. */
const SHARING_RULE = s.object(
	{
		id: s.string(),
		collector: s.string(),
		taxes: s.array(
			s.enum_([
				"income",
				"business",
				"property1",
				"property2",
				"property3",
				"property4",
				"property5",
			] as const),
		),
		primary: s.array(s.object({ to: s.string(), share: AMOUNT }, { unknownKeys: "error" })),
		secondary: s.optional(
			s.array(
				s.object(
					{ from: s.string(), to: s.string(), coefficient: AMOUNT },
					{ unknownKeys: "error" },
				),
			),
		),
	},
	{ unknownKeys: "error" },
);

/** A city of a scenario simulated in aggregate, sized from its population. */
const AGGREGATE = s.object(
	{
		territory: s.string(),
		population: s.number(),
		developableLand: s.number(),
		position: s.object({ x: s.number(), y: s.number() }, { unknownKeys: "error" }),
	},
	{ unknownKeys: "error" },
);

/** A chamber and the blocs that hold its seats. */
const CHAMBER = s.object(
	{
		id: s.string(),
		government: s.string(),
		executive: s.string(),
		chair: s.string(),
		blocs: s.array(
			s.object(
				{
					id: s.string(),
					seats: s.number(),
					supportThreshold: s.number(),
					emergencySupport: s.optional(s.boolean()),
					proposes: s.optional(s.enum_(["deficit", "unpopular"] as const)),
				},
				{ unknownKeys: "error" },
			),
		),
		elections: s.optional(
			s.object(
				{
					month: s.number().refine((n) => Number.isInteger(n) && n >= 1 && n <= 12, "A month"),
					everyYears: s.number().refine((n) => Number.isInteger(n) && n >= 1, "Whole years"),
					firstYear: s.number().refine(Number.isInteger, "A year"),
					classes: s.array(s.record(s.string(), s.number())),
					voteWeights: s.record(s.string(), s.number()),
				},
				{ unknownKeys: "error" },
			),
		),
	},
	{ unknownKeys: "error" },
);

/** A scenario. */
const SCENARIO = s.object(
	{
		name: s.string(),
		territories: s.array(TERRITORY),
		governments: s.array(GOVERNMENT),
		revenueSharing: s.array(SHARING_RULE),
		opening: s.optional(s.array(OPENING_STEP)),
		population: s.optional(
			s.array(s.number().refine((n) => Number.isInteger(n) && n >= 0, "A whole count")),
		),
		balances: s.optional(s.record(s.string(), s.number())),
		warmupMonths: s.optional(
			s.number().refine((n) => Number.isInteger(n) && n >= 0 && n <= 1200, "Whole months"),
		),
		policies: s.optional(s.array(s.string())),
		start: s.optional(s.any()),
		aggregates: s.array(AGGREGATE),
		chambers: s.optional(s.array(CHAMBER)),
		aliases: s.optional(s.array(s.string())),
	},
	{ unknownKeys: "error" },
);

/** The pack envelope; reserved kinds are let through here and refused with their own code. */
const PACK = s.object(
	{
		id: s.string(),
		version: s.string(),
		format: s.literal(PACK_FORMAT),
		name: s.string(),
		requires: s.optional(
			s.array(s.object({ id: s.string(), version: s.string() }, { unknownKeys: "error" })),
		),
		buildings: s.optional(s.record(s.string(), BUILDING)),
		scenarios: s.optional(s.record(s.string(), SCENARIO)),
		densities: s.optional(s.array(DENSITY)),
		overrides: s.optional(
			s.object(
				{
					buildings: s.optional(s.record(s.string(), s.record(s.string(), s.any()))),
					scenarios: s.optional(s.record(s.string(), s.record(s.string(), s.any()))),
				},
				{ unknownKeys: "error" },
			),
		),
		presentation: s.optional(
			s.record(
				s.string(),
				s.object({ label: s.optional(s.string()), color: s.optional(s.string()) }),
			),
		),
		...Object.fromEntries(RESERVED_KINDS.map((kind) => [kind, s.optional(s.any())])),
	},
	{ unknownKeys: "error" },
);

/**
 * Checks a parsed JSON value as a content pack: the schema, a reserved kind set before its
 * mechanic exists, the pack's id and version, and every entry id, which a pack other than
 * `core` writes as `<pack id>/<name>` so two packs never collide.
 */
export async function parsePack(input: unknown): Promise<Result<ContentPack, ContentError>> {
	let parsed = await validate(input as Record<string, unknown>, PACK);
	if (isFailure(parsed)) {
		let issue = parsed.error.issues[0];
		let path = (issue?.path ?? []).map((key) => (typeof key === "object" ? key.key : key));
		return refuse("invalid-pack", path.join("."), issue?.message ?? "Not a content pack");
	}
	let pack = parsed.data as ContentPack & Record<string, unknown>;
	for (let kind of RESERVED_KINDS) {
		if (pack[kind] !== undefined) {
			return refuse("unsupported-kind", `${pack.id}: ${kind}`, `No mechanic reads ${kind} yet`);
		}
	}
	return checkIds(pack);
}

/** Checks a pack's id, version and entry ids, for packs built in code as well as parsed ones. */
export function checkIds(pack: ContentPack): Result<ContentPack, ContentError> {
	if (!PACK_ID.test(pack.id)) {
		return refuse("bad-id", pack.id, "A pack id is lowercase letters, digits and dashes");
	}
	if (!VERSION.test(pack.version)) {
		return refuse("bad-id", `${pack.id}: version`, `${pack.version} is not a semantic version`);
	}
	for (let kind of CONTENT_KINDS) {
		for (let [key, entry] of Object.entries(pack[kind] ?? {})) {
			let id = "id" in entry ? entry.id : key;
			if (id !== key) {
				return refuse("bad-id", `${pack.id}: ${kind}.${key}`, `The entry's id is ${id}`);
			}
			if (!ownsId(pack.id, key)) {
				let expected = pack.id === "core" ? "a bare id" : `${pack.id}/<name>`;
				return refuse("bad-id", `${pack.id}: ${kind}.${key}`, `Expected ${expected}`);
			}
		}
	}
	return success(pack);
}

/** Whether `pack` may define `id`: core's ids are bare, every other pack's carry its prefix. */
export function ownsId(pack: string, id: string): boolean {
	if (pack === "core") return ENTRY_NAME.test(id);
	let [prefix, name, ...rest] = id.split("/");
	return prefix === pack && rest.length === 0 && name !== undefined && ENTRY_NAME.test(name);
}

/** A refusal with its code, where it was found and why. */
function refuse<Value>(
	code: ContentErrorCode,
	path: string,
	message: string,
): Result<Value, ContentError> {
	return failure(new ContentError(code, path, message));
}
