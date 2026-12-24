/**
 * The frame a public building is drawn in and the parts it is drawn from. A drawing is laid out in tiles
 * with its front along the bottom, whichever way the lot faces, and names its solids with their heights, so
 * the shadow on the ground and the roofs above it come from one plan. Parts drop detail as tiles shrink.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Building } from "~/app/services/simulation/types";

import type { Box, Side } from "./drawing";

import {
	FACING,
	GROUND_SHADOW,
	LONGEST_SHADOW,
	SUN,
	fill,
	flatRoof,
	pitchedRoof,
	rooftopBox,
	tree,
	variant,
} from "./drawing";

/** Screen pixels a tile needs before a drawing shows ribs, vents, car windows and the like. */
const DETAIL_ZOOM = 14;

/** The closest two repeated lines are drawn, in pixels, so a pattern never turns into a grey smear. */
const LEAST_GAP = 3.5;

/** A point in the lot's frame, in tiles. */
export type Spot = readonly [x: number, y: number];

/** A building's lot as its drawing sees it: `width` × `height` tiles, its front along the bottom. */
export interface Lot {
	context: CanvasRenderingContext2D;
	id: string;
	width: number;
	height: number;
	/** The lot on screen. */
	box: Box;
	/** Pixels a tile takes. */
	unit: number;
	/** Metres a tile spans, which turns a height into the length of its shadow. */
	metres: number;
	/** The way the frame is turned, in radians. */
	angle: number;
	/** Whether tiles are large enough for small things. */
	detailed: boolean;
	/** The colour of the river or sea the lot stands by. */
	water: string;
}

/** The footprint of something that stands up, in the lot's frame: a box or a circle by its centre. */
export type Shape =
	| { x: number; y: number; width: number; height: number }
	| { x: number; y: number; radius: number };

/** Something with height: it casts a shadow as long as it is tall and is painted over every shadow. */
export interface Solid {
	shape: Shape;
	metres: number;
	paint(lot: Lot): void;
	/** Whether its shadow also falls on the solids listed before it, as a chimney's does on its hall. */
	towers?: boolean;
}

/** One building's drawing: what lies on the ground, what stands on it, and what goes over all of it. */
export interface Plan {
	ground(lot: Lot): void;
	solids: ReadonlyArray<Solid>;
	over?(lot: Lot): void;
}

/**
 * The frame `building` is drawn in. A lot longer one way than the other turns only by half a turn, so a
 * layout keeps its proportions and its front stays along the side it was drawn for.
 */
export function lotOf(
	context: CanvasRenderingContext2D,
	building: Building,
	box: Box,
	front: Side,
	tileMetres: number,
	water: string,
): Lot {
	let square = building.width === building.height;
	let side: Side = square || front === "south" || front === "north" ? front : "south";
	let unit = box.width / building.width;
	return {
		context,
		id: building.id,
		width: building.width,
		height: building.height,
		box,
		unit,
		metres: tileMetres,
		angle: FACING[side],
		detailed: unit >= DETAIL_ZOOM,
		water,
	};
}

/** Where a spot of the lot's frame falls on screen. */
export function spot(lot: Lot, x: number, y: number): { x: number; y: number } {
	let cos = Math.round(Math.cos(lot.angle));
	let sin = Math.round(Math.sin(lot.angle));
	let dx = (x - lot.width / 2) * lot.unit;
	let dy = (y - lot.height / 2) * lot.unit;
	return {
		x: lot.box.x + lot.box.width / 2 + dx * cos - dy * sin,
		y: lot.box.y + lot.box.height / 2 + dx * sin + dy * cos,
	};
}

/** Where a rectangle of the lot's frame falls on screen. */
export function place(lot: Lot, x: number, y: number, width: number, height: number): Box {
	let a = spot(lot, x, y);
	let b = spot(lot, x + width, y + height);
	return {
		x: Math.min(a.x, b.x),
		y: Math.min(a.y, b.y),
		width: Math.abs(a.x - b.x),
		height: Math.abs(a.y - b.y),
	};
}

/** A small whole number read from the building's id, for the choices one drawing makes. */
export function pick(lot: Lot, choices: number, salt: string): number {
	return variant(`${lot.id}:${salt}`, choices);
}

/** A stream of numbers from 0 to 1 read from the building's id, the same on every draw. */
export function noise(lot: Lot, salt: string): () => number {
	let state = variant(`${lot.id}:${salt}`, 4294967295);
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
		mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
		return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
	};
}

/** The step between repeated lines that are ideally `ideal` tiles apart, wider while tiles are small. */
export function pitch(lot: Lot, ideal: number): number {
	return Math.max(ideal, LEAST_GAP / lot.unit);
}

/** A line's width in pixels for one `tiles` wide, never thinner than `least`. */
export function thick(lot: Lot, tiles: number, least = 1): number {
	return Math.max(least, tiles * lot.unit);
}

/** Paints the whole lot in `color`. */
export function ground(lot: Lot, color: string) {
	fill(lot.context, lot.box, color);
}

/** A flat rectangle on the ground or a roof, its corners rounded by `round` tiles. */
export function patch(
	lot: Lot,
	x: number,
	y: number,
	width: number,
	height: number,
	color: string,
	round = 0,
) {
	let box = place(lot, x, y, width, height);
	if (round === 0) {
		fill(lot.context, box, color);
		return;
	}
	lot.context.fillStyle = color;
	lot.context.beginPath();
	lot.context.roundRect(box.x, box.y, box.width, box.height, round * lot.unit);
	lot.context.fill();
}

/** The outline of a rectangle, drawn `width` tiles wide. */
export function outline(
	lot: Lot,
	x: number,
	y: number,
	across: number,
	down: number,
	color: string,
	width = 0.04,
) {
	let box = place(lot, x, y, across, down);
	lot.context.strokeStyle = color;
	lot.context.lineWidth = thick(lot, width);
	lot.context.strokeRect(box.x, box.y, box.width, box.height);
}

/** A filled circle. */
export function disc(lot: Lot, x: number, y: number, radius: number, color: string) {
	let at = spot(lot, x, y);
	lot.context.fillStyle = color;
	lot.context.beginPath();
	lot.context.arc(at.x, at.y, radius * lot.unit, 0, Math.PI * 2);
	lot.context.fill();
}

/** A circle's outline, `width` tiles wide. */
export function ring(lot: Lot, x: number, y: number, radius: number, color: string, width: number) {
	let at = spot(lot, x, y);
	lot.context.strokeStyle = color;
	lot.context.lineWidth = thick(lot, width);
	lot.context.beginPath();
	lot.context.arc(at.x, at.y, radius * lot.unit, 0, Math.PI * 2);
	lot.context.stroke();
}

/** Lines through each list of spots, drawn in one stroke `width` tiles wide. */
export function lines(
	lot: Lot,
	runs: ReadonlyArray<ReadonlyArray<Spot>>,
	color: string,
	width: number,
	least = 1,
) {
	let { context } = lot;
	context.strokeStyle = color;
	context.lineWidth = thick(lot, width, least);
	context.beginPath();
	for (let run of runs) {
		run.forEach(([x, y], index) => {
			let at = spot(lot, x, y);
			if (index === 0) context.moveTo(at.x, at.y);
			else context.lineTo(at.x, at.y);
		});
	}
	context.stroke();
}

/** A trodden track through each spot, as wide where it turns and ends as along its way. */
export function track(lot: Lot, run: ReadonlyArray<Spot>, color: string, width: number) {
	lines(lot, [run], color, width);
	for (let [x, y] of run) disc(lot, x, y, width / 2, color);
}

/** A filled polygon. */
export function polygon(lot: Lot, points: ReadonlyArray<Spot>, color: string) {
	let { context } = lot;
	context.fillStyle = color;
	context.beginPath();
	points.forEach(([x, y], index) => {
		let at = spot(lot, x, y);
		if (index === 0) context.moveTo(at.x, at.y);
		else context.lineTo(at.x, at.y);
	});
	context.closePath();
	context.fill();
}

/** Many rectangles of one colour in a single fill, so a field of them costs one call. */
export function rects(lot: Lot, items: ReadonlyArray<Box>, color: string) {
	let { context } = lot;
	context.fillStyle = color;
	context.beginPath();
	for (let item of items) {
		let box = place(lot, item.x, item.y, item.width, item.height);
		context.rect(box.x, box.y, box.width, box.height);
	}
	context.fill();
}

/** A tree standing on the lot. */
export function plant(lot: Lot, x: number, y: number, radius: number) {
	let at = spot(lot, x, y);
	tree(lot.context, at.x, at.y, radius * lot.unit);
}

/** Trees at each spot, their crowns a little apart in size. */
export function grove(lot: Lot, spots: ReadonlyArray<Spot>, radius: number) {
	spots.forEach(([x, y], index) => plant(lot, x, y, radius * (0.85 + ((index * 7) % 4) * 0.1)));
}

/** A fence round a rectangle: a thin line, with posts once they can be told apart. */
export function fence(lot: Lot, x: number, y: number, width: number, height: number) {
	outline(lot, x, y, width, height, "rgba(60, 66, 70, 0.55)", 0.03);
}

/** The painted lines between `count` parking stalls, each `width` × `depth` tiles. */
export function stalls(
	lot: Lot,
	x: number,
	y: number,
	count: number,
	width: number,
	depth: number,
) {
	let runs = Array.from({ length: count + 1 }, (_, index): Spot[] => [
		[x + index * width, y],
		[x + index * width, y + depth],
	]);
	lines(lot, runs, "rgba(255, 255, 255, 0.7)", 0.03);
}

/** Car paint. */
const PAINT: ReadonlyArray<string> = ["#c0392b", "#f2f2f2", "#2c3e50", "#aeb6bb", "#2e86c1"];

/** A car park: tarmac with `count` stalls in a row, about two thirds of them taken. */
export function parking(lot: Lot, x: number, y: number, count: number, salt: string) {
	let next = noise(lot, salt);
	patch(lot, x, y, count * 0.32, 0.62, "#8d9297");
	if (lot.detailed) stalls(lot, x, y + 0.04, count, 0.32, 0.5);
	for (let index = 0; index < count; index++) {
		let taken = next() < 0.65;
		let color = PAINT[Math.floor(next() * PAINT.length)]!;
		if (taken) car(lot, x + index * 0.32 + 0.07, y + 0.08, color);
	}
}

/** A parked car, nose to the front of the lot or away from it. */
function car(lot: Lot, x: number, y: number, color: string) {
	patch(lot, x + 0.02, y + 0.02, 0.18, 0.42, "rgba(0, 0, 0, 0.22)", 0.05);
	patch(lot, x, y, 0.18, 0.42, color, 0.05);
	if (!lot.detailed) return;
	patch(lot, x + 0.025, y + 0.1, 0.13, 0.08, "rgba(30, 45, 60, 0.75)");
	patch(lot, x + 0.025, y + 0.29, 0.13, 0.05, "rgba(30, 45, 60, 0.75)");
}

/** The way a vehicle points in the lot's frame. */
export type Heading = "up" | "down" | "left" | "right";

/** A long vehicle's body, `length` × `breadth` tiles from its top-left corner, and where its nose is. */
export function vehicle(
	lot: Lot,
	at: Spot,
	heading: Heading,
	size: { length: number; breadth: number },
	paint: (part: (from: number, to: number, color: string, inset?: number) => void) => void,
) {
	let [x, y] = at;
	let { length, breadth } = size;
	let upright = heading === "up" || heading === "down";
	let cast = lot.unit * 0.05;
	let body = place(lot, x, y, upright ? breadth : length, upright ? length : breadth);
	fill(
		lot.context,
		{ ...body, x: body.x + cast * SUN.x, y: body.y + cast * SUN.y },
		"rgba(20, 24, 26, 0.3)",
	);
	paint((from, to, color, inset = 0) => {
		let flipped = heading === "down" || heading === "right";
		let start = (flipped ? 1 - to : from) * length;
		let span = (to - from) * length;
		let side = breadth * inset;
		if (upright) patch(lot, x + side, y + start, breadth - side * 2, span, color);
		else patch(lot, x + start, y + side, span, breadth - side * 2, color);
	});
}

/** A refuse lorry: a coloured cab and a pale packer body with its hopper at the back. */
export function refuseTruck(lot: Lot, at: Spot, heading: Heading, cab = "#3f8f5b") {
	vehicle(lot, at, heading, { length: 0.86, breadth: 0.3 }, (part) => {
		part(0, 1, "#eef1ee");
		part(0, 0.27, cab);
		if (lot.detailed) {
			part(0.06, 0.13, "#24343d", 0.12);
			part(0.27, 0.31, "#5c666b");
			part(0.48, 0.52, "#cbd2cd");
			part(0.65, 0.69, "#cbd2cd");
		}
		part(0.84, 1, "#59646a", 0.08);
	});
}

/** A tipper with an open load of `load`. */
export function tipper(lot: Lot, at: Spot, heading: Heading, cab: string, load: string) {
	vehicle(lot, at, heading, { length: 0.8, breadth: 0.3 }, (part) => {
		part(0, 1, "#a9b0b3");
		part(0, 0.28, cab);
		if (lot.detailed) part(0.07, 0.14, "#24343d", 0.12);
		part(0.36, 0.95, load, 0.14);
	});
}

/** A city bus: its livery with a pale roof, an air unit and a windscreen. */
export function bus(lot: Lot, at: Spot, heading: Heading, livery: string) {
	vehicle(lot, at, heading, { length: 1.08, breadth: 0.3 }, (part) => {
		part(0, 1, livery);
		part(0.12, 0.94, "#f1eee6", 0.2);
		if (!lot.detailed) return;
		part(0.02, 0.07, "#24343d", 0.08);
		part(0.3, 0.46, "#c3c8ca", 0.28);
		part(0.68, 0.76, livery, 0.2);
	});
}

/** An ambulance: white, with a red band and a blue light. */
export function ambulance(lot: Lot, at: Spot, heading: Heading) {
	vehicle(lot, at, heading, { length: 0.62, breadth: 0.27 }, (part) => {
		part(0, 1, "#ffffff");
		part(0.4, 0.55, "#d63a2f");
		if (!lot.detailed) return;
		part(0.14, 0.24, "#24343d", 0.12);
		part(0.29, 0.34, "#2f7fd8", 0.15);
	});
}

/** A flat-topped skip or container. */
export function skip(lot: Lot, x: number, y: number, color: string, width = 0.56, height = 0.3) {
	patch(lot, x + 0.04, y + 0.03, width, height, "rgba(20, 24, 26, 0.28)");
	patch(lot, x, y, width, height, color);
	if (lot.detailed)
		patch(lot, x + 0.05, y + 0.05, width - 0.1, height - 0.1, "rgba(0, 0, 0, 0.28)");
}

/**
 * Points round an uneven blob, `radiusX` × `radiusY` tiles, its bumps read from the building's id;
 * the same `salt` at another size gives a blob that nests in the first.
 */
export function blob(
	lot: Lot,
	x: number,
	y: number,
	radiusX: number,
	radiusY: number,
	salt: string,
	rough = 0.1,
): Spot[] {
	let next = noise(lot, salt);
	let [two, three, five] = [next() * 6.28, next() * 6.28, next() * 6.28];
	return Array.from({ length: 60 }, (_, index): Spot => {
		let turn = (index / 60) * Math.PI * 2;
		let reach =
			1 +
			rough *
				(Math.sin(turn * 2 + two) +
					0.7 * Math.sin(turn * 3 + three) +
					0.4 * Math.sin(turn * 5 + five));
		return [x + Math.cos(turn) * radiusX * reach, y + Math.sin(turn) * radiusY * reach];
	});
}

/** Points moved `by` tiles away from the sun as it stands on screen, or toward it when negative. */
export function awayFromSun(lot: Lot, points: ReadonlyArray<Spot>, by: number): Spot[] {
	let cos = Math.round(Math.cos(lot.angle));
	let sin = Math.round(Math.sin(lot.angle));
	let dx = (SUN.x * cos + SUN.y * sin) * by;
	let dy = (SUN.y * cos - SUN.x * sin) * by;
	return points.map(([x, y]): Spot => [x + dx, y + dy]);
}

/**
 * A mound seen from above: each step up is a smaller blob with its shaded side toward the lower right and
 * its lit side toward the sun.
 */
export function mound(
	lot: Lot,
	at: { x: number; y: number; radiusX: number; radiusY: number; salt: string; rough?: number },
	colors: { shade: string; steps: ReadonlyArray<string>; lit: string },
) {
	let count = colors.steps.length;
	colors.steps.forEach((color, step) => {
		let size = 1 - (step / count) * 0.8;
		let points = blob(
			lot,
			at.x,
			at.y,
			at.radiusX * size,
			at.radiusY * size,
			at.salt,
			at.rough ?? 0.08,
		);
		let drop = Math.min(at.radiusX, at.radiusY) * 0.045;
		polygon(lot, awayFromSun(lot, points, drop), colors.shade);
		polygon(lot, awayFromSun(lot, points, -drop * 0.6), colors.lit);
		polygon(lot, points, color);
	});
}

/** Specks of `colors` strewn over an ellipse, thicker toward its middle; fewer while tiles are small. */
export function litter(
	lot: Lot,
	at: { x: number; y: number; radiusX: number; radiusY: number; salt: string },
	perTile: number,
	size: number,
	colors: ReadonlyArray<string>,
) {
	let next = noise(lot, at.salt);
	let area = Math.PI * at.radiusX * at.radiusY;
	let speck = Math.max(size, 1.5 / lot.unit);
	let count = Math.min(area * perTile, (area * 0.35) / (speck * speck), 900);
	let groups = colors.map((): Box[] => []);
	for (let index = 0; index < count; index++) {
		let turn = next() * Math.PI * 2;
		let reach = Math.sqrt(next()) * 0.94;
		let wide = speck * (0.6 + next() * 0.8);
		let x = at.x + Math.cos(turn) * reach * at.radiusX;
		let y = at.y + Math.sin(turn) * reach * at.radiusY;
		groups[index % colors.length]!.push({
			x,
			y,
			width: wide,
			height: speck * (0.6 + next() * 0.6),
		});
	}
	groups.forEach((group, index) => rects(lot, group, colors[index]!));
}

/** The colours of a pitched metal or tiled roof: the slope in the sun, side-on, and in shade. */
export type RoofTones = readonly [lit: string, side: string, shade: string];

/** The roofs public buildings share. */
export const ROOFS = {
	steel: ["#d9dee1", "#c5cbcf", "#adb5ba"],
	blue: ["#8fb3cc", "#7a9fba", "#648aa6"],
	green: ["#8fb79a", "#7aa386", "#648c71"],
	brick: ["#cd6a51", "#b95842", "#9c4836"],
	slate: ["#8b98a5", "#768492", "#606d7a"],
	sand: ["#e3d5b4", "#d0c09b", "#b7a680"],
	white: ["#f7f8f6", "#e6e9e8", "#d2d7d8"],
} as const satisfies Record<string, RoofTones>;

/** A long hall under a shallow pitched roof, ribbed, with rooflights over its `lights` bays. */
export function hall(
	x: number,
	y: number,
	width: number,
	height: number,
	metres: number,
	tones: RoofTones,
	lights = 0,
): Solid {
	return {
		shape: { x, y, width, height },
		metres,
		paint(lot) {
			let { context } = lot;
			let box = place(lot, x, y, width, height);
			pitchedRoof(context, box, false, 0, tones);
			let wide = box.width >= box.height;
			let long = wide ? box.width : box.height;
			let short = wide ? box.height : box.width;
			let bar = (at: number, from: number, across: number, down: number): Box =>
				wide
					? { x: box.x + at, y: box.y + from, width: across, height: down }
					: { x: box.x + from, y: box.y + at, width: down, height: across };
			if (lot.detailed) {
				let step = Math.max(LEAST_GAP, lot.unit * 0.2);
				context.strokeStyle = "rgba(30, 40, 48, 0.1)";
				context.lineWidth = 1;
				context.beginPath();
				for (let at = step; at < long - 1; at += step) {
					let rib = bar(at, 0, 0, short);
					context.moveTo(rib.x, rib.y);
					context.lineTo(rib.x + rib.width, rib.y + rib.height);
				}
				context.stroke();
			}
			if (lights > 0 && short > 10) {
				let bay = long / lights;
				for (let index = 0; index < lights; index++) {
					for (let from of [0.16, 0.6]) {
						fill(
							context,
							bar(bay * (index + 0.38), short * from, bay * 0.24, short * 0.24),
							"rgba(222, 238, 246, 0.8)",
						);
					}
				}
			}
			let ridge = bar(0, short / 2 - 0.5, long, Math.max(1, lot.unit * 0.05));
			fill(context, ridge, "rgba(255, 255, 255, 0.45)");
		},
	};
}

/** The deck and parapet of a flat roof. */
export interface Deck {
	deck: string;
	edge: string;
}

/** Flat roofs public buildings share. */
export const DECKS = {
	white: { deck: "#f3f4f1", edge: "#c6ccce" },
	concrete: { deck: "#d3d5d1", edge: "#a5a9a7" },
	sand: { deck: "#e6dcc4", edge: "#bfae8a" },
	brick: { deck: "#c9705a", edge: "#93422f" },
	glass: { deck: "#a9c8d9", edge: "#5e8399" },
	dark: { deck: "#9aa2a7", edge: "#6d767b" },
} as const satisfies Record<string, Deck>;

/** A block under a flat roof, with `units` air handlers in a row along its back. */
export function slab(
	x: number,
	y: number,
	width: number,
	height: number,
	metres: number,
	deck: Deck,
	units = 0,
): Solid {
	return {
		shape: { x, y, width, height },
		metres,
		paint(lot) {
			flatRoof(lot.context, place(lot, x, y, width, height), deck.deck, deck.edge);
			let size = Math.min(0.3, height * 0.28, (width * 0.7) / Math.max(1, units));
			if (size * lot.unit < 3) return;
			for (let index = 0; index < units; index++) {
				rooftopBox(
					lot.context,
					place(lot, x + width * 0.12 + index * size * 1.5, y + height * 0.14, size, size * 0.8),
				);
			}
		},
	};
}

/** A closed round tank from above: a pale roof with its seams, lit toward the sun. */
export function tank(
	x: number,
	y: number,
	radius: number,
	metres: number,
	color = "#e3e7e8",
): Solid {
	return {
		shape: { x, y, radius },
		metres,
		towers: true,
		paint(lot) {
			disc(lot, x, y, radius, "#98a2a7");
			disc(lot, x, y, radius * 0.94, color);
			let [lit] = awayFromSun(lot, [[x, y]], -radius * 0.2) as [Spot];
			disc(lot, lit[0], lit[1], radius * 0.62, "rgba(255, 255, 255, 0.4)");
			if (lot.detailed && radius * lot.unit > 14) {
				let seams = Array.from({ length: 12 }, (_, index): Spot[] => {
					let turn = (index / 12) * Math.PI * 2;
					return [
						[x + Math.cos(turn) * radius * 0.14, y + Math.sin(turn) * radius * 0.14],
						[x + Math.cos(turn) * radius * 0.92, y + Math.sin(turn) * radius * 0.92],
					];
				});
				lines(lot, seams, "rgba(70, 84, 92, 0.22)", 0.02);
			}
			disc(lot, x, y, radius * 0.12, "#8b969c");
		},
	};
}

/** A chimney from above: its rim, a red band when it is tall enough to need one, and its dark mouth. */
export function chimney(
	x: number,
	y: number,
	radius: number,
	metres: number,
	banded = true,
): Solid {
	return {
		shape: { x, y, radius },
		metres,
		towers: true,
		paint(lot) {
			disc(lot, x, y, radius, "#8d8883");
			disc(lot, x, y, radius * 0.92, banded ? "#d2483b" : "#d5d2cb");
			disc(lot, x, y, radius * 0.7, "#efece5");
			disc(lot, x, y, radius * 0.5, "#38322f");
		},
	};
}

/** A bank of cooling fans in `columns` × `rows`, each a dark blade ring in its own cell. */
export function fans(
	x: number,
	y: number,
	width: number,
	height: number,
	metres: number,
	columns: number,
	rows: number,
): Solid {
	return {
		shape: { x, y, width, height },
		metres,
		towers: true,
		paint(lot) {
			flatRoof(lot.context, place(lot, x, y, width, height), "#cfd4d6", "#8d979c");
			let across = width / columns;
			let down = height / rows;
			let radius = Math.min(across, down) * 0.38;
			for (let row = 0; row < rows; row++) {
				for (let column = 0; column < columns; column++) {
					let centreX = x + across * (column + 0.5);
					let centreY = y + down * (row + 0.5);
					disc(lot, centreX, centreY, radius, "#f0f2f2");
					disc(lot, centreX, centreY, radius * 0.84, "#5a656b");
					if (!lot.detailed || radius * lot.unit < 6) continue;
					let blades = [0.4, 1.45, 2.5].map((turn): Spot[] => [
						[centreX - Math.cos(turn) * radius * 0.78, centreY - Math.sin(turn) * radius * 0.78],
						[centreX + Math.cos(turn) * radius * 0.78, centreY + Math.sin(turn) * radius * 0.78],
					]);
					lines(lot, blades, "#8f9ba1", radius * 0.16);
					disc(lot, centreX, centreY, radius * 0.18, "#cfd4d6");
				}
			}
		},
	};
}

/** The length of a shadow in tiles for something `metres` tall. */
function shadowOf(lot: Lot, metres: number): number {
	return Math.min(LONGEST_SHADOW, metres / lot.metres);
}

/** Adds to the path the ground `shape` shades, swept `length` tiles away from the sun. */
function sweep(lot: Lot, shape: Shape, length: number) {
	let { context, unit } = lot;
	let dx = SUN.x * length * unit;
	let dy = SUN.y * length * unit;
	if ("radius" in shape) {
		let at = spot(lot, shape.x, shape.y);
		let radius = shape.radius * unit;
		let turn = Math.atan2(dy, dx);
		context.moveTo(
			at.x + radius * Math.cos(turn + Math.PI / 2),
			at.y + radius * Math.sin(turn + Math.PI / 2),
		);
		context.arc(at.x, at.y, radius, turn + Math.PI / 2, turn + Math.PI * 1.5);
		context.arc(at.x + dx, at.y + dy, radius, turn - Math.PI / 2, turn + Math.PI / 2);
		context.closePath();
		return;
	}
	let box = place(lot, shape.x, shape.y, shape.width, shape.height);
	let right = box.x + box.width;
	let bottom = box.y + box.height;
	context.moveTo(box.x, box.y);
	context.lineTo(right, box.y);
	context.lineTo(right + dx, box.y + dy);
	context.lineTo(right + dx, bottom + dy);
	context.lineTo(box.x + dx, bottom + dy);
	context.lineTo(box.x, bottom);
	context.closePath();
}

/** The shadow every solid of `plan` casts on the ground, as one shape so overlaps stay one shade. */
export function drawPlanShadow(lot: Lot, plan: Plan) {
	if (plan.solids.length === 0) return;
	lot.context.fillStyle = GROUND_SHADOW;
	lot.context.beginPath();
	for (let solid of plan.solids) sweep(lot, solid.shape, shadowOf(lot, solid.metres));
	lot.context.fill();
}

/** Adds the outline of `shape` to the path. */
function trace(lot: Lot, shape: Shape) {
	if ("radius" in shape) {
		let at = spot(lot, shape.x, shape.y);
		lot.context.moveTo(at.x + shape.radius * lot.unit, at.y);
		lot.context.arc(at.x, at.y, shape.radius * lot.unit, 0, Math.PI * 2);
		return;
	}
	let box = place(lot, shape.x, shape.y, shape.width, shape.height);
	lot.context.rect(box.x, box.y, box.width, box.height);
}

/**
 * Draws `plan` on its lot: the ground, the shadows on it, then each solid in turn. A solid that `towers`
 * first shades the ones listed before it that are lower than itself, by the height between them.
 */
export function drawPlan(lot: Lot, plan: Plan) {
	let { context } = lot;
	plan.ground(lot);
	context.save();
	context.beginPath();
	context.rect(lot.box.x, lot.box.y, lot.box.width, lot.box.height);
	context.clip();
	drawPlanShadow(lot, plan);
	context.restore();
	plan.solids.forEach((solid, index) => {
		let lower = plan.solids.slice(0, index).filter((other) => other.metres < solid.metres);
		if (solid.towers === true && lower.length > 0) {
			let base = Math.max(...lower.map((other) => other.metres));
			context.save();
			context.beginPath();
			for (let other of lower) trace(lot, other.shape);
			context.clip();
			context.fillStyle = "rgba(20, 26, 30, 0.28)";
			context.beginPath();
			sweep(lot, solid.shape, shadowOf(lot, solid.metres - base));
			context.fill();
			context.restore();
		}
		solid.paint(lot);
	});
	plan.over?.(lot);
}
