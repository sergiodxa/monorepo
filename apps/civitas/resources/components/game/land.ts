/**
 * The land the province offers beside the city, as the map shows it while buying: each parcel
 * found under the pointer without asking the worker, and each one outlined along its own edge,
 * however ragged, with the one under the pointer drawn bolder.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Command } from "~/app/services/simulation/commands";
import type { Point } from "~/app/services/simulation/geometry";
import type { ParcelOffer } from "~/app/services/simulation/land-sales";

import type { Camera } from "./camera";

/** The dashed line around a parcel on offer. */
const OFFER_EDGE = "rgba(255, 255, 255, 0.85)";

/** The line around the parcel under the pointer. */
const HOVER_EDGE = "#ffb020";

/** Each parcel's outline in tile units, traced once per offer the worker sent. */
const EDGES = new WeakMap<ParcelOffer, Path2D>();

/** Each tile on offer with its parcel, so the pointer finds the parcel under it in one lookup. */
export function parcelIndex(parcels: ReadonlyArray<ParcelOffer>): Map<number, ParcelOffer> {
	let index = new Map<number, ParcelOffer>();
	for (let parcel of parcels) {
		for (let tile of parcel.tiles) index.set(tile, parcel);
	}
	return index;
}

/**
 * The purchase of the parcel on offer under `tile` for `world`'s player, or null where nothing is
 * on offer, as on land just bought, which clears the price the map showed for it.
 */
export function buyCommand(
	index: ReadonlyMap<number, ParcelOffer>,
	world: { player: string; width: number },
	tile: Point,
): Command | null {
	let parcel = index.get(tile.y * world.width + tile.x);
	return parcel === undefined ? null : { type: "buy-land", actor: world.player, parcel: parcel.id };
}

/**
 * The sides of `parcel`'s tiles that face a tile outside it, as unit segments `[x1, y1, x2, y2]`
 * in tile corners: the parcel's outline, holes and all, on a map `width` tiles wide.
 */
export function parcelEdges(
	parcel: ParcelOffer,
	width: number,
): Array<[number, number, number, number]> {
	let inside = new Set(parcel.tiles);
	let edges: Array<[number, number, number, number]> = [];
	for (let tile of parcel.tiles) {
		let x = tile % width;
		let y = Math.floor(tile / width);
		if (y === 0 || !inside.has(tile - width)) edges.push([x, y, x + 1, y]);
		if (!inside.has(tile + width)) edges.push([x, y + 1, x + 1, y + 1]);
		if (x === 0 || !inside.has(tile - 1)) edges.push([x, y, x, y + 1]);
		if (x === width - 1 || !inside.has(tile + 1)) edges.push([x + 1, y, x + 1, y + 1]);
	}
	return edges;
}

/** The outline of `parcel` as one path, traced on first use and kept with the offer. */
function outlineOf(parcel: ParcelOffer, width: number): Path2D {
	let cached = EDGES.get(parcel);
	if (cached !== undefined) return cached;
	let path = new Path2D();
	for (let [x1, y1, x2, y2] of parcelEdges(parcel, width)) {
		path.moveTo(x1, y1);
		path.lineTo(x2, y2);
	}
	EDGES.set(parcel, path);
	return path;
}

/** Outlines every parcel on offer, dashed, and the `hovered` one bolder in amber. */
export function drawOffers(
	context: CanvasRenderingContext2D,
	camera: Camera,
	parcels: ReadonlyArray<ParcelOffer>,
	hovered: string | null,
	width: number,
) {
	context.save();
	context.setTransform(context.getTransform().scale(camera.zoom).translate(-camera.x, -camera.y));
	context.lineWidth = 1.5 / camera.zoom;
	context.setLineDash([6 / camera.zoom, 4 / camera.zoom]);
	context.strokeStyle = OFFER_EDGE;
	for (let parcel of parcels) {
		if (parcel.id !== hovered) context.stroke(outlineOf(parcel, width));
	}
	let lit = parcels.find((parcel) => parcel.id === hovered);
	if (lit !== undefined) {
		context.setLineDash([]);
		context.lineWidth = 3 / camera.zoom;
		context.strokeStyle = HOVER_EDGE;
		context.stroke(outlineOf(lit, width));
	}
	context.restore();
}
