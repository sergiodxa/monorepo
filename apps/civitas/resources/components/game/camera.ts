/**
 * The renderer's camera: a top-down orthographic view over the tile grid, with the math that
 * converts between screen pixels and tile coordinates. Pure functions over plain values keep
 * pointer handling, zooming and culling testable without a canvas.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Point, Rect } from "~/app/services/simulation/geometry";

/**
 * Where the view looks: `x`/`y` is the world position, in fractional tiles, drawn at the
 * viewport's top-left corner, and `zoom` is how many screen pixels one tile spans.
 */
export interface Camera {
	x: number;
	y: number;
	zoom: number;
}

/** The drawing surface's size in CSS pixels. */
export interface Viewport {
	width: number;
	height: number;
}

/** The farthest zoom-out, in pixels per tile; below it tiles stop being distinguishable. */
export const MIN_ZOOM = 2;

/** The closest zoom-in, in pixels per tile. */
export const MAX_ZOOM = 64;

/** Bounds `zoom` to the supported range, so every camera this module returns is drawable. */
function clampZoom(zoom: number): number {
	return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

/** The fractional world position under a screen point, such as the pointer. */
export function screenToWorld(camera: Camera, point: Point): Point {
	return { x: camera.x + point.x / camera.zoom, y: camera.y + point.y / camera.zoom };
}

/** The screen pixel where a world position is drawn; the inverse of `screenToWorld`. */
export function worldToScreen(camera: Camera, point: Point): Point {
	return { x: (point.x - camera.x) * camera.zoom, y: (point.y - camera.y) * camera.zoom };
}

/** The integer tile under a screen point, flooring so negative positions pick the tile west/north. */
export function screenToTile(camera: Camera, point: Point): Point {
	let world = screenToWorld(camera, point);
	return { x: Math.floor(world.x), y: Math.floor(world.y) };
}

/**
 * Moves the view by a drag of `dx`/`dy` screen pixels; the world follows the pointer, so
 * dragging right moves the camera west.
 */
export function pan(camera: Camera, dx: number, dy: number): Camera {
	return { x: camera.x - dx / camera.zoom, y: camera.y - dy / camera.zoom, zoom: camera.zoom };
}

/**
 * Scales the zoom by `factor`, clamped to `MIN_ZOOM`..`MAX_ZOOM`, keeping the world point under
 * `screenPoint` fixed on screen so zooming follows the cursor.
 */
export function zoomAt(camera: Camera, screenPoint: Point, factor: number): Camera {
	let anchor = screenToWorld(camera, screenPoint);
	let zoom = clampZoom(camera.zoom * factor);
	return { x: anchor.x - screenPoint.x / zoom, y: anchor.y - screenPoint.y / zoom, zoom };
}

/** A camera at `zoom` (clamped) with `worldPoint` at the viewport's center. */
export function centerOn(viewport: Viewport, worldPoint: Point, zoom: number): Camera {
	let clamped = clampZoom(zoom);
	return {
		x: worldPoint.x - viewport.width / 2 / clamped,
		y: worldPoint.y - viewport.height / 2 / clamped,
		zoom: clamped,
	};
}

/**
 * A camera showing the whole `worldWidth` by `worldHeight` map centered in the viewport, at the
 * largest zoom that fits; a map too large for `MIN_ZOOM` stays centered and overflows.
 */
export function fitToWorld(viewport: Viewport, worldWidth: number, worldHeight: number): Camera {
	let zoom = Math.min(viewport.width / worldWidth, viewport.height / worldHeight);
	return centerOn(viewport, { x: worldWidth / 2, y: worldHeight / 2 }, zoom);
}

/**
 * The camera moved the least so the map covers the whole viewport: zoomed in until the map fills
 * it, and slid back from any edge, so the player never sees past the map's end.
 */
export function clampToWorld(
	camera: Camera,
	viewport: Viewport,
	worldWidth: number,
	worldHeight: number,
): Camera {
	if (viewport.width === 0 || viewport.height === 0) return camera;
	let cover = Math.max(viewport.width / worldWidth, viewport.height / worldHeight);
	let zoom = Math.min(Math.max(camera.zoom, cover, MIN_ZOOM), Math.max(MAX_ZOOM, cover));
	let x = Math.min(Math.max(camera.x, 0), worldWidth - viewport.width / zoom);
	let y = Math.min(Math.max(camera.y, 0), worldHeight - viewport.height / zoom);
	if (x === camera.x && y === camera.y && zoom === camera.zoom) return camera;
	return { x, y, zoom };
}

/**
 * The tiles at least partly on screen, clamped to the map, so the renderer draws only those;
 * an empty rect (zero width or height) means the view is entirely off the map.
 */
export function visibleTiles(
	camera: Camera,
	viewport: Viewport,
	worldWidth: number,
	worldHeight: number,
): Rect {
	let left = Math.max(0, Math.floor(camera.x));
	let top = Math.max(0, Math.floor(camera.y));
	let right = Math.min(worldWidth, Math.ceil(camera.x + viewport.width / camera.zoom));
	let bottom = Math.min(worldHeight, Math.ceil(camera.y + viewport.height / camera.zoom));
	let x = Math.min(left, worldWidth);
	let y = Math.min(top, worldHeight);
	return { x, y, width: Math.max(0, right - x), height: Math.max(0, bottom - y) };
}

/**
 * The camera that shows world `rect` inside `free`, the screen area panels leave uncovered: the
 * same camera when it already does, else `rect` centred there at the current zoom, zoomed out
 * only when `zoomOut` allows and it would not fit; null when it does not fit and may not zoom out.
 */
export function frameRect(camera: Camera, rect: Rect, free: Rect, zoomOut: boolean): Camera | null {
	let fit = Math.min(free.width / rect.width, free.height / rect.height);
	if (fit < camera.zoom && !zoomOut) return null;
	let zoom = fit < camera.zoom ? clampZoom(fit) : camera.zoom;
	let start = worldToScreen(camera, rect);
	let inside =
		zoom === camera.zoom &&
		start.x >= free.x &&
		start.y >= free.y &&
		start.x + rect.width * zoom <= free.x + free.width &&
		start.y + rect.height * zoom <= free.y + free.height;
	if (inside) return camera;
	return {
		x: rect.x + rect.width / 2 - (free.x + free.width / 2) / zoom,
		y: rect.y + rect.height / 2 - (free.y + free.height / 2) / zoom,
		zoom,
	};
}
