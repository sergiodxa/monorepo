/**
 * Paints everything one look needs on one sheet: a row for each way it faces and a column for each
 * frame. The ways that are the mirror of another are drawn from it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { color } from "@sdxc/raster";
import { success } from "@sdxc/result";

import type { Pose } from "./figure";
import type { Look, Solid } from "./look";
import type { Mesh } from "./mesh";
import type { Patch, Sky } from "./render";

import { figureAt, walkerAt } from "./figure";
import { meshOf } from "./mesh";
import { renderShot, skyOver, spotOf, SUN } from "./render";

/** The pixels of a drawing for each pixel of the page, so it stays sharp on a dense screen. */
export const DETAIL = 2;

/** The space around a drawing, for its border. */
const MARGIN = 3;

/** The headings, one for each row. None mirrors another, or its shadow would fall the wrong way. */
const DRAWN = [0, 1, 2, 3, 4, 5, 6, 7];

/** The frames of an animation: where they start and how many they are. */
export interface Frames {
	from: number;
	count: number;
}

/** What to paint. */
export interface SheetOrder {
	name: string;
	look: Look;
	/** The color of the side. */
	team: string;
}

/** A painted sheet. Sizes are in its own pixels. */
export interface Sheet {
	name: string;
	width: number;
	height: number;
	data: Uint8ClampedArray<ArrayBuffer>;
	/** The size of each frame, and where the middle of the ground is in it. */
	cell: { width: number; height: number; x: number; y: number };
	frames: { idle: Frames; walk: Frames; act: Frames };
	rows: number;
}

/** The row of a heading, and whether to mirror it. */
export function rowOf(heading: number, rows: number): { row: number; isMirrored: boolean } {
	if (rows === 1) return { row: 0, isMirrored: false };
	return { row: DRAWN.indexOf(heading), isMirrored: false };
}

/** The solids of each frame of a look, and which frames each animation takes. */
function framesOf(look: Look): Pick<Sheet, "frames"> & { poses: Solid[][] } {
	if ("model" in look) {
		let { recoils = false, solids, strikes, turns = false } = look.model;
		let still = { from: 0, count: 1 };
		if (strikes !== undefined) {
			let act = { from: 1, count: 1 };
			return { poses: [solids, strikes], frames: { idle: still, walk: still, act } };
		}
		if (!recoils || !turns)
			return { poses: [solids], frames: { idle: still, walk: still, act: still } };
		let back = solids.map((solid): Solid => {
			if (!("limb" in solid)) return solid;
			let [x1, y1, z1, x2, y2, z2, radius] = solid.limb;
			return { ...solid, limb: [x1 - 0.1, y1, z1, x2 - 0.1, y2, z2, radius] };
		});
		return {
			poses: [solids, back],
			frames: { idle: still, walk: still, act: { from: 1, count: 1 } },
		};
	}
	let isWalker = "walker" in look;
	let acts = isWalker ? 1 : 4;
	let poses: Pose[] = [
		{ action: "idle", at: 0 },
		...Array.from({ length: 6 }, (_, step): Pose => ({ action: "walk", at: step / 6 })),
		...Array.from({ length: acts }, (_, step): Pose => ({ action: "act", at: step / 3 })),
	];
	return {
		poses: poses.map((pose) => {
			return "walker" in look ? walkerAt(look.walker, pose) : figureAt(look.figure, pose);
		}),
		frames: {
			idle: { from: 0, count: 1 },
			walk: { from: 1, count: 6 },
			act: { from: 7, count: acts },
		},
	};
}

/** Milliseconds of painting before the thread is let go for a moment. */
const STRETCH = 5;

/** The places of a look on the drawing: every corner, and how far its shadow goes. */
function reachOf({ points }: Mesh, turn: number): Array<{ x: number; y: number }> {
	/** The sun stays where it is while the look turns. */
	let [cos, sin] = [Math.cos(turn), Math.sin(turn)];
	let spots: Array<{ x: number; y: number }> = [];
	for (let index = 0; index < points.length; index += 3) {
		let [px, py, z] = [points[index]!, points[index + 1]!, points[index + 2]!];
		let [x, y] = [px * cos - py * sin, px * sin + py * cos];
		let far = z / SUN[2];
		spots.push(spotOf([x, y, z], 0, DETAIL));
		spots.push(spotOf([x - SUN[0] * far, y - SUN[1] * far, 0], 0, DETAIL));
	}
	return spots;
}

/** The corners of a square around its middle. */
const CORNERS = [
	[-1, -1],
	[1, -1],
	[1, 1],
	[-1, 1],
] as const;

/** The ground painted under a model. */
function patchesOf(solids: Solid[], team: string): Patch[] {
	return solids.flatMap((solid) => {
		if (!("patch" in solid)) return [];
		let [x, y, width, depth] = solid.patch;
		let paint = color(solid.color === "team" ? team : solid.color);
		let { b, g, r } = paint;
		let material = solid.material ?? "earth";
		let surface = { red: r * r, green: g * g, blue: b * b, material };
		return [{ x, y, width, depth, surface }];
	});
}

/**
 * Paints a sheet step by step.
 * @yields Nothing, every few milliseconds of work.
 */
function* paint({ look, name, team }: SheetOrder): Generator<void, Sheet> {
	let { frames, poses } = framesOf(look);
	let isTurning = !("model" in look) || look.model.turns === true;
	let headings = isTurning ? DRAWN : [0];
	let turnOf = (heading: number) => (heading * Math.PI) / 4;
	let patches = isTurning ? [] : patchesOf(poses[0]!, team);
	let [left, top, right, bottom] = [0, 0, 0, 0];
	let grow = ({ x, y }: { x: number; y: number }) => {
		left = Math.min(left, x);
		right = Math.max(right, x);
		top = Math.min(top, y);
		bottom = Math.max(bottom, y);
	};
	let meshes: Mesh[] = [];
	for (let solids of poses) {
		let mesh = meshOf(solids, team);
		meshes.push(mesh);
		yield;
		for (let heading of headings) {
			for (let spot of reachOf(mesh, turnOf(heading))) grow(spot);
		}
		yield;
	}
	for (let { depth, width, x, y } of patches) {
		for (let [sx, sy] of CORNERS) {
			grow(spotOf([x + (sx * width) / 2, y + (sy * depth) / 2, 0], 0, DETAIL));
		}
	}
	let [before, after] = [Math.ceil(-left) + MARGIN, Math.ceil(right) + MARGIN];
	let above = Math.ceil(-top) + MARGIN;
	let cell = {
		width: before + after,
		height: above + Math.ceil(bottom) + MARGIN,
		x: before,
		y: above,
	};
	let [width, height] = [cell.width * poses.length, cell.height * headings.length];
	let data = new Uint8ClampedArray(width * height * 4);
	let skies: Sky[] = [];
	for (let mesh of meshes) skies.push(yield* skyOver(mesh));
	for (let [row, heading] of headings.entries()) {
		for (let [column, mesh] of meshes.entries()) {
			let light = { sky: skies[column]!, isUnit: isTurning, hasShadow: true };
			let shot = { ...cell, ...light, mesh, patches, turn: turnOf(heading), scale: DETAIL };
			let corner = { x: column * cell.width, y: row * cell.height };
			yield* renderShot(shot, data, width, corner);
		}
	}
	yield* sharpen(data, width, height, isTurning ? 0.9 : 0.35);
	if (isTurning) yield* outline(data, width, height);
	return { name, width, height, data, cell, frames, rows: headings.length };
}

/** Paints a sheet, on any thread, letting go of it every few milliseconds. */
export async function paintSheet(order: SheetOrder): Promise<Result<Sheet, Error>> {
	let steps = paint(order);
	let until = performance.now() + STRETCH;
	for (;;) {
		let step = steps.next();
		if (step.done === true) return success(step.value);
		if (performance.now() < until) continue;
		await new Promise((resolve) => setTimeout(resolve, 0));
		until = performance.now() + STRETCH;
	}
}

/**
 * Brings out edges and textures, as much as asked: what is this small needs it to be read.
 * @yields Nothing, after each few rows.
 */
function* sharpen(
	data: Uint8ClampedArray,
	width: number,
	height: number,
	much: number,
): Generator<void> {
	let source = data.slice();
	for (let y = 1; y < height - 1; y++) {
		if (y % 32 === 0) yield;
		for (let x = 1; x < width - 1; x++) {
			let index = (y * width + x) * 4;
			if (source[index + 3]! < 200) continue;
			for (let part = 0; part < 3; part++) {
				let own = source[index + part]!;
				let around = 0;
				for (let other of [index - 4, index + 4, index - width * 4, index + width * 4]) {
					around += source[other + 3]! < 200 ? own : source[other + part]!;
				}
				data[index + part] = own + (own - around / 4) * much;
			}
		}
	}
}

/** The color of the border around a unit, and how much of it covers the ground. */
const INK = [22, 17, 14] as const;
const INK_COVER = 45;

/**
 * Draws a thin dark border around what is painted, so a unit stands out from any ground.
 * @yields Nothing, after each few rows.
 */
function* outline(data: Uint8ClampedArray, width: number, height: number): Generator<void> {
	let alpha = new Uint8Array(width * height);
	for (let index = 0; index < alpha.length; index++) alpha[index] = data[index * 4 + 3]!;
	for (let y = 1; y < height - 1; y++) {
		if (y % 32 === 0) yield;
		for (let x = 1; x < width - 1; x++) {
			let index = y * width + x;
			let own = alpha[index]!;
			if (own > 200) continue;
			let around = Math.max(
				alpha[index - 1]!,
				alpha[index + 1]!,
				alpha[index - width]!,
				alpha[index + width]!,
			);
			let ink = (around / 255) * INK_COVER * (1 - own / 255);
			if (ink < 1) continue;
			let sum = own + ink;
			for (let part = 0; part < 3; part++) {
				data[index * 4 + part] = (data[index * 4 + part]! * own + INK[part]! * ink) / sum;
			}
			data[index * 4 + 3] = sum;
		}
	}
}
