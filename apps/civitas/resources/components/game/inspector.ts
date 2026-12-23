/**
 * The inspector's facts about one tile: what stands there, its state and service, then the
 * ground under it. Every value is read from the view the engine sent, in the player's language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Point } from "~/app/services/simulation/geometry";
import type { PropertyBand } from "~/app/services/simulation/types";
import type { PlantReport } from "~/app/services/simulation/waste";

import { ROAD, TERRAIN, VEGETATION, ZONE } from "~/app/services/simulation/catalog";
import { groundwaterYieldAt } from "~/app/services/simulation/groundwater";
import { toUnits } from "~/app/services/simulation/money";
import { rubbishLevel } from "~/app/services/simulation/river-rubbish";

import type { Locale } from "./language";
import type { WorldView } from "./view";

import { capacityOf } from "./capacity";
import { depthToWater, waterTable } from "./groundwater";
import { holderOf } from "./limits";
import { litterRows } from "./litter-view";
import { buildingName } from "./names";
import { powerText } from "./rail";
import { elevationAt, isSea } from "./relief";
import { reachAt } from "./sewerage-view";
import { buildingAt } from "./view";

/** Label and value rows, in the order a window lists them. */
export type Facts = ReadonlyArray<readonly [string, string]>;

/** A tile's height as the inspector writes it: metres for land, the surface for water. */
function describeElevation(locale: Locale, view: WorldView, tile: Point): string {
	let meters = elevationAt(view, tile.x, tile.y);
	if (view.layers.terrain.get(tile) !== TERRAIN.water) {
		return locale.t("inspector.metres", { meters: locale.integer(meters) });
	}
	return isSea(view, tile.x, tile.y)
		? locale.t("inspector.sea")
		: locale.t("inspector.waterSurface", { meters: locale.integer(meters) });
}

/**
 * How deep the water wells pump stands under `tile`, and the share of its capacity a well there
 * yields, when an aquifer lies there and the tile is land.
 */
function waterTableRow(locale: Locale, view: WorldView, tile: Point): Facts {
	let table = waterTable(view);
	if (table === null || view.layers.terrain.get(tile) === TERRAIN.water) return [];
	let depth = depthToWater(view, table, tile.x, tile.y);
	if (depth === null) return [];
	let value =
		depth <= 0
			? locale.t("inspector.waterAtSurface")
			: locale.t("inspector.waterBelow", { meters: locale.integer(depth) });
	return [
		[locale.t("inspector.waterTable"), value],
		[locale.t("inspector.waterYield"), locale.percent(groundwaterYieldAt(table.aquifer, tile))],
	];
}

/** The key a code has in one of the catalog's code tables. */
function codeKey<T extends string>(
	table: Readonly<Record<T, number>>,
	code: number,
): T | undefined {
	return (Object.entries(table) as Array<[T, number]>).find(([, value]) => value === code)?.[0];
}

/** The inspector's two sections: what stands on the tile, and the ground under it. */
export interface Inspection {
	/** A building's people, service and state first; on open land, the land itself. */
	facts: Facts;
	/** The ground under a building, which the inspector keeps folded away; empty on open land. */
	ground: Facts;
}

/** A rectangle's area in square metres, written for the player. */
export function areaLine(
	locale: Locale,
	view: WorldView,
	rect: { width: number; height: number },
): string {
	let meters = rect.width * rect.height * view.tileSizeMeters ** 2;
	return locale.t("inspector.areaValue", { area: locale.integer(meters) });
}

/**
 * A landfill or dump's fill and how long its room lasts at the last day's intake, a recycling
 * plant's sorting in use, or a depot's trucks in use, from the day's waste report.
 */
export function wasteRows(
	locale: Locale,
	view: WorldView,
	building: string,
): Array<readonly [string, string]> {
	let { t } = locale;
	let report = view.diagnostics.waste;
	if (report == null) return [];
	let site = report.sites.find((each) => each.building === building);
	if (site !== undefined) {
		return [
			[t("waste.siteFill"), locale.percent(site.fill)],
			[
				t("waste.siteLabel"),
				site.yearsLeft === null
					? t("waste.siteIdle")
					: t("waste.siteYears", { years: Math.max(1, Math.round(site.yearsLeft)) }),
			],
			[t("waste.received"), t("waste.receivedSite", { tonnes: tonnes(locale, site.received) })],
			[t("waste.monthly"), t("waste.perMonth", { amount: locale.money(toUnits(site.monthly)) })],
		];
	}
	let plant = report.plants.find((each) => each.building === building);
	if (plant !== undefined) return plantRows(locale, plant);
	let depot = report.depots.find((each) => each.building === building);
	if (depot !== undefined) return [[t("waste.depotUse"), locale.percent(depot.use)]];
	return [];
}

/** Tonnes to one decimal, so a small plant's intake never reads as zero. */
function tonnes(locale: Locale, value: number): string {
	return new Intl.NumberFormat(locale.tag, { maximumFractionDigits: 1 }).format(value);
}

/**
 * A sorting plant's or incinerator's month at the last day's pace: what it took against what it
 * can, its cost, what it keeps out of the landfill, and what it sells or burns into power and
 * smoke. An incinerator ends with when it pays, since its saving is landfill room.
 */
function plantRows(locale: Locale, plant: PlantReport): Array<readonly [string, string]> {
	let { t } = locale;
	let rows: Array<readonly [string, string]> = [
		[
			t("waste.received"),
			t("waste.receivedPlant", {
				tonnes: tonnes(locale, plant.received),
				capacity: tonnes(locale, plant.capacity),
			}),
		],
		[t("waste.monthly"), t("waste.perMonth", { amount: locale.money(toUnits(plant.monthly)) })],
	];
	if (plant.earned !== undefined) {
		rows.push([
			t("waste.earned"),
			t("waste.perMonth", { amount: locale.money(toUnits(plant.earned)) }),
		]);
	}
	rows.push([t("waste.diverted"), t("waste.perDay", { tonnes: tonnes(locale, plant.diverted) })]);
	if (plant.electricity !== undefined) {
		rows.push([t("waste.electricity"), powerText(locale, plant.electricity)]);
	}
	if (plant.smoke !== undefined) {
		rows.push([
			t("waste.smoke"),
			t("waste.smokeKg", {
				pm25: tonnes(locale, plant.smoke.pm25),
				nox: tonnes(locale, plant.smoke.nox),
			}),
		]);
		rows.push([t("waste.pays"), t("waste.incineratorPays")]);
	}
	return rows;
}

/**
 * A river pump's treatment row from the day's river report: what dirtier water adds to its upkeep,
 * and the river's grade where it draws. Pumps the report does not list draw untreated water.
 */
export function intakeRows(
	locale: Locale,
	view: WorldView,
	building: string,
): Array<readonly [string, string]> {
	let { t } = locale;
	let intake = view.diagnostics.riverQuality?.intakes[building];
	if (intake === undefined) return [];
	let grade = t(`inspector.riverGrades.${intake.grade}`);
	let extra = Math.round((intake.treatment - 1) * 100) / 100;
	return [
		[
			t("inspector.treatment"),
			extra > 0
				? t("inspector.treatmentExtra", { share: locale.percent(extra), grade })
				: t("inspector.treatmentNone", { grade }),
		],
	];
}

/**
 * A well's treatment rows from the month's groundwater report: what its water adds to its upkeep,
 * the nitrate in it and where most of that comes from, and sea water seeping in near the coast.
 * Wells the report does not list draw clean water.
 */
export function wellRows(
	locale: Locale,
	view: WorldView,
	building: string,
): Array<readonly [string, string]> {
	let { t } = locale;
	let well = view.diagnostics.groundwaterQuality?.wells[building];
	if (well === undefined) return [];
	let extra = Math.round((well.treatment - 1) * 100) / 100;
	let amount = locale.integer(Math.round(well.nitrate));
	let rows: Array<readonly [string, string]> = [
		[
			t("inspector.treatment"),
			extra > 0
				? t("inspector.wellTreatmentExtra", { share: locale.percent(extra) })
				: t("inspector.wellTreatmentNone"),
		],
		[
			t("inspector.nitrate"),
			well.source === null
				? t("inspector.nitrateLevel", { amount })
				: t("inspector.nitrateFrom", {
						amount,
						source: t(`inspector.nitrateSources.${well.source}`),
					}),
		],
	];
	if (well.salt > 0) {
		rows.push([
			t("inspector.salt"),
			t("inspector.saltCreeping", { share: locale.percent(well.salt) }),
		]);
	}
	return rows;
}

/**
 * The river's water on a river tile, from the day's report: its stretch's grade and the organic
 * matter it carries. Land, the sea and a city without the report show no row.
 */
export function riverRows(
	locale: Locale,
	view: WorldView,
	tile: Point,
): Array<readonly [string, string]> {
	if (view.layers.terrain.get(tile) !== TERRAIN.water || isSea(view, tile.x, tile.y)) return [];
	let { t } = locale;
	let rows: Array<readonly [string, string]> = [];
	let reach = reachAt(view, tile.x);
	if (reach !== null) {
		rows.push([
			t("inspector.riverWater"),
			t("inspector.riverWaterValue", {
				grade: t(`inspector.riverGrades.${reach.grade}`),
				bod: locale.integer(Math.round(reach.bod)),
			}),
		]);
		rows.push([
			t("inspector.riverRubbish"),
			t("inspector.riverRubbishValue", {
				level: t(`inspector.rubbishLevels.${rubbishLevel(reach.rubbish)}`),
				kg: locale.integer(Math.round(reach.rubbish)),
			}),
		]);
	}
	let dredge = view.riverDredging.find(
		({ columns }) => tile.x >= columns.from && tile.x <= columns.to,
	);
	if (dredge !== undefined) {
		rows.push([
			t("inspector.dredging"),
			t("inspector.dredgingUntil", { date: locale.date(dredge.done) }),
		]);
	}
	return rows;
}

/**
 * What the inspector says about the selected tile and the building on it: who lives or works
 * there, power and water, and its state lead; the ground under a building is its own section.
 * Places are told by what they are and their size, so no row carries tile coordinates.
 */
/**
 * The property tax band most of a home's families pay in, with the city's rate on it when the city
 * levies that band.
 */
export function taxBandRow(
	locale: Locale,
	view: WorldView,
	band: PropertyBand,
): readonly [string, string] {
	let { t } = locale;
	let name = t(`bills.taxes.${band}`);
	let rate = view.governments[view.player]?.taxRates[band];
	return [
		t("inspector.taxBand"),
		rate === undefined ? name : t("inspector.taxBandLine", { band: name, rate: locale.rate(rate) }),
	];
}

export function inspect(locale: Locale, view: WorldView, tile: Point): Inspection {
	let { t } = locale;
	let building = buildingAt(view, tile);
	let terrain = codeKey(TERRAIN, view.layers.terrain.get(tile));
	let zone = codeKey(ZONE, view.layers.zoning.get(tile));
	let holder = holderOf(view, tile);
	let ground: Array<readonly [string, string]> = [
		...(holder === null
			? []
			: [[t("inspector.jurisdiction"), t("inspector.beyondLimits", { holder })] as const]),
		[t("inspector.terrain"), terrain === undefined ? "?" : t(`terrain.${terrain}`)],
		[t("inspector.elevation"), describeElevation(locale, view, tile)],
		...waterTableRow(locale, view, tile),
		[t("inspector.zone"), zone === undefined ? "?" : t(`zoneNames.${zone}`)],
	];
	if (building === undefined) {
		let road = codeKey(ROAD, view.layers.transport.get(tile));
		let trees = view.layers.vegetation.get(tile) === VEGETATION.trees;
		return {
			facts: [
				...ground,
				[t("inspector.road"), road === undefined ? "?" : t(`roads.${road}`)],
				...litterRows(locale, view, tile),
				[t("inspector.trees"), trees ? t("inspector.yes") : t("inspector.no")],
				...riverRows(locale, view, tile),
			],
			ground: [],
		};
	}
	let facts: Array<readonly [string, string]> = [
		[t("inspector.building"), buildingName(locale, building.type)],
	];
	let { use } = capacityOf(locale, building);
	if (use !== null) {
		facts.push([
			t(use.noun === "residents" ? "inspector.residents" : "inspector.workers"),
			`${locale.integer(use.filled)} / ${locale.integer(use.capacity)}`,
		]);
	}
	if (building.taxBand !== undefined) facts.push(taxBandRow(locale, view, building.taxBand));
	let status = t(`statuses.${building.status}`);
	facts.push(
		[t("inspector.electricity"), locale.percent(building.service.electricity)],
		[t("inspector.water"), locale.percent(building.service.water)],
		[
			t("inspector.status"),
			building.completesAt === undefined || building.expanding !== undefined
				? status
				: t("inspector.until", { status, date: locale.date(building.completesAt) }),
		],
	);
	if (building.flooded !== undefined) {
		facts.push([
			t("inspector.flooded"),
			t("inspector.reopens", { date: locale.date(building.flooded.until) }),
		]);
	}
	let closing = view.stats.higherEducation?.closing?.find((each) => each.building === building.id);
	if (closing !== undefined) {
		facts.push([
			t("inspector.closing"),
			t("inspector.closesOn", { date: locale.date(closing.at) }),
		]);
	}
	facts.push(...wasteRows(locale, view, building.id), ...intakeRows(locale, view, building.id));
	facts.push(...wellRows(locale, view, building.id));
	let residency = view.stats.higherEducation?.residency;
	if (building.type === "ward" && residency !== undefined) {
		facts.push(
			[
				t("inspector.residency"),
				t("inspector.residencyLine", {
					residents: locale.integer(residency.residents),
					places: locale.integer(residency.places),
				}),
			],
			[
				t("inspector.specialistsRow"),
				t("inspector.specialistsLine", {
					specialists: locale.integer(residency.specialists),
					needed: locale.integer(residency.needed),
				}),
			],
		);
	}
	facts.push(
		[
			t("inspector.roadAccess"),
			building.connected ? t("inspector.connected") : t("inspector.noRoute"),
		],
		[t("inspector.area"), areaLine(locale, view, building)],
	);
	return { facts, ground };
}
