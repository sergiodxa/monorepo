/**
 * Street names on the map: one label for each named stretch or numbered street, placed on its
 * middle tile and turned along it, so a player reads the city's streets the way a street map
 * shows them without hovering over each one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Rect } from "~/app/services/simulation/geometry";
import type { Roads } from "~/app/services/simulation/road-graph";

import { segmentTiles } from "~/app/services/simulation/road-graph";
import { parseStreet } from "~/app/services/simulation/streets";

import type { Camera } from "./camera";
import type { Locale } from "./language";

import { worldToScreen } from "./camera";
import { streetCode } from "./road";

/** The tile size in pixels from which street labels are drawn. */
const LABEL_MIN_ZOOM = 14;

/** A street's label: its name, or its number when it has none, on a tile, upright or turned. */
export interface StreetLabel {
	text: string;
	tile: Point;
	vertical: boolean;
}

/**
 * One label per stretch of street sharing a name, or per numbered street without one, on the
 * middle of its tiles along the street; streets without a number the page can read get none.
 */
export function streetLabels(locale: Locale, roads: Roads): StreetLabel[] {
	let groups = new Map<string, { text: string; vertical: boolean; tiles: Point[] }>();
	for (let segment of Object.values(roads.segments)) {
		let parsed = parseStreet(segment.street);
		let code = streetCode(locale, segment.street);
		if (parsed === null || code === null) continue;
		let key = `${segment.street}|${segment.name ?? ""}`;
		let group = groups.get(key);
		if (group === undefined) {
			let text = segment.name === undefined || segment.name === "" ? code : segment.name;
			group = { text, vertical: parsed.axis === "ns", tiles: [] };
			groups.set(key, group);
		}
		group.tiles.push(...segmentTiles(roads, segment));
	}
	let labels: StreetLabel[] = [];
	for (let group of groups.values()) {
		let along = group.vertical ? (tile: Point) => tile.y : (tile: Point) => tile.x;
		let tiles = group.tiles.sort((a, b) => along(a) - along(b));
		let middle = tiles[Math.floor(tiles.length / 2)];
		if (middle !== undefined)
			labels.push({ text: group.text, tile: middle, vertical: group.vertical });
	}
	return labels;
}

/** Draws the `labels` whose tile lies in `area`, white on a dark halo over the road's paving. */
export function drawStreetLabels(
	context: CanvasRenderingContext2D,
	camera: Camera,
	labels: ReadonlyArray<StreetLabel>,
	area: Rect,
) {
	if (camera.zoom < LABEL_MIN_ZOOM) return;
	let size = Math.min(13, Math.max(9, camera.zoom * 0.42));
	context.save();
	context.font = `600 ${size}px system-ui, sans-serif`;
	context.textAlign = "center";
	context.textBaseline = "middle";
	context.lineJoin = "round";
	context.lineWidth = 3;
	context.strokeStyle = "rgba(20, 28, 34, 0.85)";
	context.fillStyle = "#ffffff";
	for (let label of labels) {
		let { tile } = label;
		if (tile.x < area.x || tile.y < area.y) continue;
		if (tile.x >= area.x + area.width || tile.y >= area.y + area.height) continue;
		let at = worldToScreen(camera, { x: tile.x + 0.5, y: tile.y + 0.5 });
		context.save();
		context.translate(at.x, at.y);
		if (label.vertical) context.rotate(-Math.PI / 2);
		context.strokeText(label.text, 0, 0);
		context.fillText(label.text, 0, 0);
		context.restore();
	}
	context.restore();
}
