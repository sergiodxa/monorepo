/**
 * The picture of a building as the map draws it: on grass, in front of a street, seen from above. It uses the
 * map's own drawings, so a building that changes there changes in the wiki.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Building } from "~/app/services/simulation/types";
import type { WorldView } from "~/resources/components/game/view";

import { BUILDING_TYPES, ROAD } from "~/app/services/simulation/catalog";
import { drawBuildingArt, drawBuildingShadow } from "~/resources/components/game/building-art";

import { SVGCanvas } from "./svg-canvas";

/** How long the long side of a picture is, in units of the SVG. */
const PICTURE_SIZE = 320;

/** How much grass is around a building, as a share of its long side and in tiles at least. */
const MARGIN = { share: 0.25, least: 1 } as const;

const COLORS = { grass: "#9cc069", street: "#6f7479" } as const;

/** The categories the map paints as a plain block, which would say nothing beside a page. */
const PLAIN: ReadonlySet<string> = new Set(["waste", "transport"]);

/** Every type with a picture. */
export const PICTURED: ReadonlyArray<string> = Object.values(BUILDING_TYPES)
	.filter(({ category }) => !PLAIN.has(category))
	.map(({ id }) => id);

/** The part of the world a drawing reads: its size, and the street that its front faces. */
function viewOf(width: number, height: number, streetRow: number): WorldView {
	let transport = {
		inBounds: ({ x, y }: { x: number; y: number }) => x >= 0 && y >= 0 && x < width && y < height,
		get: ({ y }: { x: number; y: number }) => (y === streetRow ? ROAD.street : ROAD.none),
	};
	return { width, height, tileSizeMeters: 10, layers: { transport } } as unknown as WorldView;
}

/**
 * Draws one of {@link PICTURED} as an SVG.
 *
 * @param id - The building type
 */
export function buildingPicture(id: string): string {
	let type = BUILDING_TYPES[id]!;
	let margin = Math.max(MARGIN.least, Math.round(Math.max(type.width, type.height) * MARGIN.share));
	let streetRow = margin + type.height;
	let width = type.width + 2 * margin;
	let height = streetRow + margin;
	let zoom = PICTURE_SIZE / Math.max(width, height);

	let canvas = new SVGCanvas();
	canvas.fillStyle = COLORS.grass;
	canvas.fillRect(0, 0, width * zoom, height * zoom);
	canvas.fillStyle = COLORS.street;
	canvas.fillRect(0, streetRow * zoom, width * zoom, margin * zoom);

	let building = {
		id: `wiki-${id}`,
		type: id,
		x: margin,
		y: margin,
		width: type.width,
		height: type.height,
		status: "operating",
	} as Building;
	let box = {
		x: margin * zoom,
		y: margin * zoom,
		width: type.width * zoom,
		height: type.height * zoom,
	};
	let view = viewOf(width, height, streetRow);
	drawBuildingShadow(canvas.context, view, building, box, zoom);
	drawBuildingArt(canvas.context, { view, zoom, parks: new Set() }, building, box);
	return canvas.toSVG(width * zoom, height * zoom);
}
