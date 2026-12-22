/**
 * The inspector's facts about one tile: what stands there, its state and service, then the
 * ground under it. Every value is read from the view the engine sent, in the player's language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Point } from "~/app/services/simulation/geometry";

import { ROAD, TERRAIN, VEGETATION, ZONE } from "~/app/services/simulation/catalog";

import type { Locale } from "./language";
import type { WorldView } from "./view";

import { capacityOf } from "./capacity";
import { depthToWater, waterTable } from "./groundwater";
import { buildingName } from "./names";
import { elevationAt, isSea } from "./relief";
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

/** The water table under `tile`, when an aquifer lies there and the tile is land. */
function waterTableRow(locale: Locale, view: WorldView, tile: Point): Facts {
	let table = waterTable(view);
	if (table === null || view.layers.terrain.get(tile) === TERRAIN.water) return [];
	let depth = depthToWater(view, table, tile.x, tile.y);
	if (depth === null) return [];
	let value =
		depth <= 0
			? locale.t("inspector.waterAtSurface")
			: locale.t("inspector.waterBelow", { meters: locale.integer(depth) });
	return [[locale.t("inspector.waterTable"), value]];
}

/** The key a code has in one of the catalog's code tables. */
function codeKey<T extends string>(
	table: Readonly<Record<T, number>>,
	code: number,
): T | undefined {
	return (Object.entries(table) as Array<[T, number]>).find(([, value]) => value === code)?.[0];
}

/**
 * What the inspector says about the selected tile and the building on it. A building's facts
 * come first; the tile's street and trees are left out under a building, where they say nothing.
 */
export function inspect(locale: Locale, view: WorldView, tile: Point | null): Facts {
	let { t } = locale;
	if (tile === null) return [[t("inspector.selection"), t("inspector.pick")]];
	let building = buildingAt(view, tile);
	let terrain = codeKey(TERRAIN, view.layers.terrain.get(tile));
	let zone = codeKey(ZONE, view.layers.zoning.get(tile));
	let ground: Array<readonly [string, string]> = [
		[t("inspector.tile"), `${tile.x}, ${tile.y}`],
		[t("inspector.terrain"), terrain === undefined ? "?" : t(`terrain.${terrain}`)],
		[t("inspector.elevation"), describeElevation(locale, view, tile)],
		...waterTableRow(locale, view, tile),
		[t("inspector.zone"), zone === undefined ? "?" : t(`zoneNames.${zone}`)],
	];
	if (building === undefined) {
		let road = codeKey(ROAD, view.layers.transport.get(tile));
		let trees = view.layers.vegetation.get(tile) === VEGETATION.trees;
		return [
			...ground,
			[t("inspector.road"), road === undefined ? "?" : t(`roads.${road}`)],
			[t("inspector.trees"), trees ? t("inspector.yes") : t("inspector.no")],
		];
	}
	let status = t(`statuses.${building.status}`);
	let facts: Array<readonly [string, string]> = [
		[t("inspector.building"), buildingName(locale, building.type)],
		[
			t("inspector.status"),
			building.completesAt === undefined
				? status
				: t("inspector.until", { status, date: locale.date(building.completesAt) }),
		],
		[
			t("inspector.footprint"),
			t("inspector.footprintValue", {
				width: building.width,
				height: building.height,
				x: building.x,
				y: building.y,
			}),
		],
		[
			t("inspector.roadAccess"),
			building.connected ? t("inspector.connected") : t("inspector.noRoute"),
		],
		[t("inspector.electricity"), locale.percent(building.service.electricity)],
		[t("inspector.water"), locale.percent(building.service.water)],
	];
	if (building.flooded !== undefined) {
		facts.push([
			t("inspector.flooded"),
			t("inspector.reopens", { date: locale.date(building.flooded.until) }),
		]);
	}
	let { use } = capacityOf(locale, building);
	if (use !== null) {
		facts.push([
			t(use.noun === "residents" ? "inspector.residents" : "inspector.workers"),
			`${locale.integer(use.filled)} / ${locale.integer(use.capacity)}`,
		]);
	}
	return [...facts, ...ground];
}
