/**
 * Building lots as the map draws them: which tiles each yard covers, what its ground shows, and the
 * edge round footprint and yard together, so a property reads as one piece of land.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Building } from "~/app/services/simulation/types";

import { BUILDING_TYPES } from "~/app/services/simulation/catalog";
import { yardKind, yardRects } from "~/app/services/simulation/lots";

import type { Infill } from "./building-art";
import type { Camera } from "./camera";

import { worldToScreen } from "./camera";

/** The ground each kind of yard is drawn with: a garden's lawn, a car park, a loading yard. */
const YARD_GROUND = {
	garden: "lawn",
	parking: "parking",
	loading: "yard",
} as const satisfies Record<string, Infill>;

/** The colour of the line round a lot. */
const LOT_EDGE = "rgba(70, 80, 50, 0.5)";

/** One side of a tile, in world tiles, from (x1, y1) to (x2, y2). */
export type Edge = readonly [x1: number, y1: number, x2: number, y2: number];

/** The building owning each yard tile, by row-major index on a map `width` tiles across. */
export function yardOwners(buildings: Iterable<Building>, width: number): Map<number, Building> {
	let owners = new Map<number, Building>();
	for (let building of buildings) {
		for (let rect of yardRects(building)) {
			for (let y = rect.y; y < rect.y + rect.height; y++) {
				for (let x = rect.x; x < rect.x + rect.width; x++) owners.set(y * width + x, building);
			}
		}
	}
	return owners;
}

/** The ground a yard tile of `building` shows, by what the building is used for. */
export function yardGround(building: Building): Infill {
	let type = BUILDING_TYPES[building.type];
	return YARD_GROUND[type === undefined ? "garden" : yardKind(type)];
}

/**
 * The outline of a lot with a yard: every tile side of footprint or yard whose neighbour lies
 * outside the lot, so the line runs round the property and never between house and garden.
 */
export function lotOutline(building: Building): Edge[] {
	let rects = [
		{ x: building.x, y: building.y, width: building.width, height: building.height },
		...yardRects(building),
	];
	let inLot = (x: number, y: number) =>
		rects.some(
			(rect) => x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height,
		);
	let edges: Edge[] = [];
	for (let rect of rects) {
		for (let y = rect.y; y < rect.y + rect.height; y++) {
			for (let x = rect.x; x < rect.x + rect.width; x++) {
				if (!inLot(x, y - 1)) edges.push([x, y, x + 1, y]);
				if (!inLot(x, y + 1)) edges.push([x, y + 1, x + 1, y + 1]);
				if (!inLot(x - 1, y)) edges.push([x, y, x, y + 1]);
				if (!inLot(x + 1, y)) edges.push([x + 1, y, x + 1, y + 1]);
			}
		}
	}
	return edges;
}

/** Draws the outline of every lot among `buildings` that has a yard. */
export function drawLotEdges(
	context: CanvasRenderingContext2D,
	camera: Camera,
	buildings: Iterable<Building>,
) {
	context.strokeStyle = LOT_EDGE;
	context.lineWidth = 1;
	context.beginPath();
	for (let building of buildings) {
		if (yardRects(building).length === 0) continue;
		for (let [x1, y1, x2, y2] of lotOutline(building)) {
			let from = worldToScreen(camera, { x: x1, y: y1 });
			let to = worldToScreen(camera, { x: x2, y: y2 });
			context.moveTo(Math.round(from.x) + 0.5, Math.round(from.y) + 0.5);
			context.lineTo(Math.round(to.x) + 0.5, Math.round(to.y) + 0.5);
		}
	}
	context.stroke();
}
