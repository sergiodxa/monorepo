/**
 * The strokes every drawing on the map is made of: boxes and their insets, flat and pitched roofs, trees,
 * and shadows falling one way from a sun at the upper left. Only plain canvas calls, so a picture outside
 * the map can record the same drawings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Building } from "~/app/services/simulation/types";

import { ROAD } from "~/app/services/simulation/catalog";

import type { WorldView } from "./view";

/** The side of a building that faces its street, which shop fronts and front yards open onto. */
export type Side = "north" | "south" | "east" | "west";

/** A building's box on screen, in CSS pixels. */
export interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** Car paint, read from a house's id. */
export const CARS: ReadonlyArray<string> = ["#c0392b", "#f2f2f2", "#2c3e50", "#7f8c8d", "#2e86c1"];

/** A yard's lawn. */
export const YARD = "#a8ca72";

/** Paving in front of shops and around blocks. */
export const PAVING = "#dcd4c3";

/** Tree canopies: shade, crown and the highlight where the sun falls. */
export const CANOPY = {
	shade: "rgba(20, 40, 15, 0.28)",
	crown: "#4f8a39",
	light: "#6fab4f",
} as const;

/**
 * A small whole number from a building's id, so one building keeps its roof colour and the
 * place of its trees from frame to frame while its neighbours vary.
 */
export function variant(id: string, choices: number): number {
	let hash = 2166136261;
	for (let index = 0; index < id.length; index++) {
		hash ^= id.charCodeAt(index);
		hash = Math.imul(hash, 16777619);
	}
	return (hash >>> 0) % choices;
}

/**
 * The side of `building` with the most road along it, so its front faces the street; south when
 * no road touches it.
 */
export function streetSide(view: WorldView, building: Building): Side {
	let transport = view.layers.transport;
	let count = (points: Array<{ x: number; y: number }>) =>
		points.filter((point) => transport.inBounds(point) && transport.get(point) !== ROAD.none)
			.length;
	let across = Array.from({ length: building.width }, (_, index) => building.x + index);
	let down = Array.from({ length: building.height }, (_, index) => building.y + index);
	let sides: Array<[Side, number]> = [
		["south", count(across.map((x) => ({ x, y: building.y + building.height })))],
		["north", count(across.map((x) => ({ x, y: building.y - 1 })))],
		["east", count(down.map((y) => ({ x: building.x + building.width, y })))],
		["west", count(down.map((y) => ({ x: building.x - 1, y })))],
	];
	let best = sides.reduce((chosen, side) => (side[1] > chosen[1] ? side : chosen));
	return best[1] > 0 ? best[0] : "south";
}

/** `box` with `share` of it cut from `side`: what is left behind a front yard or forecourt. */
export function behind(box: Box, side: Side, share: number): Box {
	let depthX = box.width * share;
	let depthY = box.height * share;
	if (side === "south") return { ...box, height: box.height - depthY };
	if (side === "north") return { ...box, y: box.y + depthY, height: box.height - depthY };
	if (side === "east") return { ...box, width: box.width - depthX };
	return { ...box, x: box.x + depthX, width: box.width - depthX };
}

/** `box` shrunk by `inset` pixels on every side. */
export function inset(box: Box, by: number): Box {
	return { x: box.x + by, y: box.y + by, width: box.width - by * 2, height: box.height - by * 2 };
}

/** The strip `share` deep along `side` of `box`. */
export function strip(box: Box, side: Side, share: number): Box {
	if (side === "south") {
		let depth = box.height * share;
		return { ...box, y: box.y + box.height - depth, height: depth };
	}
	if (side === "north") return { ...box, height: box.height * share };
	if (side === "east") {
		let depth = box.width * share;
		return { ...box, x: box.x + box.width - depth, width: depth };
	}
	return { ...box, width: box.width * share };
}

/** Fills `box` in `color`. */
export function fill(context: CanvasRenderingContext2D, box: Box, color: string) {
	context.fillStyle = color;
	context.fillRect(box.x, box.y, box.width, box.height);
}

/** The way every shadow falls, toward the lower right, so the sun stands at the upper left. */
export const SUN = { x: 1, y: 0.8 } as const;

/** The longest shadow in tiles, so a tower's shadow stays on its own block. */
export const LONGEST_SHADOW = 3.5;

/** The shade a building casts on open ground. */
export const GROUND_SHADOW = "rgba(28, 34, 24, 0.3)";

/** The shadow of `body`, swept `length` pixels away from the sun. */
export function castShadow(
	context: CanvasRenderingContext2D,
	body: Box,
	length: number,
	color: string,
) {
	let dx = SUN.x * length;
	let dy = SUN.y * length;
	context.fillStyle = color;
	context.beginPath();
	context.moveTo(body.x + body.width, body.y);
	context.lineTo(body.x + body.width + dx, body.y + dy);
	context.lineTo(body.x + body.width + dx, body.y + body.height + dy);
	context.lineTo(body.x + dx, body.y + body.height + dy);
	context.lineTo(body.x, body.y + body.height);
	context.lineTo(body.x + body.width, body.y + body.height);
	context.closePath();
	context.fill();
}

/** One tree seen from above: a shadow, a crown and its lit side. */
export function tree(context: CanvasRenderingContext2D, x: number, y: number, radius: number) {
	context.fillStyle = CANOPY.shade;
	context.beginPath();
	context.arc(x + radius * 0.45 * SUN.x, y + radius * 0.45 * SUN.y, radius, 0, Math.PI * 2);
	context.fill();
	context.fillStyle = CANOPY.crown;
	context.beginPath();
	context.arc(x, y, radius, 0, Math.PI * 2);
	context.fill();
	context.fillStyle = CANOPY.light;
	context.beginPath();
	context.arc(x - radius * 0.3, y - radius * 0.3, radius * 0.5, 0, Math.PI * 2);
	context.fill();
}

/** A flat roof with a parapet, the shape shops, blocks and towers share. */
export function flatRoof(context: CanvasRenderingContext2D, box: Box, roof: string, edge: string) {
	fill(context, box, roof);
	context.strokeStyle = edge;
	context.lineWidth = Math.max(1, Math.min(3, box.width / 18));
	let half = context.lineWidth / 2;
	context.strokeRect(box.x + half, box.y + half, box.width - half * 2, box.height - half * 2);
}

/** A small rooftop box, such as a stair head or air handler, with its shadow. */
export function rooftopBox(context: CanvasRenderingContext2D, box: Box) {
	fill(context, { ...box, x: box.x + 1.5 * SUN.x, y: box.y + 1.5 * SUN.y }, "rgba(0, 0, 0, 0.2)");
	fill(context, box, "#a9b0b6");
}

/** The turn that puts a lot's street side at the bottom of its local frame. */
export const FACING: Readonly<Record<Side, number>> = {
	south: 0,
	north: Math.PI,
	east: -Math.PI / 2,
	west: Math.PI / 2,
};

/**
 * How much sun a roof face takes, as an index into a roof's colours: a face whose outward normal,
 * turned by `angle` into the world, points at the sun is lit, one pointing away is in shade.
 */
export function faceLight(normal: { x: number; y: number }, angle: number): 0 | 1 | 2 {
	let x = normal.x * Math.cos(angle) - normal.y * Math.sin(angle);
	let y = normal.x * Math.sin(angle) + normal.y * Math.cos(angle);
	let toward = -(x * SUN.x + y * SUN.y);
	if (toward > 0.4) return 0;
	if (toward < -0.4) return 2;
	return 1;
}

/** One roof face: a polygon in the local frame and the way it slopes. */
export function face(
	context: CanvasRenderingContext2D,
	points: ReadonlyArray<readonly [number, number]>,
	normal: { x: number; y: number },
	angle: number,
	colors: readonly [string, string, string],
) {
	context.fillStyle = colors[faceLight(normal, angle)];
	context.beginPath();
	points.forEach(([x, y], index) => (index === 0 ? context.moveTo(x, y) : context.lineTo(x, y)));
	context.closePath();
	context.fill();
}

/**
 * A pitched roof over `rect` in the local frame: gabled as two slopes meeting at a ridge along
 * the long side, or hipped with four, each face shaded by where it faces in the world.
 */
export function pitchedRoof(
	context: CanvasRenderingContext2D,
	rect: Box,
	hipped: boolean,
	angle: number,
	colors: readonly [string, string, string],
) {
	let { x, y, width: w, height: h } = rect;
	let wide = w >= h;
	if (!hipped) {
		if (wide) {
			face(
				context,
				[
					[x, y],
					[x + w, y],
					[x + w, y + h / 2],
					[x, y + h / 2],
				],
				{ x: 0, y: -1 },
				angle,
				colors,
			);
			face(
				context,
				[
					[x, y + h / 2],
					[x + w, y + h / 2],
					[x + w, y + h],
					[x, y + h],
				],
				{ x: 0, y: 1 },
				angle,
				colors,
			);
		} else {
			face(
				context,
				[
					[x, y],
					[x + w / 2, y],
					[x + w / 2, y + h],
					[x, y + h],
				],
				{ x: -1, y: 0 },
				angle,
				colors,
			);
			face(
				context,
				[
					[x + w / 2, y],
					[x + w, y],
					[x + w, y + h],
					[x + w / 2, y + h],
				],
				{ x: 1, y: 0 },
				angle,
				colors,
			);
		}
	} else if (wide) {
		let half = h / 2;
		let mid = y + half;
		face(
			context,
			[
				[x, y],
				[x + w, y],
				[x + w - half, mid],
				[x + half, mid],
			],
			{ x: 0, y: -1 },
			angle,
			colors,
		);
		face(
			context,
			[
				[x + half, mid],
				[x + w - half, mid],
				[x + w, y + h],
				[x, y + h],
			],
			{ x: 0, y: 1 },
			angle,
			colors,
		);
		face(
			context,
			[
				[x, y],
				[x + half, mid],
				[x, y + h],
			],
			{ x: -1, y: 0 },
			angle,
			colors,
		);
		face(
			context,
			[
				[x + w, y],
				[x + w, y + h],
				[x + w - half, mid],
			],
			{ x: 1, y: 0 },
			angle,
			colors,
		);
	} else {
		let half = w / 2;
		let mid = x + half;
		face(
			context,
			[
				[x, y],
				[x, y + h],
				[mid, y + h - half],
				[mid, y + half],
			],
			{ x: -1, y: 0 },
			angle,
			colors,
		);
		face(
			context,
			[
				[mid, y + half],
				[mid, y + h - half],
				[x + w, y + h],
				[x + w, y],
			],
			{ x: 1, y: 0 },
			angle,
			colors,
		);
		face(
			context,
			[
				[x, y],
				[x + w, y],
				[mid, y + half],
			],
			{ x: 0, y: -1 },
			angle,
			colors,
		);
		face(
			context,
			[
				[x, y + h],
				[mid, y + h - half],
				[x + w, y + h],
			],
			{ x: 0, y: 1 },
			angle,
			colors,
		);
	}
	context.strokeStyle = "rgba(40, 25, 15, 0.4)";
	context.lineWidth = 1;
	context.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

/** A rounded rectangle path in the local frame. */
export function rounded(context: CanvasRenderingContext2D, box: Box, radius: number) {
	context.beginPath();
	context.roundRect(box.x, box.y, box.width, box.height, radius);
}

/** The thin fence line round a lot, so a yard reads apart from the open ground beside it. */
export function lotEdge(context: CanvasRenderingContext2D, box: Box) {
	context.strokeStyle = "rgba(70, 90, 40, 0.45)";
	context.lineWidth = 1;
	context.strokeRect(box.x + 0.5, box.y + 0.5, box.width - 1, box.height - 1);
}

/** A helipad: a dark disc with a white ring and an H. */
export function helipad(context: CanvasRenderingContext2D, deck: Box) {
	let radius = Math.min(deck.width, deck.height) * 0.32;
	let x = deck.x + deck.width / 2;
	let y = deck.y + deck.height / 2;
	context.fillStyle = "#555b62";
	context.beginPath();
	context.arc(x, y, radius, 0, Math.PI * 2);
	context.fill();
	context.strokeStyle = "#f4f4f4";
	context.lineWidth = Math.max(1, radius * 0.1);
	context.beginPath();
	context.arc(x, y, radius * 0.78, 0, Math.PI * 2);
	context.stroke();
	let bar = radius * 0.14;
	context.fillStyle = "#f4f4f4";
	context.fillRect(x - radius * 0.36, y - radius * 0.4, bar, radius * 0.8);
	context.fillRect(x + radius * 0.36 - bar, y - radius * 0.4, bar, radius * 0.8);
	context.fillRect(x - radius * 0.36, y - bar / 2, radius * 0.72, bar);
}
