/**
 * Technologies and eras as content. An era table turns a calendar year into the technologies
 * available for new construction; a new building records the ones it was built with, and their
 * effects multiply its type's figures, so standing buildings keep their generation's numbers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BuildingCategory, BuildingType, Capabilities } from "./catalog";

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
	"healthcare",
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
		introduces: ["tracking-bifacial-pv", "efficient-appliances", "lithium-ion-storage"],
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
 * The enabling technologies each building type requires, by type id; a type not listed
 * requires none. Storage technologies have no type yet: they wait for time-of-day dispatch.
 */
export const TYPE_REQUIREMENTS: Readonly<Record<string, ReadonlyArray<string>>> = {
	generator: ["diesel-generation"],
	solar: ["crystalline-pv"],
	waterPump: ["fixed-speed-pumping"],
};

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

/** Whether new construction of `typeId` may start with `available` technologies. */
export function isBuildable(
	typeId: string,
	available: ReadonlyArray<string>,
	requirements: Readonly<Record<string, ReadonlyArray<string>>> = TYPE_REQUIREMENTS,
): boolean {
	return (requirements[typeId] ?? []).every((id) => available.includes(id));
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
	requirements: Readonly<Record<string, ReadonlyArray<string>>> = TYPE_REQUIREMENTS,
): string[] {
	let recorded = new Set(requirements[type.id] ?? []);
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
 * eras or types name, and types missing from the building catalog. Empty for valid content.
 */
export function catalogProblems(
	content: {
		eraTable?: ReadonlyArray<EraTableEntry>;
		eras?: Readonly<Record<string, Era>>;
		technologies?: Readonly<Record<string, Technology>>;
		typeRequirements?: Readonly<Record<string, ReadonlyArray<string>>>;
	} = {},
): string[] {
	let eraTable = content.eraTable ?? BUENOS_AIRES_ERA_TABLE;
	let eras = content.eras ?? ERAS;
	let technologies = content.technologies ?? TECHNOLOGIES;
	let typeRequirements = content.typeRequirements ?? TYPE_REQUIREMENTS;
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
			if (effect.target.type !== undefined && BUILDING_TYPES[effect.target.type] === undefined) {
				problems.push(`technology ${technology.id} targets unknown type ${effect.target.type}`);
			}
		}
	}
	for (let [typeId, requirements] of Object.entries(typeRequirements)) {
		if (BUILDING_TYPES[typeId] === undefined)
			problems.push(`type ${typeId} is not in the building catalog`);
		for (let id of requirements) {
			if (technologies[id] === undefined)
				problems.push(`type ${typeId} requires unknown technology ${id}`);
		}
	}
	return problems;
}
