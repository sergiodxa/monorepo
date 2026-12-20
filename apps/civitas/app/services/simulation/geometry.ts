/**
 * Integer tile geometry: points, axis-aligned rectangles and the paths roads follow. Every
 * spatial rule in the engine (footprints, overlap, adjacency) is phrased in these terms, so
 * a footprint means the same thing to construction, development and the renderer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A tile coordinate: `x` grows east, `y` grows south. */
export interface Point {
	x: number;
	y: number;
}

/** A tile rectangle anchored at its north-west tile, `width` by `height` tiles. */
export interface Rect {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** The four orthogonal steps, in the fixed order every neighbour walk uses. */
const STEPS: ReadonlyArray<Point> = [
	{ x: 0, y: -1 },
	{ x: 1, y: 0 },
	{ x: 0, y: 1 },
	{ x: -1, y: 0 },
];

/** Whether two rectangles share at least one tile; touching edges do not overlap. */
export function rectsOverlap(a: Rect, b: Rect): boolean {
	return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/** Whether `point` lies on one of `rect`'s tiles. */
export function rectContains(rect: Rect, point: Point): boolean {
	return (
		point.x >= rect.x &&
		point.y >= rect.y &&
		point.x < rect.x + rect.width &&
		point.y < rect.y + rect.height
	);
}

/** Whether every tile of `inner` is also a tile of `outer`. */
export function rectInside(outer: Rect, inner: Rect): boolean {
	return (
		inner.x >= outer.x &&
		inner.y >= outer.y &&
		inner.x + inner.width <= outer.x + outer.width &&
		inner.y + inner.height <= outer.y + outer.height
	);
}

/**
 * Every tile of `rect`, row by row from the north-west corner, so any loop over a footprint
 * visits tiles in the same order on every run.
 *
 * @yields Each tile of the rectangle.
 */
export function* rectTiles(rect: Rect): Generator<Point> {
	for (let y = rect.y; y < rect.y + rect.height; y++) {
		for (let x = rect.x; x < rect.x + rect.width; x++) yield { x, y };
	}
}

/** The rectangle spanning two corner tiles, in whichever order they were picked. */
export function rectFromCorners(a: Point, b: Point): Rect {
	let x = Math.min(a.x, b.x);
	let y = Math.min(a.y, b.y);
	return { x, y, width: Math.abs(a.x - b.x) + 1, height: Math.abs(a.y - b.y) + 1 };
}

/**
 * The orthogonal neighbours of `point`, north, east, south and west, including ones outside
 * any map; callers bound-check against their own grid.
 */
export function neighbors(point: Point): Point[] {
	return STEPS.map((step) => ({ x: point.x + step.x, y: point.y + step.y }));
}

/**
 * The tiles just outside `rect`'s four edges, without its corners: the tiles a footprint
 * touches orthogonally, which is where a building reaches a road.
 */
export function rectEdgeNeighbors(rect: Rect): Point[] {
	let tiles: Point[] = [];
	for (let x = rect.x; x < rect.x + rect.width; x++) {
		tiles.push({ x, y: rect.y - 1 }, { x, y: rect.y + rect.height });
	}
	for (let y = rect.y; y < rect.y + rect.height; y++) {
		tiles.push({ x: rect.x - 1, y }, { x: rect.x + rect.width, y });
	}
	return tiles;
}

/**
 * The tiles of an L-shaped path from `from` to `to`: along the longer axis first, then the
 * other, both ends included. A straight drag yields a straight line.
 */
export function orthogonalPath(from: Point, to: Point): Point[] {
	let path: Point[] = [];
	let horizontalFirst = Math.abs(to.x - from.x) >= Math.abs(to.y - from.y);
	let corner = horizontalFirst ? { x: to.x, y: from.y } : { x: from.x, y: to.y };
	walk(from, corner, path);
	walk(corner, to, path);
	path.push(to);
	return path;
}

/** Appends the tiles from `start` up to, but not including, `end` along one axis. */
function walk(start: Point, end: Point, into: Point[]) {
	let dx = Math.sign(end.x - start.x);
	let dy = Math.sign(end.y - start.y);
	let x = start.x;
	let y = start.y;
	while (x !== end.x || y !== end.y) {
		into.push({ x, y });
		x += dx;
		y += dy;
	}
}

/** A stable string key for a tile, for sets and maps keyed by position. */
export function tileKey(point: Point): string {
	return `${point.x},${point.y}`;
}
