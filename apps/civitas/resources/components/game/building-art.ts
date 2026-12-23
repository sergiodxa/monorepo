/**
 * Buildings drawn as seen from above: houses that differ in footprint, roof, setback and yard,
 * shops with their awnings, sawtooth sheds, towers whose shadows fall one way by their height, a
 * school's field, a clinic's cross, and parks that join their neighbours into one green.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BuildingCategory } from "~/app/services/simulation/catalog";
import type { Building } from "~/app/services/simulation/types";

import { BUILDING_TYPES, ROAD } from "~/app/services/simulation/catalog";

import type { WorldView } from "./view";

/** Screen pixels a tile needs before buildings are drawn as roofs; below it they are plain fills. */
export const ART_MIN_ZOOM = 8;

/** The side of a building that faces its street, which shop fronts and front yards open onto. */
export type Side = "north" | "south" | "east" | "west";

/** A building's box on screen, in CSS pixels. */
interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** Roof colours for houses, by how much sun a slope takes: lit, side-on, away. */
export const HOUSE_ROOFS: ReadonlyArray<readonly [string, string, string]> = [
	["#d8765a", "#bd5f45", "#9c4a35"],
	["#8996a3", "#748190", "#5b6774"],
	["#dcaa5e", "#c39046", "#a27434"],
	["#93a464", "#7b8c4f", "#62713c"],
	["#b9826b", "#9f6c57", "#815643"],
];

/** Awning colours for shop fronts. */
export const AWNINGS: ReadonlyArray<string> = [
	"#d9534f",
	"#2f7fb8",
	"#3c9a5f",
	"#e0a43a",
	"#8e5aa8",
];

/** Car paint, read from a house's id. */
const CARS: ReadonlyArray<string> = ["#c0392b", "#f2f2f2", "#2c3e50", "#7f8c8d", "#2e86c1"];

/** A yard's lawn. */
const YARD = "#a8ca72";

/** Paving in front of shops and around blocks. */
const PAVING = "#dcd4c3";

/** Tree canopies: shade, crown and the highlight where the sun falls. */
const CANOPY = { shade: "rgba(20, 40, 15, 0.28)", crown: "#4f8a39", light: "#6fab4f" } as const;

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
function behind(box: Box, side: Side, share: number): Box {
	let depthX = box.width * share;
	let depthY = box.height * share;
	if (side === "south") return { ...box, height: box.height - depthY };
	if (side === "north") return { ...box, y: box.y + depthY, height: box.height - depthY };
	if (side === "east") return { ...box, width: box.width - depthX };
	return { ...box, x: box.x + depthX, width: box.width - depthX };
}

/** `box` shrunk by `inset` pixels on every side. */
function inset(box: Box, by: number): Box {
	return { x: box.x + by, y: box.y + by, width: box.width - by * 2, height: box.height - by * 2 };
}

/** The strip `share` deep along `side` of `box`. */
function strip(box: Box, side: Side, share: number): Box {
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
function fill(context: CanvasRenderingContext2D, box: Box, color: string) {
	context.fillStyle = color;
	context.fillRect(box.x, box.y, box.width, box.height);
}

/** The way every shadow falls, toward the lower right, so the sun stands at the upper left. */
const SUN = { x: 1, y: 0.8 } as const;

/** Metres a storey stands, for a shadow as long as its building is tall. */
const STOREY_METRES = 3;

/** The longest shadow in tiles, so a tower's shadow stays on its own block. */
const LONGEST_SHADOW = 3.5;

/** Tiles past the view a shadow can reach in from, so a tower just off screen still casts one. */
export const SHADOW_REACH = LONGEST_SHADOW * SUN.x;

/**
 * The shadow `building` casts on the ground, swept from its footprint away from the sun and as
 * long as the building is tall, so towers read by height from above. Drawn before any roof, so
 * shadows fall on the ground and roofs stay clean.
 */
export function drawBuildingShadow(
	context: CanvasRenderingContext2D,
	view: WorldView,
	building: Building,
	box: Box,
	zoom: number,
) {
	let type = BUILDING_TYPES[building.type];
	let category = type?.category;
	if (category === "park" || building.type === "solar" || building.status === "construction")
		return;
	if (
		building.type === "quarry" ||
		building.type === "clayPit" ||
		building.type === "sandDredger"
	) {
		return;
	}
	let reach = (floors: number) =>
		Math.min(LONGEST_SHADOW, (floors * STOREY_METRES) / view.tileSizeMeters) * zoom;
	let masses = massesOf(building);
	if (masses !== null) {
		let side = streetSide(view, building);
		for (let item of masses) {
			castShadow(context, placeMass(item, box, side), reach(item.floors), GROUND_SHADOW);
		}
		return;
	}
	let body = inset(box, box.width * (building.type === "house" ? 0.2 : 0.1));
	castShadow(context, body, reach(type?.floors ?? 1), GROUND_SHADOW);
}

/** The shade a building casts on open ground. */
const GROUND_SHADOW = "rgba(28, 34, 24, 0.3)";

/** The shadow of `body`, swept `length` pixels away from the sun. */
function castShadow(context: CanvasRenderingContext2D, body: Box, length: number, color: string) {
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
function flatRoof(context: CanvasRenderingContext2D, box: Box, roof: string, edge: string) {
	fill(context, box, roof);
	context.strokeStyle = edge;
	context.lineWidth = Math.max(1, Math.min(3, box.width / 18));
	let half = context.lineWidth / 2;
	context.strokeRect(box.x + half, box.y + half, box.width - half * 2, box.height - half * 2);
}

/** A small rooftop box, such as a stair head or air handler, with its shadow. */
function rooftopBox(context: CanvasRenderingContext2D, box: Box) {
	fill(context, { ...box, x: box.x + 1.5 * SUN.x, y: box.y + 1.5 * SUN.y }, "rgba(0, 0, 0, 0.2)");
	fill(context, box, "#a9b0b6");
}

/** The turn that puts a lot's street side at the bottom of its local frame. */
const FACING: Readonly<Record<Side, number>> = {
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
function face(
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
function pitchedRoof(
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
function rounded(context: CanvasRenderingContext2D, box: Box, radius: number) {
	context.beginPath();
	context.roundRect(box.x, box.y, box.width, box.height, radius);
}

/** Screen pixels a tile needs before houses show their yards' smaller things. */
const DETAIL_ZOOM = 14;

/**
 * A house on its lot, everything read from its id so it never changes between draws or loads:
 * a plain, L-shaped or extended footprint under a gabled or hipped roof, set back from the
 * street, with a driveway and maybe a car, a pool or shed out back, a hedge or fence and a tree.
 */
function house(
	context: CanvasRenderingContext2D,
	building: Building,
	box: Box,
	side: Side,
	zoom: number,
) {
	let pick = (choices: number, salt: string) => variant(`${building.id}:${salt}`, choices);
	let colors = HOUSE_ROOFS[pick(HOUSE_ROOFS.length, "roof")]!;
	let size = Math.min(box.width, box.height);
	let angle = FACING[side];
	fill(context, box, YARD);
	if (building.yard === undefined) lotEdge(context, box);
	context.save();
	context.translate(box.x + box.width / 2, box.y + box.height / 2);
	context.rotate(angle);
	context.translate(-size / 2, -size / 2);

	let margin = size * 0.05;
	let setback = size * (0.17 + pick(4, "setback") * 0.04);
	let depth = size * (0.44 + pick(3, "depth") * 0.05);
	let width = size * (0.6 + pick(4, "width") * 0.05);
	let left = pick(2, "left") === 0;
	let x = left ? margin : size - margin - width;
	let y = size - setback - depth;
	let body = { x, y, width, height: depth };
	let shape = pick(3, "shape");
	let hipped = pick(2, "hip") === 1;
	let detailed = zoom >= DETAIL_ZOOM;

	let drive = left
		? {
				x: x + width + size * 0.04,
				y: y + depth * 0.35,
				width: size * 0.16,
				height: size - y - depth * 0.35,
			}
		: {
				x: x - size * 0.2,
				y: y + depth * 0.35,
				width: size * 0.16,
				height: size - y - depth * 0.35,
			};
	fill(context, drive, PAVING);
	let door = left ? x + width * 0.3 : x + width * 0.6;
	fill(context, { x: door, y: y + depth, width: size * 0.06, height: setback }, PAVING);

	let hedge = pick(3, "hedge");
	if (hedge === 0) {
		let gap = left
			? { from: drive.x, to: drive.x + drive.width }
			: { from: drive.x, to: drive.x + drive.width };
		context.fillStyle = "#5f8f3a";
		context.fillRect(margin * 0.4, size - size * 0.05, gap.from - margin * 0.4, size * 0.04);
		context.fillRect(gap.to, size - size * 0.05, size - margin * 0.4 - gap.to, size * 0.04);
	} else if (hedge === 1 && detailed) {
		context.strokeStyle = "rgba(120, 95, 60, 0.7)";
		context.lineWidth = 1;
		context.setLineDash([2, 2]);
		context.strokeRect(1.5, 1.5, size - 3, size - 3);
		context.setLineDash([]);
	}

	if (detailed) {
		let back = { y: margin, height: y - margin * 1.6 };
		if (pick(5, "pool") === 0 && back.height > size * 0.14) {
			let pool = {
				x: left ? size * 0.52 : size * 0.14,
				y: back.y,
				width: size * 0.32,
				height: back.height,
			};
			context.fillStyle = "#f1efe6";
			rounded(context, pool, size * 0.03);
			context.fill();
			context.fillStyle = "#5fb6e0";
			rounded(context, inset(pool, size * 0.025), size * 0.02);
			context.fill();
		} else if (pick(3, "shed") === 0 && back.height > size * 0.08) {
			let shed = {
				x: left ? size * 0.72 : size * 0.12,
				y: back.y,
				width: size * 0.15,
				height: Math.min(back.height, size * 0.13),
			};
			fill(context, shed, "#8d7b68");
			fill(context, { ...shed, height: shed.height / 2 }, "#a08d78");
		}
		if (pick(3, "car") === 0) {
			let car = {
				x: drive.x + drive.width * 0.12,
				y: size - setback * 0.85,
				width: drive.width * 0.76,
				height: size * 0.2,
			};
			context.fillStyle = "rgba(0, 0, 0, 0.25)";
			rounded(context, { ...car, x: car.x + 1, y: car.y + 1 }, size * 0.03);
			context.fill();
			context.fillStyle = CARS[pick(CARS.length, "paint")]!;
			rounded(context, car, size * 0.03);
			context.fill();
			context.fillStyle = "rgba(30, 45, 60, 0.75)";
			context.fillRect(
				car.x + car.width * 0.12,
				car.y + car.height * 0.22,
				car.width * 0.76,
				car.height * 0.18,
			);
			context.fillRect(
				car.x + car.width * 0.12,
				car.y + car.height * 0.66,
				car.width * 0.76,
				car.height * 0.12,
			);
		}
	}

	if (shape === 2) {
		let extension = {
			x: x + width * 0.25,
			y: y - depth * 0.35,
			width: width * 0.5,
			height: depth * 0.4,
		};
		fill(context, extension, "#b9b0a2");
		context.strokeStyle = "rgba(40, 25, 15, 0.35)";
		context.lineWidth = 1;
		context.strokeRect(
			extension.x + 0.5,
			extension.y + 0.5,
			extension.width - 1,
			extension.height - 1,
		);
	}
	pitchedRoof(context, body, hipped, angle, colors);
	if (shape === 1) {
		let wing = {
			x: left ? x + width * 0.6 : x,
			y: y + depth * 0.45,
			width: width * 0.4,
			height: depth * 0.55 + setback * 0.4,
		};
		pitchedRoof(context, wing, hipped, angle, colors);
	}
	if (pick(2, "tree") === 0) {
		let radius = Math.min(setback * 0.42, size * 0.12);
		tree(context, left ? size * 0.62 : size * 0.36, size - setback / 2, radius);
	}
	context.restore();
}

/** The thin fence line round a lot, so a yard reads apart from the open ground beside it. */
function lotEdge(context: CanvasRenderingContext2D, box: Box) {
	context.strokeStyle = "rgba(70, 90, 40, 0.45)";
	context.lineWidth = 1;
	context.strokeRect(box.x + 0.5, box.y + 0.5, box.width - 1, box.height - 1);
}

/**
 * A shop: a paved forecourt and a flat roof under its awning over the street front, the awning's
 * colour, depth and stripes and the shop's width all read from its id.
 */
function shop(context: CanvasRenderingContext2D, building: Building, box: Box, side: Side) {
	let pick = (choices: number, salt: string) => variant(`${building.id}:${salt}`, choices);
	fill(context, box, PAVING);
	let size = Math.min(box.width, box.height);
	let angle = FACING[side];
	context.save();
	context.translate(box.x + box.width / 2, box.y + box.height / 2);
	context.rotate(angle);
	context.translate(-size / 2, -size / 2);
	let width = size * (0.78 + pick(3, "width") * 0.08);
	let x = (size - width) / 2;
	let forecourt = size * (0.16 + pick(3, "front") * 0.04);
	let body = { x, y: size * 0.05, width, height: size - forecourt - size * 0.05 };
	flatRoof(context, body, pick(2, "roof") === 0 ? "#efe6d3" : "#e4ddd2", "#c3b597");
	let unit = size * 0.16;
	rooftopBox(context, {
		x: x + width * (0.2 + pick(3, "unit") * 0.2),
		y: body.y + size * 0.12,
		width: unit,
		height: unit * 0.8,
	});
	let color = AWNINGS[pick(AWNINGS.length, "awning")]!;
	let depth = size * (0.1 + pick(3, "depth") * 0.04);
	let awning = { x, y: body.y + body.height - depth, width, height: depth + size * 0.04 };
	if (pick(2, "striped") === 0) {
		let stripes = 6;
		for (let index = 0; index < stripes; index++) {
			let piece = {
				...awning,
				x: awning.x + (awning.width / stripes) * index,
				width: awning.width / stripes,
			};
			fill(context, piece, index % 2 === 0 ? color : "#f7efe2");
		}
	} else {
		fill(context, awning, color);
		fill(
			context,
			{ ...awning, y: awning.y + awning.height - size * 0.025, height: size * 0.025 },
			"rgba(0, 0, 0, 0.2)",
		);
	}
	context.restore();
}

/** The hedge line around a park, where its neighbour is something else. */
export const PARK_EDGE = "#46803a";

/** Floors from which a block stands as a tower on a podium. */
const TOWER_FLOORS = 12;

/** Floors from which a tower may take a third tier and, now and then, a helipad. */
const SKYSCRAPER_FLOORS = 28;

/** Floors a tower's podium stands under it. */
const PODIUM_FLOORS = 4;

/** What a block is built for, which sets its palette and what stands on its roof. */
type BlockUse = "home" | "office" | "mixed" | "works";

/**
 * One mass of a block from above: its footprint in the lot's unit frame, with the street along the
 * bottom, its floors, and how round its corners are as a share of its shorter side.
 */
export interface Mass {
	x: number;
	y: number;
	width: number;
	height: number;
	floors: number;
	round: number;
}

/** A mass in the unit frame. */
function mass(
	x: number,
	y: number,
	width: number,
	height: number,
	floors: number,
	round = 0,
): Mass {
	return { x, y, width, height, floors: Math.max(1, Math.round(floors)), round };
}

/**
 * The masses a block of `floors` stands in, lowest first, chosen from its id so it keeps its
 * shape: a slab, an L or a U while it is low; a podium carrying twin towers, offset tiers, a slab
 * or one tower once it is tall.
 */
export function blockMasses(id: string, floors: number): ReadonlyArray<Mass> {
	let pick = (choices: number, salt: string) => variant(`${id}:${salt}`, choices);
	let round = pick(3, "round") === 0 ? 0.3 : 0;
	if (floors < TOWER_FLOORS) {
		let plan = pick(floors < 5 ? 4 : 5, "plan");
		if (plan === 0) return [mass(0.08, 0.3, 0.84, 0.56, floors, round * 0.5)];
		if (plan === 1)
			return [mass(0.08, 0.08, 0.38, 0.84, floors), mass(0.46, 0.5, 0.46, 0.42, floors)];
		if (plan === 2) {
			return [
				mass(0.08, 0.08, 0.28, 0.84, floors),
				mass(0.64, 0.08, 0.28, 0.84, floors),
				mass(0.36, 0.58, 0.28, 0.34, floors),
			];
		}
		if (plan === 3) return [mass(0.1, 0.1, 0.8, 0.8, floors, round * 0.4)];
		let left = pick(2, "side") === 0 ? 0.08 : 0.4;
		return [mass(0.08, 0.08, 0.84, 0.84, floors / 2), mass(left, 0.08, 0.52, 0.6, floors, round)];
	}
	let podium = mass(0.06, 0.06, 0.88, 0.88, PODIUM_FLOORS);
	let plan = pick(4, "tower");
	if (plan === 0) {
		let flip = pick(2, "flip") === 0;
		return [
			podium,
			mass(0.12, flip ? 0.52 : 0.12, 0.36, 0.36, floors * 0.8, round),
			mass(0.52, flip ? 0.12 : 0.52, 0.36, 0.36, floors, round),
		];
	}
	if (plan === 1) {
		let x = pick(2, "side") === 0 ? 0.12 : 0.32;
		if (floors < SKYSCRAPER_FLOORS) return [podium, mass(x, 0.12, 0.56, 0.56, floors)];
		let top = x + (pick(2, "top") === 0 ? 0.04 : 0.2);
		return [podium, mass(x, 0.12, 0.56, 0.56, floors * 0.65), mass(top, 0.16, 0.32, 0.32, floors)];
	}
	if (plan === 2) return [podium, mass(0.14, 0.24, 0.72, 0.36, floors, round * 0.6)];
	return [podium, mass(0.22, 0.2, 0.56, 0.56, floors, round === 0 ? 0.12 : 0.5)];
}

/** The masses of a vertical factory: a low shed across the lot and its tall working block. */
function factoryMasses(floors: number): ReadonlyArray<Mass> {
	return [mass(0.06, 0.06, 0.88, 0.88, 2), mass(0.12, 0.12, 0.5, 0.6, floors)];
}

/** The masses `building` stands in, when it is drawn as a block; nothing for other art. */
export function massesOf(building: Building): ReadonlyArray<Mass> | null {
	let type = BUILDING_TYPES[building.type];
	if (type === undefined) return null;
	if (building.type === "verticalFactory") return factoryMasses(type.floors ?? 1);
	if (building.type === "house" || building.type === "shop") return null;
	if (
		type.category === "residential" ||
		type.category === "commercial" ||
		type.category === "mixed"
	)
		return blockMasses(building.id, type.floors ?? 1);
	return null;
}

/** A unit-frame mass placed on `box`, turned so the lot's street side faces its street. */
export function placeMass(item: Mass, box: Box, side: Side): Box {
	let size = Math.min(box.width, box.height);
	let angle = FACING[side];
	let cos = Math.round(Math.cos(angle));
	let sin = Math.round(Math.sin(angle));
	let centre = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
	let corners = [
		[item.x, item.y],
		[item.x + item.width, item.y + item.height],
	].map(([u, v]) => {
		let dx = (u! - 0.5) * size;
		let dy = (v! - 0.5) * size;
		return { x: centre.x + dx * cos - dy * sin, y: centre.y + dx * sin + dy * cos };
	});
	let [a, b] = corners as [{ x: number; y: number }, { x: number; y: number }];
	return {
		x: Math.min(a.x, b.x),
		y: Math.min(a.y, b.y),
		width: Math.abs(a.x - b.x),
		height: Math.abs(a.y - b.y),
	};
}

/** Colours of a block's masses by use: the façade's rim seen from above, the roof deck, its edge. */
const BLOCK_PALETTES: Readonly<Record<BlockUse, { rim: string; deck: string; edge: string }>> = {
	home: { rim: "#d2a982", deck: "#ead8bf", edge: "#a98261" },
	office: { rim: "#7d9fb8", deck: "#d3dbe1", edge: "#58778c" },
	mixed: { rim: "#d2a982", deck: "#ead8bf", edge: "#a98261" },
	works: { rim: "#9ea5aa", deck: "#c6cacd", edge: "#737b81" },
};

/** A block's colours from above: façade rim, roof deck, edge. */
interface BlockPalette {
	rim: string;
	deck: string;
	edge: string;
}

/** Roof tones for blocks of homes; each district takes two, so neighbourhoods differ. */
const HOME_TONES: ReadonlyArray<BlockPalette> = [
	{ rim: "#d2a982", deck: "#ead8bf", edge: "#a98261" },
	{ rim: "#c98f7a", deck: "#e2b8a6", edge: "#9c6553" },
	{ rim: "#b9ab98", deck: "#d6cdbf", edge: "#8d8070" },
	{ rim: "#d1b06c", deck: "#e8d29d", edge: "#a6884a" },
	{ rim: "#a99a8c", deck: "#c9bcb0", edge: "#7d6f63" },
	{ rim: "#c4a28f", deck: "#ddc6b8", edge: "#97776a" },
];

/** Tiles on a side of the square districts that share a pair of roof tones. */
const TONE_DISTRICT = 16;

/**
 * The palette a block is drawn in: offices and works by use; homes from the two tones of the
 * district they stand in, one picked by their id, so a street reads as one neighbourhood.
 */
function blockPalette(building: Building, use: BlockUse): BlockPalette {
	if (use === "office" || use === "works") return BLOCK_PALETTES[use];
	let district = tileHash(
		Math.floor(building.x / TONE_DISTRICT),
		Math.floor(building.y / TONE_DISTRICT),
	);
	let tones = [district % HOME_TONES.length, (district >>> 5) % HOME_TONES.length];
	return HOME_TONES[tones[variant(`${building.id}:tone`, 2)]!]!;
}

/** The deck of a mass inside its façade rim. */
function deckOf(rect: Box): Box {
	return inset(rect, Math.max(1.5, Math.min(rect.width, rect.height) * 0.09));
}

/**
 * One mass from above: a façade rim, glassy on offices and lined with balconies on homes, around
 * a roof deck, with corners as round as the plan says.
 */
function drawMass(
	context: CanvasRenderingContext2D,
	rect: Box,
	item: Mass,
	use: BlockUse,
	palette: BlockPalette,
) {
	let radius = Math.min(rect.width, rect.height) * item.round;
	context.fillStyle = palette.rim;
	context.beginPath();
	context.roundRect(rect.x, rect.y, rect.width, rect.height, radius);
	context.fill();
	if (use === "office") {
		context.save();
		context.clip();
		context.fillStyle = "rgba(255, 255, 255, 0.22)";
		context.beginPath();
		context.moveTo(rect.x, rect.y + rect.height * 0.55);
		context.lineTo(rect.x + rect.width * 0.55, rect.y);
		context.lineTo(rect.x + rect.width * 0.75, rect.y);
		context.lineTo(rect.x, rect.y + rect.height * 0.75);
		context.closePath();
		context.fill();
		context.restore();
	}
	let deck = deckOf(rect);
	let rim = deck.x - rect.x;
	if (use === "home" || use === "mixed") {
		let unit = Math.max(2, Math.min(rect.width, rect.height) * 0.1);
		context.strokeStyle = "#f6ead8";
		context.lineWidth = Math.max(1, rim * 0.55);
		context.setLineDash([unit * 0.6, unit * 0.4]);
		context.beginPath();
		context.roundRect(
			rect.x + rim / 2,
			rect.y + rim / 2,
			rect.width - rim,
			rect.height - rim,
			radius,
		);
		context.stroke();
		context.setLineDash([]);
	}
	context.fillStyle = palette.deck;
	context.beginPath();
	context.roundRect(deck.x, deck.y, deck.width, deck.height, Math.max(0, radius - rim));
	context.fill();
	context.strokeStyle = palette.edge;
	context.lineWidth = 1;
	context.beginPath();
	context.roundRect(rect.x + 0.5, rect.y + 0.5, rect.width - 1, rect.height - 1, radius);
	context.stroke();
}

/** A helipad: a dark disc with a white ring and an H. */
function helipad(context: CanvasRenderingContext2D, deck: Box) {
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

/**
 * What stands on a top deck, chosen from the building's id: a lift and water-tank room on every
 * block, air units on offices, a garden or a pool on some homes, a helipad on a few of the
 * tallest, and vents and a stack on a factory.
 */
function roofFurniture(
	context: CanvasRenderingContext2D,
	deck: Box,
	use: BlockUse,
	floors: number,
	pick: (choices: number, salt: string) => number,
) {
	if (deck.width < 6 || deck.height < 6) return;
	let cell = Math.min(deck.width, deck.height);
	let right = pick(2, "lift") === 0;
	let lift = {
		x: right ? deck.x + deck.width - cell * 0.32 : deck.x + cell * 0.06,
		y: deck.y + cell * 0.06,
		width: cell * 0.26,
		height: cell * 0.2,
	};
	if (floors >= SKYSCRAPER_FLOORS && use === "office" && pick(5, "heli") === 0) {
		helipad(context, deck);
		rooftopBox(context, lift);
		return;
	}
	rooftopBox(context, lift);
	let farX = right ? deck.x + cell * 0.08 : deck.x + deck.width - cell * 0.38;
	if (use === "office" || use === "works") {
		for (let row = 0; row < 2; row++) {
			for (let column = 0; column < 3; column++) {
				let unit = {
					x: farX + column * cell * 0.1,
					y: deck.y + cell * (0.08 + row * 0.11),
					width: cell * 0.08,
					height: cell * 0.08,
				};
				fill(context, unit, "#b7bec4");
				context.fillStyle = "#6f777d";
				context.beginPath();
				context.arc(
					unit.x + unit.width / 2,
					unit.y + unit.height / 2,
					unit.width * 0.3,
					0,
					Math.PI * 2,
				);
				context.fill();
			}
		}
		if (use === "works") {
			let radius = cell * 0.09;
			context.fillStyle = "#5a4c45";
			context.beginPath();
			context.arc(
				deck.x + deck.width - radius * 2,
				deck.y + deck.height - radius * 2,
				radius,
				0,
				Math.PI * 2,
			);
			context.fill();
			context.fillStyle = "#2c2522";
			context.beginPath();
			context.arc(
				deck.x + deck.width - radius * 2,
				deck.y + deck.height - radius * 2,
				radius * 0.55,
				0,
				Math.PI * 2,
			);
			context.fill();
		}
		return;
	}
	context.fillStyle = "#7c95a8";
	context.beginPath();
	context.arc(farX + cell * 0.14, deck.y + cell * 0.16, cell * 0.1, 0, Math.PI * 2);
	context.fill();
	context.strokeStyle = "#5d7385";
	context.lineWidth = 1;
	context.stroke();
	let lower = {
		x: deck.x + cell * 0.1,
		y: deck.y + deck.height * 0.48,
		width: deck.width - cell * 0.2,
		height: deck.height * 0.42,
	};
	let extra = pick(5, "deck");
	if (extra === 0 && floors >= 7) {
		context.fillStyle = "#4fb3d9";
		context.beginPath();
		context.roundRect(
			lower.x,
			lower.y + lower.height * 0.2,
			lower.width * 0.6,
			lower.height * 0.55,
			cell * 0.04,
		);
		context.fill();
		context.strokeStyle = "#f2f5f7";
		context.lineWidth = Math.max(1, cell * 0.02);
		context.stroke();
	} else if (extra <= 2) {
		context.fillStyle = "#86b85f";
		context.fillRect(lower.x, lower.y, lower.width, lower.height);
		tree(
			context,
			lower.x + lower.width * 0.25,
			lower.y + lower.height * 0.5,
			Math.max(1.5, cell * 0.07),
		);
		tree(
			context,
			lower.x + lower.width * 0.7,
			lower.y + lower.height * 0.45,
			Math.max(1.5, cell * 0.06),
		);
	}
}

/**
 * Offices, flats and vertical factories: masses stepping up from the lot, each upper one shading
 * the decks below it toward the lower right, with real things on the top decks.
 */
function block(
	context: CanvasRenderingContext2D,
	building: Building,
	box: Box,
	side: Side,
	use: BlockUse,
	masses: ReadonlyArray<Mass>,
	metre: number,
) {
	let pick = (choices: number, salt: string) => variant(`${building.id}:${salt}`, choices);
	if (use === "works") fill(context, box, "#b7b2a6");
	else if (use === "home") {
		fill(context, box, YARD);
		fill(context, strip(box, side, 0.12), PAVING);
	} else fill(context, box, PAVING);
	let placed = masses.map((item) => placeMass(item, box, side));
	let tallest = Math.max(...masses.map((item) => item.floors));
	masses.forEach((item, index) => {
		let rect = placed[index]!;
		let lower = masses.flatMap((other, at) => (other.floors < item.floors ? [placed[at]!] : []));
		if (lower.length > 0) {
			let rise = masses.filter((other) => other.floors < item.floors);
			let base = Math.max(...rise.map((other) => other.floors));
			let length = Math.min((item.floors - base) * STOREY_METRES * metre, box.width * 0.45);
			context.save();
			context.beginPath();
			for (let under of lower) context.rect(under.x, under.y, under.width, under.height);
			context.clip();
			castShadow(context, rect, length, "rgba(20, 26, 30, 0.32)");
			context.restore();
		}
		let itemUse =
			use === "mixed" && item.floors <= PODIUM_FLOORS && masses.length > 1 ? "office" : use;
		drawMass(context, rect, item, itemUse, blockPalette(building, itemUse));
		let covered = masses.some(
			(other, at) => other.floors > item.floors && at !== index && overlapsBox(placed[at]!, rect),
		);
		if (!covered)
			roofFurniture(
				context,
				deckOf(rect),
				itemUse,
				item.floors === tallest ? item.floors : 0,
				pick,
			);
	});
	if (use === "mixed") {
		let front = strip(inset(box, box.width * 0.06), side, 0.08);
		fill(context, front, AWNINGS[variant(building.id, AWNINGS.length)]!);
	}
}

/**
 * What fills an unbuilt tile inside a block: a lawn, a paved plaza, a car park, a works yard, or
 * the block green, a mown lawn the city keeps where no lot fits.
 */
export type Infill = "lawn" | "green" | "plaza" | "parking" | "yard";

/**
 * What an unbuilt tile among buildings becomes, from the categories around it: lawns beside homes,
 * schools and clinics, plazas or car parks beside shops and offices, yards beside industry; the
 * most common neighbour wins, and the tile's hash picks between a plaza and a car park.
 */
export function infillFor(
	neighbours: ReadonlyArray<BuildingCategory | "port">,
	x: number,
	y: number,
): Infill | null {
	let votes = { lawn: 0, paved: 0, yard: 0 };
	for (let category of neighbours) {
		if (category === "commercial" || category === "mixed") votes.paved++;
		else if (
			category === "industrial" ||
			category === "power" ||
			category === "water" ||
			category === "port"
		)
			votes.yard++;
		else votes.lawn++;
	}
	if (votes.lawn + votes.paved + votes.yard === 0) return null;
	if (votes.paved > votes.lawn && votes.paved >= votes.yard)
		return tileHash(x, y) % 2 === 0 ? "parking" : "plaza";
	if (votes.yard > votes.lawn) return tileHash(x, y) % 3 === 0 ? "parking" : "yard";
	return "lawn";
}

/** Draws an unbuilt tile inside a block as `infill`; trees and cars come from the tile's hash. */
export function drawInfill(
	context: CanvasRenderingContext2D,
	box: Box,
	infill: Infill,
	x: number,
	y: number,
) {
	let hash = tileHash(x, y);
	if (infill === "green") {
		fill(context, box, YARD);
		context.fillStyle = "rgba(255, 255, 255, 0.07)";
		if ((x + y) % 2 === 0) context.fillRect(box.x, box.y, box.width, box.height / 2);
		if (hash % 4 === 0) {
			tree(
				context,
				box.x + box.width * (0.3 + (hash % 5) * 0.08),
				box.y + box.height * (0.35 + ((hash >>> 3) % 4) * 0.08),
				box.width * 0.28,
			);
		}
		return;
	}
	if (infill === "lawn") {
		fill(context, box, YARD);
		if (hash % 3 === 0) {
			tree(
				context,
				box.x + box.width * (0.35 + (hash % 5) * 0.06),
				box.y + box.height * 0.45,
				box.width * 0.24,
			);
		}
		return;
	}
	if (infill === "yard") {
		fill(context, box, "#bdb6a6");
		context.fillStyle = "rgba(90, 80, 64, 0.25)";
		for (let at = 0; at < 6; at++) {
			let speck = (hash >>> (at * 4)) & 15;
			context.fillRect(
				box.x + (speck / 16) * box.width,
				box.y + ((at + 0.5) / 6) * box.height,
				1.5,
				1.5,
			);
		}
		return;
	}
	if (infill === "plaza") {
		fill(context, box, PAVING);
		context.strokeStyle = "rgba(150, 138, 114, 0.35)";
		context.lineWidth = 1;
		context.beginPath();
		for (let step = 1; step < 3; step++) {
			context.moveTo(box.x + (box.width * step) / 3, box.y);
			context.lineTo(box.x + (box.width * step) / 3, box.y + box.height);
			context.moveTo(box.x, box.y + (box.height * step) / 3);
			context.lineTo(box.x + box.width, box.y + (box.height * step) / 3);
		}
		context.stroke();
		return;
	}
	fill(context, box, "#8d9297");
	context.strokeStyle = "rgba(255, 255, 255, 0.75)";
	context.lineWidth = Math.max(1, box.width * 0.03);
	context.beginPath();
	for (let stall = 0; stall <= 3; stall++) {
		let lineX = box.x + box.width * (0.08 + stall * 0.28);
		context.moveTo(lineX, box.y + box.height * 0.08);
		context.lineTo(lineX, box.y + box.height * 0.42);
		context.moveTo(lineX, box.y + box.height * 0.58);
		context.lineTo(lineX, box.y + box.height * 0.92);
	}
	context.stroke();
	for (let stall = 0; stall < 6; stall++) {
		if (((hash >>> stall) & 3) !== 0) continue;
		let column = stall % 3;
		let row = Math.floor(stall / 3);
		fill(
			context,
			{
				x: box.x + box.width * (0.12 + column * 0.28),
				y: box.y + box.height * (0.12 + row * 0.5),
				width: box.width * 0.2,
				height: box.height * 0.28,
			},
			CARS[(hash >>> (stall + 8)) % CARS.length]!,
		);
	}
}

/** Whether two boxes share any area. */
function overlapsBox(a: Box, b: Box): boolean {
	return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/** A factory or workshop: a paved yard, a sawtooth roof in bays and, on a factory, its stack. */
function works(context: CanvasRenderingContext2D, box: Box, side: Side, stack: boolean) {
	fill(context, box, "#b7b2a6");
	let body = inset(behind(box, side, 0.24), box.width * 0.05);
	fill(context, body, "#c4c8cb");
	let bays = Math.max(3, Math.round(body.width / 9));
	let bay = body.width / bays;
	for (let index = 0; index < bays; index++) {
		fill(context, { ...body, x: body.x + bay * index, width: bay * 0.38 }, "#8f979d");
		fill(context, { ...body, x: body.x + bay * index + bay * 0.38, width: bay * 0.12 }, "#9fc0d6");
	}
	context.strokeStyle = "rgba(40, 40, 40, 0.4)";
	context.lineWidth = 1;
	context.strokeRect(body.x + 0.5, body.y + 0.5, body.width - 1, body.height - 1);
	let yard = strip(box, side, 0.24);
	context.fillStyle = "#e3b33a";
	for (let index = 0; index < 3; index++) {
		let at = { x: yard.x + yard.width * (0.12 + index * 0.13), y: yard.y + yard.height * 0.3 };
		context.fillRect(at.x, at.y, yard.width * 0.08, yard.height * 0.4);
	}
	if (!stack) return;
	let radius = body.width * 0.08;
	let x = body.x + body.width - radius * 2;
	let y = body.y + radius * 2;
	context.fillStyle = "#5a4c45";
	context.beginPath();
	context.arc(x, y, radius, 0, Math.PI * 2);
	context.fill();
	context.fillStyle = "#2c2522";
	context.beginPath();
	context.arc(x, y, radius * 0.55, 0, Math.PI * 2);
	context.fill();
}

/** A school: grounds, an L-shaped brick roof and a marked playing field in the open corner. */
function school(context: CanvasRenderingContext2D, box: Box) {
	fill(context, box, "#bcd58e");
	lotEdge(context, box);
	let body = inset(box, box.width * 0.05);
	let wing = body.height * 0.42;
	let arm = body.width * 0.36;
	fill(context, { ...body, height: wing }, "#c45a43");
	fill(context, { ...body, width: arm }, "#c45a43");
	context.strokeStyle = "rgba(80, 30, 20, 0.5)";
	context.lineWidth = 1;
	context.beginPath();
	context.moveTo(body.x, body.y + wing / 2);
	context.lineTo(body.x + body.width, body.y + wing / 2);
	context.moveTo(body.x + arm / 2, body.y + wing / 2);
	context.lineTo(body.x + arm / 2, body.y + body.height);
	context.stroke();
	let field = {
		x: body.x + arm + body.width * 0.08,
		y: body.y + wing + body.height * 0.1,
		width: body.width - arm - body.width * 0.12,
		height: body.height - wing - body.height * 0.16,
	};
	fill(context, field, "#6aa84f");
	context.strokeStyle = "rgba(255, 255, 255, 0.85)";
	context.strokeRect(field.x + 1.5, field.y + 1.5, field.width - 3, field.height - 3);
	context.beginPath();
	context.moveTo(field.x + field.width / 2, field.y + 1.5);
	context.lineTo(field.x + field.width / 2, field.y + field.height - 1.5);
	context.stroke();
}

/** A health building: a white roof with a red cross, the mark every clinic and ward shares. */
function care(context: CanvasRenderingContext2D, box: Box) {
	fill(context, box, PAVING);
	let body = inset(box, box.width * 0.07);
	flatRoof(context, body, "#f6f7f5", "#c9ced1");
	let arm = Math.min(body.width, body.height) * 0.16;
	let length = Math.min(body.width, body.height) * 0.52;
	let cx = body.x + body.width / 2;
	let cy = body.y + body.height / 2;
	context.fillStyle = "#d63a2f";
	context.fillRect(cx - length / 2, cy - arm / 2, length, arm);
	context.fillRect(cx - arm / 2, cy - length / 2, arm, length);
}

/** Rows of world tiles between park paths. */
const PATH_ROWS = 4;

/** A world tile's key in a set of tiles, for a view `width` tiles across. */
export function tileKey(x: number, y: number, width: number): number {
	return y * width + x;
}

/** A small number from a world tile, for trees that land in the same place on every draw. */
function tileHash(x: number, y: number): number {
	return ((x * 73856093) ^ (y * 19349663) ^ 0x5bd1e995) >>> 0;
}

/**
 * A park as one green with the parks beside it: its edge only where the next tile is not park,
 * a path that follows world rows so it runs on through its neighbours, and trees placed by tile.
 */
function park(
	context: CanvasRenderingContext2D,
	view: WorldView,
	building: Building,
	box: Box,
	parks: ReadonlySet<number>,
) {
	let tile = box.width / building.width;
	fill(context, box, "#6fae4f");
	let isPark = (x: number, y: number) => parks.has(tileKey(x, y, view.width));
	context.strokeStyle = PARK_EDGE;
	context.lineWidth = Math.max(1.5, tile * 0.08);
	context.beginPath();
	if (!isPark(building.x, building.y - 1)) {
		context.moveTo(box.x, box.y + 0.5);
		context.lineTo(box.x + box.width, box.y + 0.5);
	}
	if (!isPark(building.x, building.y + building.height)) {
		context.moveTo(box.x, box.y + box.height - 0.5);
		context.lineTo(box.x + box.width, box.y + box.height - 0.5);
	}
	if (!isPark(building.x - 1, building.y)) {
		context.moveTo(box.x + 0.5, box.y);
		context.lineTo(box.x + 0.5, box.y + box.height);
	}
	if (!isPark(building.x + building.width, building.y)) {
		context.moveTo(box.x + box.width - 0.5, box.y);
		context.lineTo(box.x + box.width - 0.5, box.y + box.height);
	}
	context.stroke();

	context.save();
	context.beginPath();
	context.rect(box.x, box.y, box.width, box.height);
	context.clip();
	context.strokeStyle = "#ebe1c6";
	context.lineWidth = Math.max(1.5, tile * 0.18);
	let first = Math.floor(building.y / PATH_ROWS);
	let last = Math.floor((building.y + building.height) / PATH_ROWS);
	for (let band = first; band <= last; band++) {
		context.beginPath();
		for (let step = 0; step <= building.width * 4; step++) {
			let worldX = building.x + step / 4;
			let worldY = band * PATH_ROWS + PATH_ROWS / 2 + Math.sin(worldX * 0.7 + band) * 0.8;
			let screenX = box.x + (worldX - building.x) * tile;
			let screenY = box.y + (worldY - building.y) * tile;
			if (step === 0) context.moveTo(screenX, screenY);
			else context.lineTo(screenX, screenY);
		}
		context.stroke();
	}
	context.restore();

	for (let dy = 0; dy < building.height; dy++) {
		for (let dx = 0; dx < building.width; dx++) {
			let hash = tileHash(building.x + dx, building.y + dy);
			let trees = hash % 3;
			for (let index = 0; index < trees; index++) {
				let jitterX = ((hash >>> (4 + index * 6)) % 64) / 64;
				let jitterY = ((hash >>> (8 + index * 6)) % 64) / 64;
				tree(
					context,
					box.x + (dx + 0.15 + jitterX * 0.7) * tile,
					box.y + (dy + 0.15 + jitterY * 0.7) * tile,
					tile * (0.22 + (index === 0 ? 0.08 : 0)),
				);
			}
		}
	}
}

/** A power plant: a concrete pad, its hall and two cooling stacks; solar fields as panel rows. */
function power(context: CanvasRenderingContext2D, building: Building, box: Box) {
	if (building.type === "solar") {
		fill(context, box, "#c9c4b4");
		let rows = Math.max(3, building.height * 2);
		let row = box.height / rows;
		for (let index = 0; index < rows; index++) {
			fill(
				context,
				{
					x: box.x + box.width * 0.06,
					y: box.y + row * index + row * 0.18,
					width: box.width * 0.88,
					height: row * 0.62,
				},
				"#2f4d78",
			);
		}
		return;
	}
	fill(context, box, "#bfc2c4");
	let body = inset(box, box.width * 0.08);
	fill(context, { ...body, width: body.width * 0.55 }, "#8f969b");
	fill(context, { ...body, width: body.width * 0.55, height: body.height * 0.12 }, "#e8590c");
	let radius = body.width * 0.15;
	for (let index = 0; index < 2; index++) {
		let x = body.x + body.width * 0.78;
		let y = body.y + body.height * (0.28 + index * 0.44);
		context.fillStyle = "#d8dadb";
		context.beginPath();
		context.arc(x, y, radius, 0, Math.PI * 2);
		context.fill();
		context.fillStyle = "#9da3a7";
		context.beginPath();
		context.arc(x, y, radius * 0.6, 0, Math.PI * 2);
		context.fill();
	}
}

/** Water works: a paved pad and round blue tanks. */
function waterWorks(context: CanvasRenderingContext2D, box: Box) {
	fill(context, box, "#c8cdd0");
	let radius = Math.min(box.width, box.height) * 0.26;
	context.fillStyle = "#4c8fd6";
	context.beginPath();
	context.arc(box.x + box.width / 2, box.y + box.height / 2, radius, 0, Math.PI * 2);
	context.fill();
	context.strokeStyle = "#a8cdf0";
	context.lineWidth = Math.max(1, radius * 0.18);
	context.stroke();
}

/** A pit worked for stone, clay or sand: stepped terraces down to a dark floor. */
function pit(context: CanvasRenderingContext2D, box: Box) {
	let colors = ["#cdb48a", "#b99b6e", "#a48356", "#7d6545"];
	colors.forEach((color, index) => fill(context, inset(box, box.width * 0.08 * index), color));
}

/** A port: a quay with rows of containers. */
function port(context: CanvasRenderingContext2D, box: Box) {
	fill(context, box, "#a9adb0");
	let colors = ["#c0392b", "#2e86c1", "#d4ac0d", "#239b56"];
	let row = box.height / 6;
	for (let index = 0; index < 4; index++) {
		fill(
			context,
			{
				x: box.x + box.width * 0.1,
				y: box.y + row * (1 + index),
				width: box.width * 0.8,
				height: row * 0.7,
			},
			colors[index]!,
		);
	}
}

/** What the art reads beyond the building itself, gathered once per frame. */
export interface ArtContext {
	view: WorldView;
	zoom: number;
	/** Every visible park tile, by `tileKey`, so a park joins its neighbours. */
	parks: ReadonlySet<number>;
}

/**
 * Draws `building` as seen from above into `box`. The category decides the kind of art and the
 * type picks within it (a factory has a stack, a workshop not); shadows come from
 * `drawBuildingShadow`, drawn first.
 */
export function drawBuildingArt(
	context: CanvasRenderingContext2D,
	art: ArtContext,
	building: Building,
	box: Box,
) {
	let { view, zoom } = art;
	let type = BUILDING_TYPES[building.type];
	let category: BuildingCategory | "port" = type?.category ?? "residential";
	if (building.type === "port") return port(context, box);
	if (building.type === "house")
		return house(context, building, box, streetSide(view, building), zoom);
	let masses = massesOf(building);
	let metre = zoom / view.tileSizeMeters;
	if (masses !== null) {
		let use: BlockUse = "home";
		if (category === "commercial") use = "office";
		else if (category === "mixed") use = "mixed";
		else if (category === "industrial") use = "works";
		return block(context, building, box, streetSide(view, building), use, masses, metre);
	}
	if (building.type === "shop") return shop(context, building, box, streetSide(view, building));
	if (category === "industrial") {
		if (
			building.type === "quarry" ||
			building.type === "clayPit" ||
			building.type === "sandDredger"
		) {
			return pit(context, box);
		}
		return works(context, box, streetSide(view, building), building.type !== "workshop");
	}
	if (category === "education") return school(context, box);
	if (category === "health") return care(context, box);
	if (category === "park") return park(context, view, building, box, art.parks);
	if (category === "power") return power(context, building, box);
	if (category === "water") return waterWorks(context, box);
	fill(context, box, "#c8c8c8");
}
