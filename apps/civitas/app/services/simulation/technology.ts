/**
 * Technologies and eras as content. An era table turns a calendar year into the technologies
 * available for new construction; a new building records the ones it was built with, and their
 * effects multiply its type's figures, so standing buildings keep their generation's numbers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ContentSet } from "~/app/services/content/load";

import { coreContent } from "~/app/services/content/core";

import type { BuildingCategory, BuildingType, Capabilities } from "./catalog";
import type { GameSettings } from "./settings";

import { YEAR } from "./calendar";
import { BUILDING_TYPES } from "./catalog";

/** The figures of a building type a technology may scale. */
export type TechnologyField = keyof Capabilities | "constructionCost" | "monthlyUpkeep";

/** One multiplicative change a technology makes to the types it targets. */
export interface TechnologyEffect {
	/** A category, or one type id; an effect with both matches either. */
	target: { category?: BuildingCategory; type?: string };
	field: TechnologyField;
	factor: number;
}

/**
 * A technology, keyed by a stable id saves refer to. An `enabling` technology is one a building
 * type requires; an `improving` one is required by no type and scales every new building its
 * effects target while it is available.
 */
export interface Technology {
	id: string;
	name: string;
	kind: "enabling" | "improving";
	effects: ReadonlyArray<TechnologyEffect>;
	/** Share of the new construction cost a renovation to this technology costs. */
	renovationShare: number;
}

/** A named step of history: what becomes available, and what stops, when it begins. */
export interface Era {
	id: string;
	name: string;
	introduces: ReadonlyArray<string>;
	/** Technologies new construction may no longer use once the era begins. */
	retires: ReadonlyArray<string>;
}

/** When an era begins, in calendar years; a scenario lists these in order. */
export interface EraTableEntry {
	era: string;
	from: number;
}

/** A type's figures once its recorded technologies apply. */
export interface TechnologyFigures {
	capabilities: Capabilities;
	constructionCost: number;
	monthlyUpkeep: number;
}

/**
 * Capabilities that count whole people, places or homes: a factor on them rounds down, so a
 * building never holds a fraction of a resident.
 */
const WHOLE_CAPABILITIES: ReadonlySet<keyof Capabilities> = new Set<keyof Capabilities>([
	"housing",
	"dwellings",
	"jobs",
	"education",
]);

/** Every shipped technology. Factors are first estimates, to be calibrated by experiments. */
export const TECHNOLOGIES: Readonly<Record<string, Technology>> = {
	"diesel-generation": {
		id: "diesel-generation",
		name: "Diesel generation",
		kind: "enabling",
		effects: [],
		renovationShare: 0.25,
	},
	"crystalline-pv": {
		id: "crystalline-pv",
		name: "Crystalline solar panels",
		kind: "enabling",
		effects: [],
		renovationShare: 0.3,
	},
	"fixed-speed-pumping": {
		id: "fixed-speed-pumping",
		name: "Fixed-speed pumping",
		kind: "enabling",
		effects: [],
		renovationShare: 0.25,
	},
	"variable-speed-drives": {
		id: "variable-speed-drives",
		name: "Variable-speed drives",
		kind: "improving",
		effects: [{ target: { type: "waterPump" }, field: "electricityDemand", factor: 0.7 }],
		renovationShare: 0.15,
	},
	"tracking-bifacial-pv": {
		id: "tracking-bifacial-pv",
		name: "Tracking bifacial solar",
		kind: "improving",
		effects: [
			{ target: { type: "solar" }, field: "electricityProduction", factor: 1.2 },
			{ target: { type: "solar" }, field: "constructionCost", factor: 1.1 },
			{ target: { type: "solarPark" }, field: "electricityProduction", factor: 1.25 },
			{ target: { type: "solarPark" }, field: "constructionCost", factor: 1.1 },
		],
		renovationShare: 0.35,
	},
	"efficient-appliances": {
		id: "efficient-appliances",
		name: "Efficient appliances",
		kind: "improving",
		effects: [
			{ target: { category: "residential" }, field: "electricityDemand", factor: 0.85 },
			{ target: { category: "mixed" }, field: "electricityDemand", factor: 0.85 },
		],
		renovationShare: 0.05,
	},
	"lithium-ion-storage": {
		id: "lithium-ion-storage",
		name: "Lithium-ion storage",
		kind: "enabling",
		effects: [],
		renovationShare: 0.4,
	},
	"regional-interconnection": {
		id: "regional-interconnection",
		name: "Regional interconnection",
		kind: "enabling",
		effects: [],
		renovationShare: 0.1,
	},
	"long-duration-storage": {
		id: "long-duration-storage",
		name: "Long-duration storage",
		kind: "enabling",
		effects: [],
		renovationShare: 0.4,
	},
};

/** Every shipped era. */
export const ERAS: Readonly<Record<string, Era>> = {
	present: {
		id: "present",
		name: "Present",
		introduces: [
			"diesel-generation",
			"crystalline-pv",
			"fixed-speed-pumping",
			"variable-speed-drives",
		],
		retires: [],
	},
	near: {
		id: "near",
		name: "Near future",
		introduces: [
			"tracking-bifacial-pv",
			"efficient-appliances",
			"lithium-ion-storage",
			"regional-interconnection",
		],
		retires: [],
	},
	late: {
		id: "late",
		name: "Late future",
		introduces: ["long-duration-storage"],
		retires: ["diesel-generation"],
	},
};

/** When each shipped era begins in the Buenos Aires scenario. */
export const BUENOS_AIRES_ERA_TABLE: ReadonlyArray<EraTableEntry> = [
	{ era: "present", from: 2015 },
	{ era: "near", from: 2030 },
	{ era: "late", from: 2045 },
];

/**
 * The technologies available for new construction in `year`: each begun era, in table order,
 * adds what it introduces and removes what it retires. With `retire` off, nothing is removed.
 * Sorted by id, so callers record and compare them in one order.
 */
export function availableTechnologies(
	table: ReadonlyArray<EraTableEntry>,
	year: number,
	options: { retire?: boolean; eras?: Readonly<Record<string, Era>> } = {},
): string[] {
	let eras = options.eras ?? ERAS;
	let available = new Set<string>();
	for (let entry of table) {
		if (entry.from > year) continue;
		let era = eras[entry.era];
		if (era === undefined) continue;
		for (let id of era.introduces) available.add(id);
		if (options.retire !== false) for (let id of era.retires) available.delete(id);
	}
	return [...available].sort();
}

/** Whether new construction of `type` may start with `available` technologies. */
export function isBuildable(type: BuildingType, available: ReadonlyArray<string>): boolean {
	return (type.requires ?? []).every((id) => available.includes(id));
}

/** Whether an effect's target names this type or its category. */
function targets(effect: TechnologyEffect, type: BuildingType): boolean {
	return effect.target.type === type.id || effect.target.category === type.category;
}

/**
 * What a building of `type` records when its construction starts: the technologies the type
 * requires and every available improving technology with an effect on it, sorted by id.
 */
export function technologiesFor(
	type: BuildingType,
	available: ReadonlyArray<string>,
	technologies: Readonly<Record<string, Technology>> = TECHNOLOGIES,
): string[] {
	let recorded = new Set(type.requires ?? []);
	for (let id of available) {
		let technology = technologies[id];
		if (technology?.kind !== "improving") continue;
		if (technology.effects.some((effect) => targets(effect, type))) recorded.add(id);
	}
	return [...recorded].sort();
}

/**
 * A type's figures with `recorded` technologies applied: each effect that targets the type
 * multiplies its field, in id order. Whole counts round down; the type itself is unchanged.
 */
export function applyTechnologies(
	type: BuildingType,
	recorded: ReadonlyArray<string>,
	technologies: Readonly<Record<string, Technology>> = TECHNOLOGIES,
): TechnologyFigures {
	let capabilities: Capabilities = { ...type.capabilities };
	let constructionCost = type.constructionCost;
	let monthlyUpkeep = type.monthlyUpkeep;
	for (let id of [...recorded].sort()) {
		for (let effect of technologies[id]?.effects ?? []) {
			if (!targets(effect, type)) continue;
			if (effect.field === "constructionCost") constructionCost *= effect.factor;
			else if (effect.field === "monthlyUpkeep") monthlyUpkeep *= effect.factor;
			else {
				let value = capabilities[effect.field];
				if (value === undefined) continue;
				let scaled = value * effect.factor;
				capabilities[effect.field] = WHOLE_CAPABILITIES.has(effect.field)
					? Math.floor(scaled)
					: scaled;
			}
		}
	}
	return { capabilities, constructionCost, monthlyUpkeep };
}

/**
 * Every reference in the content that names nothing: unknown eras in the table, technologies
 * eras or types name, and types that require an improving technology. Empty for valid content.
 */
export function catalogProblems(
	content: {
		eraTable?: ReadonlyArray<EraTableEntry>;
		eras?: Readonly<Record<string, Era>>;
		technologies?: Readonly<Record<string, Technology>>;
		types?: Readonly<Record<string, BuildingType>>;
	} = {},
): string[] {
	let eraTable = content.eraTable ?? BUENOS_AIRES_ERA_TABLE;
	let eras = content.eras ?? ERAS;
	let technologies = content.technologies ?? TECHNOLOGIES;
	let types = content.types ?? BUILDING_TYPES;
	let problems: string[] = [];
	for (let entry of eraTable) {
		if (eras[entry.era] === undefined) problems.push(`era table names unknown era ${entry.era}`);
	}
	for (let era of Object.values(eras)) {
		for (let id of [...era.introduces, ...era.retires]) {
			if (technologies[id] === undefined)
				problems.push(`era ${era.id} names unknown technology ${id}`);
		}
	}
	for (let technology of Object.values(technologies)) {
		for (let effect of technology.effects) {
			if (effect.target.type !== undefined && types[effect.target.type] === undefined) {
				problems.push(`technology ${technology.id} targets unknown type ${effect.target.type}`);
			}
		}
	}
	for (let type of Object.values(types)) {
		for (let id of type.requires ?? []) {
			if (technologies[id] === undefined) {
				problems.push(`type ${type.id} requires unknown technology ${id}`);
			} else if (technologies[id]?.kind !== "enabling") {
				problems.push(`type ${type.id} requires improving technology ${id}`);
			}
		}
	}
	return problems;
}

/**
 * Figures per content set, then per type and technology set, computed once: a content set is
 * frozen, so a world's figures never change during a run.
 */
const FIGURES_BY_CONTENT = new WeakMap<ContentSet, Map<string, TechnologyFigures>>();

/**
 * The same figures found by the technology list a building holds, then its type. A building's
 * list is replaced whole when it renovates, so a list's figures hold for as long as it exists.
 */
const FIGURES_BY_LIST = new WeakMap<
	ContentSet,
	WeakMap<ReadonlyArray<string>, Map<string, TechnologyFigures>>
>();

/**
 * A standing building's figures: its type's, scaled by the technologies it was built with, so
 * every system reads the same generation's numbers for it. A building of an unknown type has
 * no capabilities and costs nothing.
 */
export function figuresOf(
	building: { type: string; technology?: ReadonlyArray<string> },
	content: ContentSet = coreContent(),
): TechnologyFigures {
	let list = building.technology;
	if (list === undefined) return plainFiguresOf(building.type, content);
	let byList = FIGURES_BY_LIST.get(content);
	if (byList === undefined) {
		byList = new WeakMap();
		FIGURES_BY_LIST.set(content, byList);
	}
	let byType = byList.get(list);
	if (byType === undefined) {
		byType = new Map();
		byList.set(list, byType);
	}
	let figures = byType.get(building.type);
	if (figures === undefined) {
		figures = figuresByKey(building.type, list, content);
		byType.set(building.type, figures);
	}
	return figures;
}

/** Figures of buildings that hold no technology list, by type, so most reads are one lookup. */
const PLAIN_FIGURES = new WeakMap<ContentSet, Map<string, TechnologyFigures>>();

/** A type's figures with no technologies applied, shared with `figuresByKey`'s. */
function plainFiguresOf(typeName: string, content: ContentSet): TechnologyFigures {
	let byType = PLAIN_FIGURES.get(content);
	if (byType === undefined) {
		byType = new Map();
		PLAIN_FIGURES.set(content, byType);
	}
	let figures = byType.get(typeName);
	if (figures === undefined) {
		figures = figuresByKey(typeName, [], content);
		byType.set(typeName, figures);
	}
	return figures;
}

/** The figures for a type and technology set, one shared object per equal set. */
function figuresByKey(
	typeName: string,
	technology: ReadonlyArray<string>,
	content: ContentSet,
): TechnologyFigures {
	let byRecord = FIGURES_BY_CONTENT.get(content);
	if (byRecord === undefined) {
		byRecord = new Map();
		FIGURES_BY_CONTENT.set(content, byRecord);
	}
	let key = `${typeName}|${technology.join(",")}`;
	let cached = byRecord.get(key);
	if (cached !== undefined) return cached;
	let type = content.buildings[typeName];
	let figures =
		type === undefined
			? { capabilities: {}, constructionCost: 0, monthlyUpkeep: 0 }
			: applyTechnologies(type, technology);
	byRecord.set(key, figures);
	return figures;
}

/** A standing building's capabilities, as `figuresOf` gives them. */
export function capabilitiesOf(
	building: { type: string; technology?: ReadonlyArray<string> },
	content: ContentSet = coreContent(),
): Capabilities {
	return figuresOf(building, content).capabilities;
}

/** The calendar year at minute `minutes` of a game that started in `startYear`. */
export function yearAt(startYear: number, minutes: number): number {
	return startYear + Math.floor(minutes / YEAR);
}

/** What renovating a building to today's technologies records, costs and takes. */
export interface RenovationFigures {
	technology: string[];
	figures: TechnologyFigures;
	/** In currency units: the share of the renovated type's construction cost. */
	cost: number;
	days: number;
}

/**
 * What renovating a building of `type` that records `recorded` would do at minute `minutes`:
 * the technologies new construction would record, priced at the highest renovation share among
 * those it adds. Null when nothing would change, or when the type needs a retired technology.
 */
export function renovationFigures(
	type: BuildingType,
	recorded: ReadonlyArray<string>,
	settings: Pick<GameSettings, "startYear" | "retireTechnology">,
	minutes: number,
): RenovationFigures | null {
	let construction = constructionFigures(type, settings, minutes);
	if (construction === null) return null;
	let added = construction.technology.filter((id) => !recorded.includes(id));
	let removed = recorded.filter((id) => !construction.technology.includes(id));
	if (added.length === 0 && removed.length === 0) return null;
	let share = Math.max(0, ...added.map((id) => TECHNOLOGIES[id]?.renovationShare ?? 0));
	return {
		...construction,
		cost: construction.figures.constructionCost * share,
		days: type.constructionDays,
	};
}

/** What new construction of a type records and costs when it starts. */
export interface ConstructionFigures {
	technology: string[];
	figures: TechnologyFigures;
}

/**
 * The technologies and figures new construction of `type` starts with at minute `minutes`
 * under the game's settings, or null when a technology it requires is unavailable; `granted`
 * adds technologies an agreement lets the builder use ahead of their era.
 */
export function constructionFigures(
	type: BuildingType,
	settings: Pick<GameSettings, "startYear" | "retireTechnology">,
	minutes: number,
	granted: ReadonlyArray<string> = [],
): ConstructionFigures | null {
	let available = [
		...availableTechnologies(BUENOS_AIRES_ERA_TABLE, yearAt(settings.startYear, minutes), {
			retire: settings.retireTechnology === "by-era",
		}),
		...granted,
	];
	if (!isBuildable(type, available)) return null;
	let technology = technologiesFor(type, available);
	return { technology, figures: applyTechnologies(type, technology) };
}
