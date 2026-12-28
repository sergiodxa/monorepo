/**
 * Paints triangles as the map shows them, from above and to one side, two pixels across for each one
 * down. Each pixel finds what is in front, asks its material, and takes light from the sun and from
 * every part of the sky it can see, so things throw shadows and corners get dark.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "./look";
import type { Mesh, Surface } from "./mesh";

import { TILE } from "./draw";
import { type Grain, grainAt, rough, smooth } from "./material";
import { waysOn } from "./mesh";

/** The pixels of a tile's side, before the view squeezes it. */
const SPAN = TILE.width / Math.SQRT2;

/** The samples of each pixel, across and down. */
const FINE = 2;

const HALF = Math.SQRT1_2;

/** The page's right and up, and the way to the camera. */
const VIEW: Basis = {
	right: [HALF, -HALF, 0],
	up: [-HALF / 2, -HALF / 2, Math.sqrt(3) / 2],
	toward: [(Math.sqrt(3) / 2) * HALF, (Math.sqrt(3) / 2) * HALF, 0.5],
};

/** The sun comes from the left of the page, so what stands throws its shadow to the right. */
export const SUN: Point = unit([-0.36, 0.52, 1]);

/** Light that comes back from the ground and from what is around, from the right of the page. */
const FILL: Point = unit([0.85, 0.15, 0.35]);

const SUNLIGHT: Point = [1.42, 1.27, 0.98];
const SKYLIGHT: Point = [0.56, 0.59, 0.66];
const FILL_LIGHT: Point = [0.36, 0.33, 0.28];

/** Three ways that are square to each other. */
interface Basis {
	right: Point;
	up: Point;
	toward: Point;
}

/** A piece of ground painted under a model, melting into the map at its edges. */
export interface Patch {
	x: number;
	y: number;
	width: number;
	depth: number;
	surface: Surface;
}

/** What one frame needs. */
export interface Shot {
	mesh: Mesh;
	sky: Sky;
	patches: Patch[];
	/** In radians, around the middle of the ground. */
	turn: number;
	/** Pixels of the drawing for each pixel of the page. */
	scale: number;
	/** Whether it moves: small things take a harder light and deeper dyes, to stand out. */
	isUnit: boolean;
	/** Whether it throws its shadow on the ground. */
	hasShadow: boolean;
	/** The size in pixels, and where the middle of the ground is. */
	width: number;
	height: number;
	x: number;
	y: number;
}

function unit(point: Point): Point {
	let length = Math.hypot(...point);
	return [point[0] / length, point[1] / length, point[2] / length];
}

function dot(one: Point, other: Point): number {
	return one[0] * other[0] + one[1] * other[1] + one[2] * other[2];
}

/** The ways of something that looks from a side. */
function lookFrom(toward: Point): Basis {
	let long = Math.hypot(toward[0], toward[1]);
	let right: Point = [-toward[1] / long, toward[0] / long, 0];
	let up: Point = [
		toward[1] * right[2] - toward[2] * right[1],
		toward[2] * right[0] - toward[0] * right[2],
		toward[0] * right[1] - toward[1] * right[0],
	];
	return { right, up, toward };
}

/** The parts of the sky, two rings of them, and how much light each one gives. */
const SKY = [0, 1, 2, 3, 4, 5, 6, 7].map((index) => {
	let isLow = index < 5;
	let angle = isLow ? (index / 5) * Math.PI * 2 + 0.3 : ((index - 5) / 3) * Math.PI * 2;
	let height = isLow ? 0.42 : 0.85;
	let flat = Math.sqrt(1 - height * height);
	let way: Point = [Math.cos(angle) * flat, Math.sin(angle) * flat, height];
	return { basis: lookFrom(way), share: isLow ? 0.22 : 0.3 };
});

/** How far each point of a scene is from a light, seen from it. */
class Shade {
	readonly #depth: Float32Array;
	readonly #width: number;
	readonly #height: number;
	readonly #left: number;
	readonly #low: number;

	constructor(
		points: Float32Array,
		private readonly basis: Basis,
		private readonly detail: number,
	) {
		let { right, toward, up } = basis;
		let [left, low, wide, high] = [Infinity, Infinity, -Infinity, -Infinity];
		let count = points.length / 3;
		let placed = new Float32Array(points.length);
		for (let index = 0; index < count; index++) {
			let [x, y, z] = [points[index * 3]!, points[index * 3 + 1]!, points[index * 3 + 2]!];
			let across = (x * right[0] + y * right[1] + z * right[2]) * detail;
			let above = (x * up[0] + y * up[1] + z * up[2]) * detail;
			placed[index * 3] = across;
			placed[index * 3 + 1] = above;
			placed[index * 3 + 2] = x * toward[0] + y * toward[1] + z * toward[2];
			left = Math.min(left, across);
			wide = Math.max(wide, across);
			low = Math.min(low, above);
			high = Math.max(high, above);
		}
		this.#left = Math.floor(left) - 1;
		this.#low = Math.floor(low) - 1;
		this.#width = Math.max(1, Math.ceil(wide) + 2 - this.#left);
		this.#height = Math.max(1, Math.ceil(high) + 2 - this.#low);
		this.#depth = new Float32Array(this.#width * this.#height).fill(-Infinity);
		for (let index = 0; index < count; index += 3) {
			this.#cover(placed, index * 3);
		}
	}

	#cover(placed: Float32Array, from: number): void {
		let ax = placed[from]! - this.#left;
		let ay = placed[from + 1]! - this.#low;
		let bx = placed[from + 3]! - this.#left;
		let by = placed[from + 4]! - this.#low;
		let cx = placed[from + 6]! - this.#left;
		let cy = placed[from + 7]! - this.#low;
		let area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
		if (Math.abs(area) < 1e-6) return;
		let [az, bz, cz] = [placed[from + 2]!, placed[from + 5]!, placed[from + 8]!];
		let startX = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
		let endX = Math.min(this.#width - 1, Math.ceil(Math.max(ax, bx, cx)));
		let startY = Math.max(0, Math.floor(Math.min(ay, by, cy)));
		let endY = Math.min(this.#height - 1, Math.ceil(Math.max(ay, by, cy)));
		let [stepB, stepC] = [(cy - ay) / area, -(by - ay) / area];
		let kept = this.#depth;
		for (let row = startY; row <= endY; row++) {
			let y = row + 0.5 - ay;
			let x = startX + 0.5 - ax;
			let b = (x * (cy - ay) - y * (cx - ax)) / area;
			let c = ((bx - ax) * y - (by - ay) * x) / area;
			let index = row * this.#width + startX;
			for (let column = startX; column <= endX; column++, index++, b += stepB, c += stepC) {
				if (b < 0 || c < 0 || b + c > 1) continue;
				let depth = az + (bz - az) * b + (cz - az) * c;
				if (depth > kept[index]!) kept[index] = depth;
			}
		}
	}

	#isFree(column: number, row: number, depth: number): number {
		if (column < 0 || row < 0 || column >= this.#width || row >= this.#height) return 1;
		return this.#depth[row * this.#width + column]! > depth ? 0 : 1;
	}

	/** Whether a point sees the light, 1 when it does. */
	reach(x: number, y: number, z: number, slack: number): number {
		let { right, toward, up } = this.basis;
		let across = (x * right[0] + y * right[1] + z * right[2]) * this.detail - this.#left;
		let above = (x * up[0] + y * up[1] + z * up[2]) * this.detail - this.#low;
		let depth = x * toward[0] + y * toward[1] + z * toward[2] + slack;
		return this.#isFree(Math.floor(across), Math.floor(above), depth);
	}

	/** The same with a soft edge. */
	reachSoftly(x: number, y: number, z: number, slack: number): number {
		let { right, toward, up } = this.basis;
		let across = (x * right[0] + y * right[1] + z * right[2]) * this.detail - this.#left - 0.5;
		let above = (x * up[0] + y * up[1] + z * up[2]) * this.detail - this.#low - 0.5;
		let depth = x * toward[0] + y * toward[1] + z * toward[2] + slack;
		let [column, row] = [Math.floor(across), Math.floor(above)];
		let [dx, dy] = [across - column, above - row];
		return (
			this.#isFree(column, row, depth) * (1 - dx) * (1 - dy) +
			this.#isFree(column + 1, row, depth) * dx * (1 - dy) +
			this.#isFree(column, row + 1, depth) * (1 - dx) * dy +
			this.#isFree(column + 1, row + 1, depth) * dx * dy
		);
	}
}

/** The sky over a scene: what each part of it reaches. */
export type Sky = Array<{ shade: Shade; way: Point; share: number }>;

/**
 * Finds what every part of the sky reaches. It goes with the scene when that turns, so one sky serves
 * every heading.
 * @yields Nothing, after each part.
 */
export function* skyOver({ points }: Mesh): Generator<void, Sky> {
	let sky: Sky = [];
	for (let { basis, share } of SKY) {
		sky.push({ shade: new Shade(points, basis, 44), way: basis.toward, share });
		yield;
	}
	return sky;
}

/** Where a point of a turned scene falls on the drawing, from the middle of the ground. */
export function spotOf([x, y, z]: Point, turn: number, scale: number): { x: number; y: number } {
	let point: Point = [
		x * Math.cos(turn) - y * Math.sin(turn),
		x * Math.sin(turn) + y * Math.cos(turn),
		z,
	];
	return {
		x: dot(point, VIEW.right) * SPAN * scale,
		y: -dot(point, VIEW.up) * SPAN * scale,
	};
}

/** Turns places or ways around the middle. */
function turnAll(values: Float32Array, turn: number): Float32Array {
	if (turn === 0) return values;
	let [cos, sin] = [Math.cos(turn), Math.sin(turn)];
	let turned = new Float32Array(values.length);
	for (let index = 0; index < values.length; index += 3) {
		let [x, y] = [values[index]!, values[index + 1]!];
		turned[index] = x * cos - y * sin;
		turned[index + 1] = x * sin + y * cos;
		turned[index + 2] = values[index + 2]!;
	}
	return turned;
}

/** What is in front at each sample. */
interface Front {
	depth: Float32Array;
	/** The triangle, from 1, and how much of its second and third corners. */
	triangle: Uint32Array;
	second: Float32Array;
	third: Float32Array;
}

/** Samples looked at before the thread may be let go. */
const STRIDE = 200_000;

/**
 * Finds what is in front at each sample of a frame.
 * @yields Nothing, after some thousands of samples.
 */
function* findFront(
	points: Float32Array,
	normals: Float32Array,
	shot: Shot,
): Generator<void, Front> {
	let [wide, tall] = [shot.width * FINE, shot.height * FINE];
	let size = wide * tall;
	let front: Front = {
		depth: new Float32Array(size).fill(-Infinity),
		triangle: new Uint32Array(size),
		second: new Float32Array(size),
		third: new Float32Array(size),
	};
	let detail = SPAN * shot.scale * FINE;
	let { right, toward, up } = VIEW;
	let place = [0, 0, 0, 0, 0, 0, 0, 0, 0];
	let looked = 0;
	for (let from = 0; from < points.length; from += 9) {
		let faces = 0;
		for (let corner = 0; corner < 3; corner++) {
			let at = from + corner * 3;
			let [x, y, z] = [points[at]!, points[at + 1]!, points[at + 2]!];
			place[corner * 3] = (x * right[0] + y * right[1] + z * right[2]) * detail + shot.x * FINE;
			place[corner * 3 + 1] = -(x * up[0] + y * up[1] + z * up[2]) * detail + shot.y * FINE;
			place[corner * 3 + 2] = x * toward[0] + y * toward[1] + z * toward[2];
			let agrees =
				normals[at]! * toward[0] + normals[at + 1]! * toward[1] + normals[at + 2]! * toward[2];
			if (agrees > -0.35) faces += 1;
		}
		if (faces === 0) continue;
		let [ax, ay, az, bx, by, bz, cx, cy, cz] = place as [
			number,
			number,
			number,
			number,
			number,
			number,
			number,
			number,
			number,
		];
		let area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
		if (Math.abs(area) < 1e-6) continue;
		let startX = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
		let endX = Math.min(wide - 1, Math.ceil(Math.max(ax, bx, cx)));
		let startY = Math.max(0, Math.floor(Math.min(ay, by, cy)));
		let endY = Math.min(tall - 1, Math.ceil(Math.max(ay, by, cy)));
		let stepB = (cy - ay) / area;
		let stepC = -(by - ay) / area;
		looked += (endX - startX + 1) * (endY - startY + 1) + 60;
		if (looked > STRIDE) {
			looked = 0;
			yield;
		}
		for (let row = startY; row <= endY; row++) {
			let y = row + 0.5 - ay;
			let b = ((startX + 0.5 - ax) * (cy - ay) - y * (cx - ax)) / area;
			let c = ((bx - ax) * y - (by - ay) * (startX + 0.5 - ax)) / area;
			let index = row * wide + startX;
			for (let column = startX; column <= endX; column++, index++, b += stepB, c += stepC) {
				if (b < -1e-6 || c < -1e-6 || b + c > 1.000001) continue;
				let depth = az + (bz - az) * b + (cz - az) * c;
				if (depth <= front.depth[index]!) continue;
				front.depth[index] = depth;
				front.triangle[index] = from / 9 + 1;
				front.second[index] = b;
				front.third[index] = c;
			}
		}
	}
	return front;
}

/** Where a polished face shows the sun. */
const HALFWAY: Point = unit([
	SUN[0] + VIEW.toward[0],
	SUN[1] + VIEW.toward[1],
	SUN[2] + VIEW.toward[2],
]);

/** How high dirt climbs, in tiles. */
const DIRT = 0.22;

/** How much of its color everything loses. */
const PALE = 0.08;

/** How deep the dyes of what a unit wears are. */
const DEEP: Partial<Record<Surface["material"], number>> = {
	wool: 0.92,
	leather: 0.8,
	metal: 1.1,
	mail: 0.75,
};

/** Turns light into what a screen shows, holding back the brightest. */
function tone(light: number): number {
	return Math.sqrt((light * 1.12) / (1 + light * 0.3));
}

/** The dye a stripe is left without. */
const UNDYED: Point = [0.72, 0.64, 0.46];

/**
 * Paints a frame into straight pixels, a few rows at a time, so whoever calls can let go of the thread
 * between two of them.
 * @yields Nothing, after each few rows.
 */
export function* renderShot(
	shot: Shot,
	data: Uint8ClampedArray,
	stride: number,
	corner: { x: number; y: number },
): Generator<void> {
	let { mesh, patches, sky } = shot;
	let points = turnAll(mesh.points, shot.turn);
	let normals = turnAll(mesh.normals, shot.turn);
	let front = yield* findFront(points, normals, shot);
	yield;
	let sun = new Shade(points, lookFrom(SUN), 110);
	yield;
	let [cos, sin] = [Math.cos(shot.turn), Math.sin(shot.turn)];
	let grain: Grain = { shade: 1, warmth: 0, across: 0, up: 0, shine: 0 };
	let detail = SPAN * shot.scale * FINE;
	let [wide, normal]: [number, Point] = [shot.width * FINE, [0, 0, 1]];
	let { right, toward, up } = VIEW;
	/** The light at a place: how much of the sun and of the sky. */
	let skyAt = (x: number, y: number, z: number, way: Point): number => {
		let sum = 0;
		/** Back to how the scene stood before it turned, and a little off its face. */
		let [wayX, wayY] = [way[0] * cos + way[1] * sin, way[1] * cos - way[0] * sin];
		let [fromX, fromY] = [x * cos + y * sin + wayX * 0.03, y * cos - x * sin + wayY * 0.03];
		let fromZ = z + way[2] * 0.03;
		for (let { shade, share, way: from } of sky) {
			let agrees = wayX * from[0] + wayY * from[1] + way[2] * from[2];
			if (agrees > 0) sum += agrees * share * shade.reach(fromX, fromY, fromZ, 0.03);
		}
		return sum;
	};
	for (let row = 0; row < shot.height; row++) {
		if (row % 16 === 15) yield;
		for (let column = 0; column < shot.width; column++) {
			let [red, green, blue, cover] = [0, 0, 0, 0];
			/** Samples of one pixel on the same thing see the same sky. */
			let [seen, seenAt, open] = [-1, 0, 0];
			/** The samples this one stands for, which is all of them where every one would be the same. */
			let times = 1;
			let first = row * FINE * wide + column * FINE;
			let one = front.triangle[first]!;
			let isEven =
				one === front.triangle[first + 1]! &&
				one === front.triangle[first + wide]! &&
				one === front.triangle[first + wide + 1]!;
			if (isEven && (shot.isUnit || (one === 0 && patches.length === 0))) times = FINE * FINE;
			for (let sample = 0; sample < FINE * FINE; sample += times) {
				let fineX = column * FINE + (sample % FINE);
				let fineY = row * FINE + Math.floor(sample / FINE);
				let index = fineY * wide + fineX;
				let across = (fineX + 0.5 - shot.x * FINE) / detail;
				let above = -(fineY + 0.5 - shot.y * FINE) / detail;
				let triangle = front.triangle[index]!;
				let part = 1;
				let surface: Surface | null = null;
				let [x, y, z] = [0, 0, 0];
				let isTurning = false;
				if (triangle === 0) {
					/** Nothing stands here: the ground, where the view goes through its height. */
					let depth = (0 - up[2] * above) / toward[2];
					x = right[0] * across + up[0] * above + toward[0] * depth;
					y = right[1] * across + up[1] * above + toward[1] * depth;
					normal[0] = 0;
					normal[1] = 0;
					normal[2] = 1;
					part = 0;
					for (let patch of patches) {
						let edge = Math.min(
							patch.width / 2 - Math.abs(x - patch.x),
							patch.depth / 2 - Math.abs(y - patch.y),
						);
						if (edge < -0.1) continue;
						let own = smooth(0.02, 0.2, edge + (rough(x * 3.1, y * 3.1) - 0.5) * 0.5 + 0.02);
						if (own <= part) continue;
						part = own;
						surface = patch.surface;
					}
					if (surface !== null) grainAt(surface.material, x, y, grain);
				} else {
					let depth = front.depth[index]!;
					x = right[0] * across + up[0] * above + toward[0] * depth;
					y = right[1] * across + up[1] * above + toward[1] * depth;
					z = up[2] * above + toward[2] * depth;
					let [b, c] = [front.second[index]!, front.third[index]!];
					let a = 1 - b - c;
					let at = (triangle - 1) * 9;
					for (let axis = 0; axis < 3; axis++) {
						normal[axis] =
							normals[at + axis]! * a + normals[at + axis + 3]! * b + normals[at + axis + 6]! * c;
					}
					surface = mesh.surfaces[mesh.owners[triangle - 1]!]!;
					let from = (triangle - 1) * 6;
					let { places } = mesh;
					grainAt(
						surface.material,
						places[from]! * a + places[from + 2]! * b + places[from + 4]! * c,
						places[from + 1]! * a + places[from + 3]! * b + places[from + 5]! * c,
						grain,
					);
					isTurning = surface.material === "leaves";
				}
				if (surface === null && !shot.hasShadow) continue;
				/** The way the light sees, before the material leans it. */
				let agrees = dot(normal, SUN);
				let sunny =
					agrees > 0 || isTurning
						? sun.reachSoftly(
								x + normal[0] * 0.012,
								y + normal[1] * 0.012,
								z + normal[2] * 0.012,
								0.022,
							)
						: 0;
				let owner = triangle === 0 ? 0 : mesh.owners[triangle - 1]! + 1;
				let away = front.depth[index]!;
				if (owner !== seen || (owner > 0 && Math.abs(away - seenAt) > 0.03) || isTurning) {
					open = skyAt(x, y, z, normal);
					[seen, seenAt] = [owner, away];
				}
				if (surface === null) {
					/** Bare ground only gets darker, by as much light as it lost. */
					let left = (sunny * SUN[2] * SUNLIGHT[1] + open * SKYLIGHT[1]) / GROUND_LIGHT;
					cover += times * Math.min(0.62, Math.max(0, 1 - Math.sqrt(left)) * 0.95);
					continue;
				}
				if (grain.across !== 0 || grain.up !== 0) {
					let [side, rise] = waysOn(normal);
					for (let axis = 0; axis < 3; axis++) {
						normal[axis] = normal[axis]! + side[axis]! * grain.across + rise[axis]! * grain.up;
					}
					let length = Math.hypot(...normal);
					for (let axis = 0; axis < 3; axis++) normal[axis] = normal[axis]! / length;
				}
				let direct = Math.max(0, dot(normal, SUN)) * sunny;
				/** Light goes through leaves. */
				if (isTurning) direct = direct * 0.75 + 0.22 * sunny;
				let back = Math.max(0, dot(normal, FILL)) * (0.35 + open * 0.65);
				let { blue: ownBlue, green: ownGreen, red: ownRed } = surface;
				let shade = grain.shade;
				if (shade >= 2) {
					shade -= 2;
					[ownRed, ownGreen, ownBlue] = UNDYED;
				}
				shade *= shade;
				/** Dirt climbs from the ground. */
				if (triangle !== 0 && z < DIRT && shot.hasShadow) shade *= 0.66 + (z / DIRT) * 0.34;
				let warm = grain.warmth * 0.16;
				let shine = 0;
				if (grain.shine > 0) {
					let meets = Math.max(0, dot(normal, HALFWAY));
					shine = grain.shine * (meets ** 24 * 0.9 * sunny + meets ** 4 * 0.12 * open);
				}
				if (shot.isUnit) shade *= DEEP[surface.material] ?? 0.8;
				/** Steel shows what is around it: bright sky above, dark ground below. */
				if (grain.shine > 0.4 && shot.isUnit) {
					let bounce = 2 * dot(normal, toward) * normal[2] - toward[2];
					shade *= 0.16 + 0.95 * smooth(0.05, 0.98, bounce) + 0.22 * smooth(-0.1, -0.7, bounce);
				}
				let own = surface.material === "glow" ? 1.5 : 0;
				let light = (channel: 0 | 1 | 2) =>
					own +
					direct * SUNLIGHT[channel] * (shot.isUnit ? 1.45 : 1) +
					(open + 0.09) * (shot.isUnit ? 0.58 : 1) * SKYLIGHT[channel] +
					back * FILL_LIGHT[channel];
				let litRed = ownRed * shade * (1 + warm) * light(0) + shine;
				let litGreen = ownGreen * shade * (1 + warm * 0.1) * light(1) + shine;
				let litBlue = ownBlue * shade * (1 - warm) * light(2) + shine * 0.9;
				/** Paler than the paint is, and never quite white, as under a real sky. */
				let gray = (litRed * 0.3 + litGreen * 0.59 + litBlue * 0.11) * PALE;
				red += tone(litRed * (1 - PALE) + gray) * part * times;
				green += tone(litGreen * (1 - PALE) + gray) * part * times;
				blue += tone(litBlue * (1 - PALE) + gray) * part * times;
				cover += part * times;
				if (part < 1 && shot.hasShadow) {
					let left = (sunny * SUN[2] * SUNLIGHT[1] + open * SKYLIGHT[1]) / GROUND_LIGHT;
					cover += (1 - part) * Math.min(0.62, Math.max(0, 1 - Math.sqrt(left)) * 0.95);
				}
			}
			if (cover <= 0) continue;
			let target = ((corner.y + row) * stride + corner.x + column) * 4;
			data[target] = (red / cover) * 255;
			data[target + 1] = (green / cover) * 255;
			data[target + 2] = (blue / cover) * 255;
			data[target + 3] = (cover / (FINE * FINE)) * 255;
		}
	}
}

/** The light of open ground, to tell how much a shadow takes. */
const GROUND_LIGHT =
	SUN[2] * SUNLIGHT[1] +
	SKYLIGHT[1] * SKY.reduce((sum, { basis, share }) => sum + basis.toward[2] * share, 0);
