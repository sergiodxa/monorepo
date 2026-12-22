/**
 * The city limits as the map draws them: every tile beyond them dimmed, the band just outside
 * the edge a shade darker so the border reads at any zoom. One pixel per tile, painted again
 * only when the territory layer changes, so a whole 1,420-tile map costs one image per frame.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Rect } from "~/app/services/simulation/geometry";

import type { Camera } from "./camera";
import type { WorldView } from "./view";

import { worldToScreen } from "./camera";

/** The dimming over land beyond the limits, as red, green, blue and alpha bytes. */
const BEYOND = [28, 36, 48, 107] as const;

/** The darker band on the tiles just outside the city's edge. */
const EDGE = [28, 36, 48, 170] as const;

/** A view's painted limits and the territory revision they were painted at. */
interface LimitsImage {
	revision: number;
	image: OffscreenCanvas;
}

/** Each view's painted limits, dropped along with the view. */
const IMAGES = new WeakMap<WorldView, LimitsImage>();

/**
 * The RGBA bytes of the limits, one pixel per tile: clear over the city, dimmed beyond it and
 * darker on a tile beyond that touches the city on a side.
 */
export function limitsPixels(view: WorldView): Uint8ClampedArray<ArrayBuffer> {
	let { width, height } = view;
	let territory = view.layers.territory;
	let pixels = new Uint8ClampedArray(width * height * 4);
	let city = (x: number, y: number) =>
		x >= 0 && y >= 0 && x < width && y < height && territory.get({ x, y }) === 0;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			if (city(x, y)) continue;
			let edge = city(x - 1, y) || city(x + 1, y) || city(x, y - 1) || city(x, y + 1);
			pixels.set(edge ? EDGE : BEYOND, (y * width + x) * 4);
		}
	}
	return pixels;
}

/** The view's limits image, or null for an open world where the city holds every tile. */
function limitsImage(view: WorldView): OffscreenCanvas | null {
	if (view.limits === null || view.layers.territory === undefined) return null;
	let cached = IMAGES.get(view);
	if (cached !== undefined && cached.revision === view.limitsRevision) return cached.image;
	let image = new OffscreenCanvas(view.width, view.height);
	image.getContext("2d")?.putImageData(new ImageData(limitsPixels(view), view.width), 0, 0);
	IMAGES.set(view, { revision: view.limitsRevision, image });
	return image;
}

/** Draws the limits over the visible `area`; nothing in an open world. */
export function drawLimits(
	context: CanvasRenderingContext2D,
	view: WorldView,
	camera: Camera,
	area: Rect,
) {
	let image = limitsImage(view);
	if (image === null) return;
	let corner = worldToScreen(camera, area);
	context.imageSmoothingEnabled = false;
	context.drawImage(
		image,
		area.x,
		area.y,
		area.width,
		area.height,
		corner.x,
		corner.y,
		area.width * camera.zoom,
		area.height * camera.zoom,
	);
}

/**
 * Who holds `tile` when it lies beyond the city limits, by the name the view gives its
 * territory; null inside the limits or in an open world.
 */
export function holderOf(view: WorldView, tile: { x: number; y: number }): string | null {
	if (view.limits === null || view.layers.territory === undefined) return null;
	let index = view.layers.territory.get(tile);
	if (index === 0) return null;
	return view.limits[index]?.name ?? null;
}
