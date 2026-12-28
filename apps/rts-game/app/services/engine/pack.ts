/**
 * A game written as data. A pack names its resources, terrains, entities, technologies and factions, and
 * this module checks it against the extensions it asks for, so a mistake is found before a match starts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";
import type { InferOutput } from "remix/data-schema";

import { failure, success } from "@sdxc/result";
import * as s from "remix/data-schema";

import type { AnyExtension, Stock, Text } from "./types";

import { toTicks } from "./math";

/** A text in every language of the game. */
export const TEXT = s.object({ en: s.string(), es: s.string() }, { unknownKeys: "error" });

const STOCK = s.record(s.string(), s.number());

/** A change to the entities of a player: `on` is an id, or `#` and a tag; `path` leads to the value. */
const EFFECT = s.object(
	{
		on: s.string(),
		path: s.string(),
		add: s.optional(s.number()),
		multiply: s.optional(s.number()),
		set: s.optional(s.any()),
	},
	{ unknownKeys: "error" },
);

const TECHNOLOGY = s.object(
	{
		name: TEXT,
		about: TEXT,
		cost: STOCK,
		time: s.number(),
		requires: s.defaulted(s.array(s.string()), (): string[] => []),
		/** The only factions that can research it; all of them when it is missing. */
		factions: s.optional(s.array(s.string())),
		effects: s.defaulted(s.array(EFFECT), (): InferOutput<typeof EFFECT>[] => []),
		/** The entities it turns into others, the ones a side has included. */
		upgrades: s.defaulted(s.record(s.string(), s.string()), (): Record<string, string> => ({})),
	},
	{ unknownKeys: "error" },
);

const FACTION = s.object(
	{
		name: TEXT,
		about: TEXT,
		/** Applied from the start of the match. */
		effects: s.array(EFFECT),
		/** Entities and technologies it can never have. */
		lacks: s.defaulted(s.array(s.string()), (): string[] => []),
	},
	{ unknownKeys: "error" },
);

/** The part of an entity every game shares; the rest of its fields are capabilities. */
const ENTITY = s.object(
	{
		name: TEXT,
		about: s.optional(TEXT),
		look: s.string(),
		tags: s.defaulted(s.array(s.string()), (): string[] => []),
		cost: s.defaulted(STOCK, (): Stock => ({})),
		time: s.defaulted(s.number(), 0),
		requires: s.defaulted(s.array(s.string()), (): string[] => []),
		factions: s.optional(s.array(s.string())),
	},
	{ unknownKeys: "passthrough" },
);

const TERRAIN = s.object(
	{
		/** The layers of movement that cross it. */
		open: s.array(s.string()),
		buildable: s.boolean(),
		/** Its colors: the ground, and the specks over it. */
		colors: s.array(s.string()),
		isLiquid: s.defaulted(s.boolean(), false),
	},
	{ unknownKeys: "error" },
);

const CLUSTER = {
	type: s.string(),
	count: s.number(),
	groups: s.number(),
	/** The terrain it goes on; any that can be built on when missing. */
	on: s.optional(s.string()),
};

/** A large body of one terrain, measured by the side of the map. */
const BODY = s.object(
	{
		terrain: s.string(),
		/** A round one in the middle, or a strip along every side. */
		at: s.enum_(["middle", "rim"]),
		/** Its radius or its width, from 0 to 1 of the side of the map. */
		size: s.number(),
		/** How far from every base, in tiles. */
		clear: s.number(),
	},
	{ unknownKeys: "error" },
);

const MAP_FIELDS = {
	base: s.string(),
	bodies: s.defaulted(s.array(BODY), (): InferOutput<typeof BODY>[] => []),
	/** Rounded stains of another terrain. */
	patches: s.array(
		s.object(
			{
				terrain: s.string(),
				count: s.number(),
				radius: s.number(),
				/** How far from every base, in tiles. */
				clear: s.number(),
			},
			{ unknownKeys: "error" },
		),
	),
	/** What each base finds around it, so every start is equally rich. */
	near: s.array(s.object({ ...CLUSTER, distance: s.number() }, { unknownKeys: "error" })),
	/** What is spread over the rest of the map. */
	wild: s.array(s.object(CLUSTER, { unknownKeys: "error" })),
};

const MAP = s.object(MAP_FIELDS, { unknownKeys: "error" });

/** What a player chooses by name; the fields it leaves out are the ones of `map`. */
const NAMED_MAP = s.object(
	{
		name: TEXT,
		base: s.optional(MAP_FIELDS.base),
		bodies: s.optional(MAP_FIELDS.bodies),
		patches: s.optional(MAP_FIELDS.patches),
		near: s.optional(MAP_FIELDS.near),
		wild: s.optional(MAP_FIELDS.wild),
	},
	{ unknownKeys: "error" },
);

const START = s.array(s.object({ type: s.string(), count: s.number() }, { unknownKeys: "error" }));

/** A way to play, with what each side starts with beyond the usual. */
const MODE = s.object({ name: TEXT, start: START }, { unknownKeys: "error" });

const PLAN_STEP = s.object(
	{
		make: s.optional(s.string()),
		count: s.optional(s.number()),
		research: s.optional(s.string()),
		/** Soldiers to have, of any kind, before it goes on. */
		army: s.optional(s.number()),
	},
	{ unknownKeys: "error" },
);

const COMPUTER = s.object(
	{
		worker: s.string(),
		house: s.string(),
		/** The share of workers for each resource. */
		gather: STOCK,
		/** What it does in order before it only makes soldiers. */
		plan: s.array(PLAN_STEP),
		/** Plans of some factions, in place of the shared one. */
		plans: s.defaulted(
			s.record(s.string(), s.array(PLAN_STEP)),
			(): Record<string, InferOutput<typeof PLAN_STEP>[]> => ({}),
		),
		/** The share of each soldier in its army; the ones its faction lacks are left out. */
		army: s.record(s.string(), s.number()),
		/** The size of the first attack, how much each next one grows, and the earliest second. */
		wave: s.object({ first: s.number(), grow: s.number(), after: s.number() }),
	},
	{ unknownKeys: "error" },
);

const SHOT = s.object(
	{
		shape: s.enum_(["ball", "beam", "dart", "spin"]),
		color: s.string(),
		/** Its length or its width, in tiles. */
		size: s.number(),
		/** How high it goes over the ground halfway, in tiles for each tile of its way. */
		arc: s.number(),
	},
	{ unknownKeys: "error" },
);

const PACK = s.object(
	{
		id: s.string(),
		name: TEXT,
		about: TEXT,
		/** The extensions beyond the ones every match has, by id. */
		extensions: s.defaulted(s.array(s.string()), (): string[] => []),
		resources: s.record(
			s.string(),
			s.object({ name: TEXT, color: s.string(), start: s.number() }, { unknownKeys: "error" }),
		),
		terrains: s.record(s.string(), TERRAIN),
		map: MAP,
		/** The maps a player chooses from, each a change to `map`. */
		maps: s.defaulted(
			s.record(s.string(), NAMED_MAP),
			(): Record<string, InferOutput<typeof NAMED_MAP>> => ({}),
		),
		/** The ways to play a player chooses from. */
		modes: s.defaulted(
			s.record(s.string(), MODE),
			(): Record<string, InferOutput<typeof MODE>> => ({}),
		),
		rules: s.object({ population: s.number() }, { unknownKeys: "error" }),
		start: START,
		entities: s.record(s.string(), ENTITY),
		technologies: s.record(s.string(), TECHNOLOGY),
		factions: s.record(s.string(), FACTION),
		/** How the panel groups what is built, a page for each; one page with everything when empty. */
		buildPages: s.defaulted(
			s.array(
				s.object(
					{ name: TEXT, about: TEXT, entities: s.array(s.string()) },
					{ unknownKeys: "error" },
				),
			),
			(): Array<{ name: Text; about: Text; entities: string[] }> => [],
		),
		computer: COMPUTER,
		/** How each look is drawn. The rules only compare its names. */
		looks: s.record(s.string(), s.any()),
		/** How what flies from a shooter is drawn, by the name its attack gives it. */
		shots: s.defaulted(
			s.record(s.string(), SHOT),
			(): Record<string, InferOutput<typeof SHOT>> => ({}),
		),
		/** The words of the game's own ids, like its classes of damage. */
		terms: s.defaulted(s.record(s.string(), TEXT), (): Record<string, Text> => ({})),
		/** Colors of the page around the map. */
		theme: s.object(
			{ accent: s.string(), panel: s.string(), ink: s.string() },
			{ unknownKeys: "error" },
		),
	},
	{ unknownKeys: "error" },
);

/** An entity as its author writes it: the shared fields, and a capability for each extension it uses. */
export interface EntitySource {
	name: Text;
	about?: Text;
	look: string;
	tags?: string[];
	cost?: Stock;
	time?: number;
	requires?: string[];
	factions?: string[];
	[capability: string]: unknown;
}

/** An effect as its author writes it. */
interface EffectSource {
	on: string;
	path: string;
	add?: number;
	multiply?: number;
	set?: unknown;
}

/** A technology as its author writes it. */
interface TechnologySource {
	name: Text;
	about: Text;
	cost: Stock;
	time: number;
	requires?: string[];
	factions?: string[];
	effects?: EffectSource[];
	upgrades?: Record<string, string>;
}

/** A faction as its author writes it. */
interface FactionSource {
	name: Text;
	about: Text;
	effects: EffectSource[];
	lacks?: string[];
}

/** A step of the computer player's plan. */
type StepSource = { make: string; count: number } | { research: string } | { army: number };

/** Things put on a map together, as their author writes them. */
interface ClusterSource {
	type: string;
	count: number;
	groups: number;
	on?: string;
}

/** A map as its author writes it. */
interface MapSource {
	base: string;
	bodies?: PackData["map"]["bodies"];
	patches: PackData["map"]["patches"];
	near: Array<ClusterSource & { distance: number }>;
	wild: ClusterSource[];
}

/** A pack as its author writes it, defaults left out. */
export interface PackSource {
	id: string;
	name: Text;
	about: Text;
	extensions?: string[];
	resources: PackData["resources"];
	terrains: Record<
		string,
		{ open: string[]; buildable: boolean; colors: string[]; isLiquid?: boolean }
	>;
	map: MapSource;
	maps?: Record<string, Partial<MapSource> & { name: Text }>;
	modes?: PackData["modes"];
	rules: PackData["rules"];
	start: PackData["start"];
	entities: Record<string, EntitySource>;
	technologies: Record<string, TechnologySource>;
	factions: Record<string, FactionSource>;
	buildPages?: PackData["buildPages"];
	computer: Omit<PackData["computer"], "plan" | "plans"> & {
		plan: StepSource[];
		plans?: Record<string, StepSource[]>;
	};
	looks: Record<string, unknown>;
	shots?: PackData["shots"];
	terms?: Record<string, Text>;
	theme: PackData["theme"];
}

/** A pack once checked. */
export type PackData = InferOutput<typeof PACK>;

/** A change a technology or a faction makes. */
export type Effect = InferOutput<typeof EFFECT>;

/** An entity as the pack describes it. */
export type EntityData = InferOutput<typeof ENTITY>;

/** An entity type as one player has it, improvements included. */
export interface EntityType {
	id: string;
	name: Text;
	about: Text | undefined;
	look: string;
	tags: ReadonlySet<string>;
	cost: Stock;
	/** In ticks. */
	time: number;
	requires: ReadonlyArray<string>;
	/** The compiled capability of each extension, by its id. */
	capabilities: Record<string, unknown>;
}

/** Why a pack cannot be played: every mistake found, each with where it is. */
export class PackError extends Error {
	override name = "PackError";

	constructor(readonly problems: ReadonlyArray<string>) {
		super(problems.join("\n"));
	}
}

/** A pack ready to play, with the extensions it uses. */
export class Pack {
	constructor(
		readonly data: PackData,
		readonly extensions: ReadonlyArray<AnyExtension>,
	) {}

	/** The entity types of a side after its faction and its technologies. */
	typesFor(faction: string | null, technologies: ReadonlyArray<string>): Map<string, EntityType> {
		let effects = [
			...(faction === null ? [] : this.data.factions[faction]!.effects),
			...technologies.flatMap((id) => this.data.technologies[id]!.effects),
		];
		return new Map(
			Object.entries(this.data.entities).map(([id, data]) => {
				let changed = improve(id, data, effects);
				return [id, this.#compile(id, changed)];
			}),
		);
	}

	/** The map with an id, or the one of the pack when it has none by that name. */
	mapOf(id: string): PackData["map"] {
		let { name: _, ...changes } = this.data.maps[id] ?? { name: null };
		let given = Object.entries(changes).filter(([, value]) => value !== undefined);
		return { ...this.data.map, ...Object.fromEntries(given) };
	}

	/** What an entity became after some technologies, or its own id. */
	currentOf(id: string, technologies: ReadonlyArray<string>): string {
		let current = id;
		for (let technology of technologies) {
			current = this.data.technologies[technology]!.upgrades[current] ?? current;
		}
		return current;
	}

	/** Whether a faction may ever have an entity or a technology. */
	allows(faction: string, id: string): boolean {
		let { entities, factions, technologies } = this.data;
		let only = entities[id]?.factions ?? technologies[id]?.factions;
		return !factions[faction]!.lacks.includes(id) && (only === undefined || only.includes(faction));
	}

	#compile(id: string, data: EntityData): EntityType {
		let capabilities: Record<string, unknown> = {};
		for (let extension of this.extensions) {
			let raw = (data as Record<string, unknown>)[extension.id];
			if (raw === undefined || extension.rules.schema === undefined) continue;
			let checked = s.parse(extension.rules.schema, raw);
			capabilities[extension.id] = extension.rules.compile?.(checked) ?? checked;
		}
		let { about, cost, look, name, requires, tags, time } = data;
		return {
			id,
			name,
			about,
			look,
			tags: new Set(tags),
			cost,
			time: toTicks(time),
			requires,
			capabilities,
		};
	}
}

/** Whether an effect is about an entity. */
function concerns(effect: Effect, id: string, tags: ReadonlyArray<string>): boolean {
	return effect.on.startsWith("#") ? tags.includes(effect.on.slice(1)) : effect.on === id;
}

/** Applies effects to a copy of an entity, in order. */
function improve(id: string, data: EntityData, effects: ReadonlyArray<Effect>): EntityData {
	let own = effects.filter((effect) => concerns(effect, id, data.tags));
	if (own.length === 0) return data;
	let copy = structuredClone(data);
	for (let effect of own) change(copy as Record<string, unknown>, effect);
	return copy;
}

/** Changes one value of an entity; a tag may cover entities without that value, which stay as they are. */
function change(entity: Record<string, unknown>, effect: Effect): void {
	let steps = effect.path.split(".");
	let last = steps.pop()!;
	let place: Record<string, unknown> = entity;
	for (let [depth, step] of steps.entries()) {
		/** What a capability leaves out starts empty; the capability itself has to be there. */
		if (depth > 0) place[step] ??= {};
		let next = place[step];
		if (typeof next !== "object" || next === null) return;
		place = next as Record<string, unknown>;
	}
	if (effect.set !== undefined) {
		place[last] = effect.set;
		return;
	}
	let value = place[last];
	if (typeof value === "object" && value !== null) {
		let inner = value as Record<string, unknown>;
		for (let key of Object.keys(inner)) inner[key] = adjusted(inner[key], effect);
		return;
	}
	if (value === undefined && effect.add === undefined) return;
	place[last] = adjusted(value ?? 0, effect);
}

/** A number after an effect; anything else as it was. */
function adjusted(value: unknown, { add = 0, multiply = 1 }: Effect): unknown {
	return typeof value === "number" ? value * multiply + add : value;
}

/**
 * Checks a pack: its shape, the capabilities of its entities, and that every id it names exists. The
 * extensions every match has come first, then the ones the pack asks for among `optional`.
 */
export function loadPack(
	source: unknown,
	{
		always,
		optional,
	}: { always: ReadonlyArray<AnyExtension>; optional: ReadonlyArray<AnyExtension> },
): Result<Pack, PackError> {
	let parsed = s.parseSafe(PACK, source);
	if (!parsed.success) {
		let problems = parsed.issues.map(({ message, path = [] }) => {
			let place = path
				.map((step) =>
					String(typeof step === "object" && step !== null && "key" in step ? step.key : step),
				)
				.join(".");
			return place === "" ? message : `${place}: ${message}`;
		});
		return failure(new PackError(problems));
	}
	let data = parsed.value;
	let missing = data.extensions.filter((id) => !optional.some((extension) => extension.id === id));
	if (missing.length > 0)
		return failure(new PackError(missing.map((id) => `extensions: there is no "${id}"`)));
	/** Optional ones go first, so a shield softens a blow before anything else sees it. */
	let extensions = [...optional.filter(({ id }) => data.extensions.includes(id)), ...always];
	let problems = [...capabilityProblems(data, extensions), ...referenceProblems(data)];
	if (problems.length > 0) return failure(new PackError(problems));
	let pack = new Pack(data, extensions);
	let broken = effectProblems(pack);
	return broken.length > 0 ? failure(new PackError(broken)) : success(pack);
}

/** Fields of an entity that are no capability. */
const SHARED_FIELDS = new Set([
	"name",
	"about",
	"look",
	"tags",
	"cost",
	"time",
	"requires",
	"factions",
]);

/**
 * Capabilities no extension of the pack knows, or written in another shape.
 * @yields Each problem, with the field it is in.
 */
function* capabilityProblems(
	data: PackData,
	extensions: ReadonlyArray<AnyExtension>,
): Generator<string> {
	for (let [id, entity] of Object.entries(data.entities)) {
		for (let [field, raw] of Object.entries(entity)) {
			if (SHARED_FIELDS.has(field)) continue;
			let rules = extensions.find((extension) => extension.id === field)?.rules;
			if (rules?.schema === undefined) {
				yield `entities.${id}.${field}: no extension of this pack has this capability`;
				continue;
			}
			let checked = s.parseSafe(rules.schema, raw);
			if (!checked.success) {
				for (let { message } of checked.issues) yield `entities.${id}.${field}: ${message}`;
				continue;
			}
			for (let name of rules.names?.(checked.value) ?? []) {
				if (name in data.entities || name in data.technologies) continue;
				yield `entities.${id}.${field}: there is no "${name}"`;
			}
			for (let name of rules.resources?.(checked.value) ?? []) {
				if (name in data.resources) continue;
				yield `entities.${id}.${field}: there is no resource "${name}"`;
			}
		}
	}
}

/**
 * Ids that lead nowhere.
 * @yields Each problem, with the field it is in.
 */
function* referenceProblems(data: PackData): Generator<string> {
	let { computer, entities, factions, resources, start, technologies, terrains } = data;
	let maps = [data.map, ...Object.values(data.maps)];
	let isKnown = (id: string) => id in entities || id in technologies;
	for (let [id, entity] of Object.entries({ ...entities, ...technologies })) {
		for (let resource of Object.keys(entity.cost)) {
			if (!(resource in resources)) yield `${id}.cost: there is no resource "${resource}"`;
		}
		for (let need of entity.requires)
			if (!isKnown(need)) yield `${id}.requires: there is no "${need}"`;
		for (let faction of entity.factions ?? []) {
			if (!(faction in factions)) yield `${id}.factions: there is no faction "${faction}"`;
		}
	}
	for (let [id, { lacks }] of Object.entries(factions)) {
		for (let lack of lacks) if (!isKnown(lack)) yield `factions.${id}.lacks: there is no "${lack}"`;
	}
	for (let [id, { upgrades }] of Object.entries(technologies)) {
		for (let type of Object.entries(upgrades).flat()) {
			if (!(type in entities)) yield `${id}.upgrades: there is no entity "${type}"`;
		}
	}
	let planted = maps.flatMap(({ near, wild }) => [...(near ?? []), ...(wild ?? [])]);
	let starts = [...start, ...Object.values(data.modes).flatMap((mode) => mode.start)];
	let placed = [...starts, ...planted].map(({ type }) => type);
	for (let type of [...placed, computer.worker, computer.house, ...Object.keys(computer.army)]) {
		if (!(type in entities)) yield `there is no entity "${type}"`;
	}
	yield* pageProblems(data);
	let named = maps.flatMap(({ base, bodies, patches }) => {
		return [base, ...[...(bodies ?? []), ...(patches ?? [])].map((stain) => stain.terrain)];
	});
	for (let terrain of [...named, ...planted.map(({ on }) => on)]) {
		if (terrain !== undefined && !(terrain in terrains))
			yield `map: there is no terrain "${terrain}"`;
	}
	for (let step of [...computer.plan, ...Object.values(computer.plans).flat()]) {
		if (step.army !== undefined) continue;
		let id = step.make ?? step.research ?? "";
		if (!isKnown(id)) yield `computer.plan: there is no "${id}"`;
	}
}

/**
 * Pages of the panel that name nothing, and buildings that no page shows.
 * @yields Each problem, with the page or the building it is about.
 */
function* pageProblems({ buildPages, entities }: PackData): Generator<string> {
	if (buildPages.length === 0) return;
	let shown = new Set(buildPages.flatMap((page) => page.entities));
	for (let id of shown) if (!(id in entities)) yield `buildPages: there is no entity "${id}"`;
	for (let [id, { build }] of Object.entries(entities) as Array<[string, { build?: string[] }]>) {
		for (let made of build ?? []) {
			if (!shown.has(made)) yield `entities.${id}.build: no page of buildPages shows "${made}"`;
		}
	}
}

/** Improvements that leave a capability in a shape its extension rejects, or that change nothing. */
function effectProblems(pack: Pack): string[] {
	let { entities, factions, technologies } = pack.data;
	let sources = [...Object.entries(factions), ...Object.entries(technologies)];
	let problems: string[] = [];
	for (let [source, { effects }] of sources) {
		for (let effect of effects) {
			let touched = Object.entries(entities).filter(([id, { tags }]) => concerns(effect, id, tags));
			let isUseful = touched.some(
				([id, entity]) => JSON.stringify(improve(id, entity, [effect])) !== JSON.stringify(entity),
			);
			if (!isUseful)
				problems.push(`${source}: the effect on ${effect.on} ${effect.path} changes nothing`);
		}
	}
	return [...problems, ...lookGaps(pack)];
}

/** Looks an entity may take, at the start or once a side learned everything, that nobody drew. */
function lookGaps(pack: Pack): string[] {
	let { factions, looks, technologies } = pack.data;
	let kinds = [
		pack.typesFor(null, []),
		...Object.keys(factions).map((faction) => pack.typesFor(faction, Object.keys(technologies))),
	];
	let gaps = new Set<string>();
	for (let { capabilities, id, look } of kinds.flatMap((types) => [...types.values()])) {
		let rules = pack.extensions.map((extension) => extension.rules);
		let asked = rules.find((rule) => rule.looks !== undefined && rule.id in capabilities);
		for (let name of asked?.looks?.(capabilities[asked.id], look) ?? [look]) {
			if (!(name in looks)) gaps.add(`entities.${id}.look: there is no look "${name}"`);
		}
	}
	return [...gaps];
}
