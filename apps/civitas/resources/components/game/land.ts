/**
 * The land the province offers beside the city, as the map shows it while buying: each parcel
 * found under the pointer without asking the worker, and each one outlined along its own edge,
 * however ragged, with the one under the pointer drawn bolder.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "~/app/services/simulation/geometry";
import type { ParcelOffer } from "~/app/services/simulation/land-sales";

import type { Camera } from "./camera";
import type { WorldView } from "./view";

/** The dashed line around a parcel on offer. */
const OFFER_EDGE = "rgba(255, 255, 255, 0.85)";

/** The line around the parcel under the pointer or picked. */
const HOVER_EDGE = "#ffb020";

/** The city limits' line, a cream that reads on grass, earth and the dimmed land beyond. */
const CITY_EDGE = "#fff3c4";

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
 * The parcel on offer under `tile` on a map `width` tiles wide, or undefined where nothing is on
 * offer, as on land just bought, so a click there leaves nothing picked.
 */
export function offerAt(
	index: ReadonlyMap<number, ParcelOffer>,
	width: number,
	tile: Point,
): ParcelOffer | undefined {
	return index.get(tile.y * width + tile.x);
}

/**
 * The parcel the player picked, while it is still on offer; a purchase or a new month that takes
 * it off the market drops the pick, so the card never offers land that is gone.
 */
export function stillOffered(
	parcels: ReadonlyArray<ParcelOffer> | null,
	picked: string | null,
): string | null {
	if (picked === null || parcels === null) return null;
	return parcels.some((parcel) => parcel.id === picked) ? picked : null;
}

/**
 * Who a parcel is bought from as the player reads the deal: a neighbour's land names the
 * neighbour, though its province signs for it, and any other land names the government paid.
 */
export function sellerName(
	view: Pick<WorldView, "governments" | "limits">,
	parcel: Pick<ParcelOffer, "seller" | "sellerKind" | "territory">,
): string {
	if (parcel.sellerKind === "municipality") {
		let neighbour = view.limits?.find((territory) => territory.id === parcel.territory);
		if (neighbour !== undefined) return neighbour.name;
	}
	return view.governments[parcel.seller]?.name ?? parcel.seller;
}

/** The city's own land, outlined along its edge, traced once per change of hands. */
const CITY_EDGES = new WeakMap<object, { revision: number; path: Path2D }>();

/**
 * The sides of tiles of territory 0 that face another territory or the map's edge: the city
 * limits as segments `[x1, y1, x2, y2]` in tile corners.
 */
export function cityEdges(view: {
	width: number;
	height: number;
	layers: { territory?: { get(point: Point): number } };
}): Array<[number, number, number, number]> {
	let territory = view.layers.territory;
	if (territory === undefined) return [];
	let city = (x: number, y: number) =>
		x >= 0 && y >= 0 && x < view.width && y < view.height && territory.get({ x, y }) === 0;
	let edges: Array<[number, number, number, number]> = [];
	for (let y = 0; y < view.height; y++) {
		for (let x = 0; x < view.width; x++) {
			if (!city(x, y)) continue;
			if (!city(x, y - 1)) edges.push([x, y, x + 1, y]);
			if (!city(x, y + 1)) edges.push([x, y + 1, x + 1, y + 1]);
			if (!city(x - 1, y)) edges.push([x, y, x, y + 1]);
			if (!city(x + 1, y)) edges.push([x + 1, y, x + 1, y + 1]);
		}
	}
	return edges;
}

/**
 * Outlines the city's own land in a solid line, bolder while the player buys land, so its edge
 * reads apart from the dashed parcels around it; an open world has no limits to draw.
 */
export function drawCityOutline(
	context: CanvasRenderingContext2D,
	camera: Camera,
	view: WorldView,
	buying: boolean,
) {
	if (view.limits === null) return;
	let cached = CITY_EDGES.get(view);
	if (cached === undefined || cached.revision !== view.limitsRevision) {
		let path = new Path2D();
		for (let [x1, y1, x2, y2] of cityEdges(view)) {
			path.moveTo(x1, y1);
			path.lineTo(x2, y2);
		}
		cached = { revision: view.limitsRevision, path };
		CITY_EDGES.set(view, cached);
	}
	context.save();
	context.setTransform(context.getTransform().scale(camera.zoom).translate(-camera.x, -camera.y));
	context.lineWidth = (buying ? 3 : 1.5) / camera.zoom;
	context.strokeStyle = CITY_EDGE;
	context.stroke(cached.path);
	context.restore();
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
