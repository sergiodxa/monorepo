/**
 * Turns volumes into pixel art. For each pixel it finds the volume that is seen, measures the light on it and
 * picks one of the five tones of its material, then draws the black line around it. The camera looks down at
 * 30 degrees from between +f and +q, which is what makes a tile twice as wide as it is tall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art";

import type { Color, Material } from "./colors";
import type { Build, Turn, Vec, Volume } from "./volume";

import { MATERIALS, OUTLINE, PALETTES, hex } from "./colors";
import { cos, hypot } from "./numbers";
import { dot, move, rotation, turned } from "./volume";

const HALF_ROOT = Math.SQRT1_2;
const COS = Math.sqrt(3) / 2;
const SIN = 0.5;

/** The world seen by the camera: right on screen, up on screen, and toward the viewer. */
const CAMERA: Turn = [
	[HALF_ROOT, -HALF_ROOT, 0],
	[-SIN * HALF_ROOT, -SIN * HALF_ROOT, COS],
	[COS * HALF_ROOT, COS * HALF_ROOT, SIN],
];

/** Where the light comes from, as the camera sees it: over the viewer's left shoulder. */
const LIGHT: Vec = [-0.5, 0.68, 0.54];

/** The light at which each tone gives way to the next. */
const STEPS = [0.07, 0.27, 0.53, 0.79] as const;

/** How far apart two volumes must be, in depth, for a line to separate them. */
const LINE_DEPTH = 3.2;

/** How much nearer than a mark something must be to cover it. */
const COVER_DEPTH = 4;

/** How far the shadow of a nearby volume reaches. */
const SHADE_REACH = 3.2;

/** The four pixels around one. */
const AROUND = [
	[1, 0],
	[-1, 0],
	[0, 1],
	[0, -1],
] as const;

/** How a build is drawn. */
export interface RenderOptions {
	/** Where +f points, in radians from the x axis of the floor toward its y axis. */
	yaw?: number;
	/** Changes the grain of the surfaces, so two builds of one material differ. */
	seed?: number;
	/** The size of the canvas and the row of the ground in it; large enough for the build. */
	size?: number;
	ground?: number;
}

/** A volume as the camera sees it, with the numbers of its distance function at hand. */
interface Solid {
	volume: Volume;
	material: number;
	shines: boolean;
	/** The box it fits in on screen, and its nearest and farthest depth. */
	left: number;
	right: number;
	low: number;
	high: number;
	near: number;
	far: number;
}

const NAMES = Object.keys(MATERIALS) as Material[];

function prepare(volume: Volume): Solid {
	let shines = volume.finish.endsWith("*");
	let material = NAMES.indexOf((shines ? volume.finish.slice(0, -1) : volume.finish) as Material);
	let reach: number;
	let ends: Vec[];
	if (volume.shape === "limb") {
		reach = Math.max(volume.start, volume.end);
		ends = [volume.from, volume.to];
	} else {
		if (volume.shape === "ball") reach = Math.max(...volume.radii);
		else if (volume.shape === "drum") reach = hypot(volume.radius, volume.half);
		else reach = Math.sqrt(dot(volume.half, volume.half));
		ends = [volume.center];
	}
	let least = (axis: 0 | 1 | 2) => Math.min(...ends.map((end) => end[axis])) - reach - 0.6;
	let most = (axis: 0 | 1 | 2) => Math.max(...ends.map((end) => end[axis])) + reach + 0.6;
	return {
		volume,
		material,
		shines,
		left: least(0),
		right: most(0),
		low: least(1),
		high: most(1),
		near: most(2),
		far: least(2),
	};
}

/** The place `x, y, z` of the camera measured along the axes of a turned volume. */
function local(center: Vec, turn: Turn, x: number, y: number, z: number): [number, number, number] {
	let a = x - center[0];
	let b = y - center[1];
	let c = z - center[2];
	return [
		a * turn[0][0] + b * turn[1][0] + c * turn[2][0],
		a * turn[0][1] + b * turn[1][1] + c * turn[2][1],
		a * turn[0][2] + b * turn[1][2] + c * turn[2][2],
	];
}

/** How far a place is from the surface of a volume; negative inside it. */
function distance(volume: Volume, x: number, y: number, z: number): number {
	if (volume.shape === "limb") {
		let { from, to } = volume;
		let [ax, ay, az] = [x - from[0], y - from[1], z - from[2]];
		let [bx, by, bz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
		let length = bx * bx + by * by + bz * bz;
		let at = length === 0 ? 0 : Math.min(1, Math.max(0, (ax * bx + ay * by + az * bz) / length));
		let [cx, cy, cz] = [ax - at * bx, ay - at * by, az - at * bz];
		let far =
			Math.sqrt(cx * cx + cy * cy + cz * cz) - (volume.start + (volume.end - volume.start) * at);
		if (volume.floor === null) return far;
		return Math.max(far, volume.floor - (y * COS + z * SIN));
	}
	let [a, b, c] = local(volume.center, volume.turn, x, y, z);
	if (volume.shape === "ball") {
		let [ra, rb, rc] = volume.radii;
		let outer = hypot(a / ra, b / rb, c / rc);
		if (outer < 1e-6) return -Math.min(ra, rb, rc);
		return (outer * (outer - 1)) / hypot(a / (ra * ra), b / (rb * rb), c / (rc * rc));
	}
	if (volume.shape === "drum") {
		let [side, top] = [hypot(a, b) - volume.radius, Math.abs(c) - volume.half];
		return hypot(Math.max(side, 0), Math.max(top, 0)) + Math.min(Math.max(side, top), 0);
	}
	let { half, round } = volume;
	let [da, db, dc] = [
		Math.abs(a) - half[0] + round,
		Math.abs(b) - half[1] + round,
		Math.abs(c) - half[2] + round,
	];
	let outside = hypot(Math.max(da, 0), Math.max(db, 0), Math.max(dc, 0));
	return outside + Math.min(Math.max(da, db, dc), 0) - round;
}

/** The distance to the closest of several solids. */
function closest(solids: Solid[], x: number, y: number, z: number): number {
	let best = Infinity;
	for (let solid of solids) best = Math.min(best, distance(solid.volume, x, y, z));
	return best;
}

/** A number from 0 to 1 that only depends on its four integers. */
export function noise(a: number, b: number, c: number, seed: number): number {
	let value = Math.imul(a, 7919) + Math.imul(b, 104_729) + Math.imul(c, 1_299_709) + seed * 9176;
	value = Math.imul(value ^ (value >>> 15), 0x2c1b3c6d);
	value = Math.imul(value ^ (value >>> 12), 0x297a2d39);
	return ((value ^ (value >>> 15)) >>> 0) / 4_294_967_296;
}

/** The grain of a surface, which stays in place on the volume while it moves. */
function grain(volume: Volume, x: number, y: number, z: number, seed: number): number {
	let [a, b, c] =
		volume.shape === "limb"
			? [x - volume.from[0], y - volume.from[1], z - volume.from[2]]
			: local(volume.center, volume.turn, x, y, z);
	return noise(Math.floor(a / 2.1), Math.floor(b / 2.1), Math.floor(c / 2.1), seed);
}

/** The tones seen in a square of pixels: `material * 8 + tone`, or -1 where there is nothing. */
interface Seen {
	tones: Int16Array;
	depth: Float64Array;
}

/** Follows the ray of every pixel to the first surface and measures the light there. */
function see(solids: Solid[], size: number, ground: number, seed: number): Seen {
	let tones = new Int16Array(size * size).fill(-1);
	let depth = new Float64Array(size * size).fill(-200);
	for (let row = 0; row < size; row += 1) {
		for (let column = 0; column < size; column += 1) {
			let x = column + 0.5 - size / 2;
			let y = ground - row - 0.5;
			let ahead = solids.filter(
				(solid) => x > solid.left && x < solid.right && y > solid.low && y < solid.high,
			);
			if (ahead.length === 0) continue;
			let z = Math.max(...ahead.map((solid) => solid.near));
			let end = Math.min(...ahead.map((solid) => solid.far));
			let away = Infinity;
			for (let step = 0; step < 160 && z > end; step += 1) {
				away = closest(ahead, x, y, z);
				if (away < 0.03) break;
				z -= away * 0.85;
			}
			if (away >= 0.03) continue;
			let index = row * size + column;
			depth[index] = z;
			tones[index] = tone(solids, ahead, x, y, z, seed);
		}
	}
	return { tones, depth };
}

/** The material and tone of a surface at the place where a ray met it. */
function tone(
	solids: Solid[],
	ahead: Solid[],
	x: number,
	y: number,
	z: number,
	seed: number,
): number {
	let hit = ahead[0];
	let best = Infinity;
	for (let solid of ahead) {
		let far = distance(solid.volume, x, y, z);
		if (far < best) [best, hit] = [far, solid];
	}
	if (hit === undefined) return -1;
	let e = 0.35;
	let nx = closest(ahead, x + e, y, z) - closest(ahead, x - e, y, z);
	let ny = closest(ahead, x, y + e, z) - closest(ahead, x, y - e, z);
	let nz = closest(ahead, x, y, z + e) - closest(ahead, x, y, z - e);
	let length = hypot(nx, ny, nz) + 1e-9;
	[nx, ny, nz] = [nx / length, ny / length, nz / length];
	let open = closest(solids, x + nx * SHADE_REACH, y + ny * SHADE_REACH, z + nz * SHADE_REACH);
	let shade = 0.45 + 0.55 * Math.min(1, Math.max(0, open / SHADE_REACH));
	let light = ((nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) * 0.72 + 0.22) * shade;
	light += (grain(hit.volume, x, y, z, seed) - 0.5) * 0.1;
	let level = STEPS.filter((step) => light >= step).length;
	if (hit.shines) level = Math.min(4, level + 1);
	return hit.material * 8 + level;
}

/** Gives a pixel with no equal beside it the tone of a neighbor of its material, so no speck is left alone. */
function clean(tones: Int16Array, size: number): Int16Array {
	let next = tones.slice();
	for (let index = 0; index < tones.length; index += 1) {
		let own = tones[index] ?? -1;
		if (own < 0) continue;
		let beside = AROUND.map(([x, y]) => tones[index + x + y * size] ?? -1);
		if (beside.includes(own)) continue;
		let best = Math.max(...beside.filter((near) => near >> 3 === own >> 3), -1);
		if (best >= 0) next[index] = best;
	}
	return next;
}

/**
 * Draws the eyes and mouths where the face is not covered by something nearer. On the +q side of the camera
 * the same face is seen mirrored.
 */
function drawMarks(
	drawing: Bitmap,
	depth: Float64Array,
	build: Build,
	yaw: number,
	ground: number,
): void {
	let size = drawing.width;
	if (cos(yaw - Math.PI / 4) <= 0.3) return;
	let mirrored = yaw > Math.PI / 4;
	let turn = rotation(0, mirrored ? Math.PI / 2 - yaw : yaw);
	for (let mark of build.marks) {
		let [f, q, z] = mark.at;
		let [right, up, near] = turned(CAMERA, turned(turn, [f, mirrored ? -q : q, z]));
		let top = Math.floor(ground - up);
		for (let [j, line] of mark.rows.entries()) {
			let left = Math.floor(right + size / 2);
			for (let [i, letter] of line.split("").entries()) {
				let color = mark.colors[letter];
				let x = mirrored ? size - 1 - left - i : left + i;
				let y = top + j;
				if (color === undefined || drawing.get(x, y) === null) continue;
				if ((depth[y * size + x] ?? 0) > near + COVER_DEPTH) continue;
				drawing.set(x, y, hex(color));
			}
		}
	}
}

/** Draws a build standing on the ground, cropped to its pixels, with its anchor under its origin. */
export function render(build: Build, options: RenderOptions = {}): Bitmap {
	let { yaw = 0, seed = 1, size = 160, ground = 118 } = options;
	let world = move(build.volumes, rotation(0, yaw), [0, 0, 0]);
	let solids = move(world, CAMERA, [0, 0, 0]).map(prepare);
	let { tones, depth } = see(solids, size, ground, seed);
	tones = clean(clean(tones, size), size);
	let drawing = new Bitmap({
		width: size,
		height: size,
		anchor: { x: size / 2, y: ground },
		palettes: PALETTES,
	});
	for (let index = 0; index < tones.length; index += 1) {
		let x = index % size;
		let y = Math.floor(index / size);
		let own = tones[index] ?? -1;
		let nearest = Math.max(...AROUND.map(([i, j]) => depth[index + i + j * size] ?? -200));
		if (own < 0) {
			if (nearest > -200) drawing.set(x, y, OUTLINE);
			continue;
		}
		let color: Color = MATERIALS[NAMES[own >> 3] ?? "dark"][own & 7] ?? OUTLINE;
		drawing.set(x, y, nearest - (depth[index] ?? 0) > LINE_DEPTH ? OUTLINE : color);
	}
	drawMarks(drawing, depth, build, yaw, ground);
	return drawing.trim();
}
