/**
 * Public buildings on the map: finds the plan of a type, turns it to the street or, for a work on a bank, to
 * the water, and draws it. A type with no plan here is a zoned building, a park or a pit, drawn elsewhere.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Building } from "~/app/services/simulation/types";

import { TERRAIN } from "~/app/services/simulation/catalog";

import type { Box, Side } from "./drawing";
import type { Lot, Plan } from "./lot";
import type { WorldView } from "./view";

import { CIVIC_PLANS } from "./civic-art";
import { streetSide } from "./drawing";
import { drawPlan, drawPlanShadow, lotOf } from "./lot";
import { POWER_PLANS } from "./power-art";
import { INLAND_WATER_COLOR, SEA_COLOR, isSea } from "./relief";
import { WASTE_PLANS } from "./waste-art";
import { BANK_PLANS, WATER_PLANS } from "./water-art";

/** Every plan drawn facing its street. */
const STREET_PLANS: Readonly<Record<string, Plan>> = {
	...WASTE_PLANS,
	...WATER_PLANS,
	...POWER_PLANS,
	...CIVIC_PLANS,
};

/** The side a front is turned to when nothing says where the water is: away from the street. */
const OPPOSITE: Readonly<Record<Side, Side>> = {
	north: "south",
	south: "north",
	east: "west",
	west: "east",
};

/** The river's and the sea's colours as the ground is painted in them. */
const RIVER = `rgb(${INLAND_WATER_COLOR.join(", ")})`;
const SEA = `rgb(${SEA_COLOR.join(", ")})`;

/** Whether `type` has a drawing of its own among the public buildings. */
export function isPublicArt(type: string): boolean {
	return type in STREET_PLANS || type in BANK_PLANS;
}

/**
 * The side of `building` with the most water along it and that water's colour. A picture drawn apart from
 * any map has no terrain, and one with no water beside it turns its back to the street.
 */
export function waterSide(view: WorldView, building: Building): { side: Side; color: string } {
	let { terrain }: Partial<WorldView["layers"]> = view.layers;
	let { x: left, y: top, width, height } = building;
	let across = Array.from({ length: width }, (_, index) => left + index);
	let down = Array.from({ length: height }, (_, index) => top + index);
	let wet = (points: Array<{ x: number; y: number }>) =>
		points.filter(
			(point) => terrain?.inBounds(point) === true && terrain.get(point) === TERRAIN.water,
		);
	let sides = [
		{ side: "south", tiles: wet(across.map((x) => ({ x, y: top + height }))) },
		{ side: "north", tiles: wet(across.map((x) => ({ x, y: top - 1 }))) },
		{ side: "east", tiles: wet(down.map((y) => ({ x: left + width, y }))) },
		{ side: "west", tiles: wet(down.map((y) => ({ x: left - 1, y }))) },
	] as const;
	let best = sides.reduce((chosen, side) =>
		side.tiles.length > chosen.tiles.length ? side : chosen,
	);
	let [tile] = best.tiles;
	if (tile === undefined) return { side: OPPOSITE[streetSide(view, building)], color: RIVER };
	return { side: best.side, color: isSea(view, tile.x, tile.y) ? SEA : RIVER };
}

/** The plan of `building` and the lot it is drawn on; nothing for a type with no public drawing. */
function planOf(
	context: CanvasRenderingContext2D,
	view: WorldView,
	building: Building,
	box: Box,
): { plan: Plan; lot: Lot } | null {
	let bank = BANK_PLANS[building.type];
	if (bank !== undefined) {
		let { side, color } = waterSide(view, building);
		return { plan: bank, lot: lotOf(context, building, box, side, view.tileSizeMeters, color) };
	}
	let plan = STREET_PLANS[building.type];
	if (plan === undefined) return null;
	let side = streetSide(view, building);
	return { plan, lot: lotOf(context, building, box, side, view.tileSizeMeters, RIVER) };
}

/** Draws a public building; false for a type it has no drawing of. */
export function drawPublicArt(
	context: CanvasRenderingContext2D,
	view: WorldView,
	building: Building,
	box: Box,
): boolean {
	let found = planOf(context, view, building, box);
	if (found === null) return false;
	drawPlan(found.lot, found.plan);
	return true;
}

/** The shadow a public building casts past its lot; false for a type it has no drawing of. */
export function drawPublicShadow(
	context: CanvasRenderingContext2D,
	view: WorldView,
	building: Building,
	box: Box,
): boolean {
	let found = planOf(context, view, building, box);
	if (found === null) return false;
	drawPlanShadow(found.lot, found.plan);
	return true;
}
