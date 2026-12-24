/**
 * The page of each building type: its name in the game, its picture on the map, and what it costs, holds,
 * gives, needs and leaves around it, all read from the engine's catalog.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { InfoboxGroup, InfoboxRow } from "@sdxc/wiki";

import type { BuildingType, Capabilities, ZoneName } from "~/app/services/simulation/catalog";

import { BUILDING_TYPES, DENSITIES, requiredTier, ZONE } from "~/app/services/simulation/catalog";
import { PICTURED } from "~/resources/art/building-picture";
import routes from "~/routes/web";

import type { EntryOf } from "./entry";
import type { Writing } from "./words";

import { BUILDING_CATEGORIES } from "./families";
import { addressOf, capitalized, nameIn } from "./words";

/** The side of a tile, in meters. */
const TILE_METERS = 10;

/** What a building gives or holds, in the order a player compares it. */
const GIVES = [
	"housing",
	"dwellings",
	"dwellingArea",
	"jobs",
	"exportsPerWorker",
	"recreation",
	"education",
	"higherEducation",
	"laboratories",
	"computerLabs",
	"workshops",
	"primaryCare",
	"emergencyCare",
	"diagnostics",
	"beds",
	"operations",
	"intensiveCare",
	"electricityProduction",
	"electricityPrice",
	"waterProduction",
	"waterStorage",
	"wastewaterLift",
	"wastewaterTreatment",
	"wasteTrucks",
	"wasteFill",
	"wasteSorting",
	"wasteDiverted",
	"wasteBurning",
	"busBerths",
	"internetProduction",
	"gasProduction",
] as const satisfies ReadonlyArray<keyof Capabilities>;

/** What it needs to work at full. */
const NEEDS = [
	"electricityDemand",
	"cooling",
	"waterDemand",
	"internetDemand",
	"gasDemand",
	"heating",
	"gasPerKWh",
	"careSupplies",
	"wastePerTonne",
] as const satisfies ReadonlyArray<keyof Capabilities>;

/** What the land around it bears. */
const LEAVES = ["pm25", "nox", "soundPower"] as const satisfies ReadonlyArray<keyof Capabilities>;

/** The capabilities that are a share of something. */
const SHARES: ReadonlySet<keyof Capabilities> = new Set<keyof Capabilities>(["wasteDiverted"]);

/** The rows of the capabilities a type has. */
function capabilityRows(
	{ capabilities }: BuildingType,
	keys: ReadonlyArray<(typeof GIVES | typeof NEEDS | typeof LEAVES)[number]>,
	{ locale, wiki }: Writing,
): InfoboxRow[] {
	return keys.flatMap((key) => {
		let value = capabilities[key];
		if (value === undefined) return [];
		return [
			{
				id: key,
				label: wiki.capabilities[key],
				value: SHARES.has(key) ? locale.percent(value) : value,
			},
		];
	});
}

/** The name of a type, linked to its page. */
export function buildingLink(id: string, { game }: Writing): string {
	return `[[${nameIn(game.buildings, id)}]]`;
}

/** Who may build it and where, and what it asks of the city before. */
function rulesOf(type: BuildingType, writing: Writing): InfoboxRow[] {
	let { game, wiki } = writing;
	let { rows } = wiki;
	let zones = (Object.keys(ZONE) as ZoneName[]).filter((name) => type.zones?.includes(ZONE[name]));
	let density = type.zones && DENSITIES[requiredTier(DENSITIES, type.floors ?? 1)];
	let grown = Object.values(BUILDING_TYPES).find(({ expansion }) => expansion === type.id);
	let row = (id: keyof typeof rows, value: string | number | undefined): InfoboxRow[] =>
		value === undefined ? [] : [{ id, label: rows[id], value }];
	return [
		...row("builder", wiki.builders[type.developer]),
		...row("zones", capitalized(zones.map((name) => game.zoneNames[name]).join(", ")) || undefined),
		...row("density", density && nameIn(game.density.tiers, density.id)),
		...row("population", type.minimumPopulation),
		...row(
			"technology",
			type.requires?.map((id) => `[[${nameIn(wiki.technologies, id)}]]`).join(", "),
		),
		...row("growsInto", type.expansion && buildingLink(type.expansion, writing)),
		...row("growsFrom", grown && buildingLink(grown.id, writing)),
		...row("slope", type.site?.maxSlope),
		...row("beside", besideOf(type, writing)),
	];
}

/** The water a type has to be beside, when it does. */
function besideOf({ site }: BuildingType, { wiki }: Writing): string | undefined {
	if (site?.coastal) return wiki.beside.coast;
	return site?.waterside ? wiki.beside.water : undefined;
}

/** What it takes out of the water or the ground, for the works that do. */
function worksOf(type: BuildingType, { locale, wiki }: Writing): InfoboxRow[] {
	let { extracts, riverCleaning, treatment, trunkCostPerMeter } = type;
	let { rows } = wiki;
	let found: InfoboxRow[] = [];
	if (extracts) {
		let { perDay, resource } = extracts;
		let label = rows.extracts.replace("{$resource}", nameIn(wiki.resources, resource));
		found.push({ id: "extracts", label, value: perDay });
	}
	if (treatment) {
		let { bod, nitrogen } = treatment;
		found.push({ id: "organic", label: rows.organic, value: locale.percent(bod) });
		found.push({ id: "nitrogen", label: rows.nitrogen, value: locale.percent(nitrogen) });
	}
	if (riverCleaning) {
		let { removes } = riverCleaning;
		found.push({ id: "organic", label: rows.organic, value: locale.percent(removes) });
	}
	if (trunkCostPerMeter) found.push({ id: "trunk", label: rows.trunk, value: trunkCostPerMeter });
	return found;
}

/** What its workers studied, and the share that needs no diploma. */
function postsOf({ capabilities, posts }: BuildingType, { game, locale, wiki }: Writing) {
	if (!capabilities.jobs || !posts) return [];
	let asked = Object.entries(posts);
	let others = 1 - asked.reduce((total, [, share]) => total + share, 0);
	let rows = asked.map(([id, share]) => ({
		id: `post-${id}`,
		label: nameIn(game.qualifications, id),
		value: locale.percent(share),
	}));
	if (others > 0.005) {
		rows.push({ id: "post-any", label: wiki.rows.anyPost, value: locale.percent(others) });
	}
	return [{ title: wiki.groups.posts, collapsed: true, rows }];
}

/** The entry of a type. */
function buildingEntry(type: BuildingType): EntryOf {
	return (writing) => {
		let { game, wiki } = writing;
		let { groups, rows } = wiki;
		let title = nameIn(game.buildings, type.id);
		let picture = PICTURED.includes(type.id)
			? routes.buildingPicture.href({ building: type.id })
			: undefined;
		let first: InfoboxGroup = {
			rows: [
				{ id: "cost", label: rows.cost, value: type.constructionCost, highlight: true },
				{ id: "upkeep", label: rows.upkeep, value: type.monthlyUpkeep, highlight: true },
				{ id: "days", label: rows.days, value: type.constructionDays },
				{
					id: "size",
					label: rows.size,
					value: `${type.width * TILE_METERS} × ${type.height * TILE_METERS}`,
				},
				...(type.floors ? [{ id: "floors", label: rows.floors, value: type.floors }] : []),
				...rulesOf(type, writing),
			],
		};
		let gives = [...capabilityRows(type, GIVES, writing), ...worksOf(type, writing)];
		let titled = [
			{ title: groups.gives, rows: gives },
			{ title: groups.needs, collapsed: true, rows: capabilityRows(type, NEEDS, writing) },
			{ title: groups.leaves, collapsed: true, rows: capabilityRows(type, LEAVES, writing) },
			...postsOf(type, writing),
		];
		return {
			title,
			categories: [BUILDING_CATEGORIES[type.category]],
			icon: picture,
			infobox: {
				images: picture === undefined ? undefined : [{ src: picture, alt: title }],
				groups: [first, ...titled.filter((group) => group.rows.length > 0)],
			},
		};
	};
}

/** The page of every building type, by its address. */
export const BUILDING_ENTRIES: ReadonlyArray<readonly [string, EntryOf]> = Object.values(
	BUILDING_TYPES,
).map((type) => [`buildings/${addressOf(type.id)}`, buildingEntry(type)]);
