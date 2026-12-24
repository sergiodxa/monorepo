/**
 * The strokes every part of a frame shares: a picture held by a point, a figure by its feet, a light by its
 * middle and the shadow under what stands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "~/app/services/game/types";
import type { Picture } from "~/resources/art/sprite";

import { DETAIL, place, sizeOf, snap } from "~/resources/art/sprite";

import type { Brush } from "./scene";

/** Where a picture is held: the point of it that stays in place as it turns. */
interface Grip {
	x: number;
	y: number;
	turn?: number;
	/** The point of the picture, by default the bottom of its middle. */
	from?: readonly [x: number, y: number];
}

/** The frame of a walk for a distance covered. */
export function stride(walked: number): number {
	return Math.floor(walked / 8.5) % 4;
}

/** Draws a light by its center, at a share of its size and always of whole pixels. */
export function drawLight(
	context: CanvasRenderingContext2D,
	light: Picture,
	{ x, y }: Vector,
	size = 1,
): void {
	let radius = snap((sizeOf(light).width / 2) * size);
	context.drawImage(light, snap(x) - radius, snap(y) - radius, radius * 2, radius * 2);
}

/** Draws a picture held by a point, turned around it. */
export function hold(
	brush: Pick<Brush, "context">,
	picture: Picture | null,
	{ from, turn = 0, x, y }: Grip,
): void {
	if (picture === null) return;
	let { context } = brush;
	let { height, width } = sizeOf(picture);
	let [gripX, gripY] = from ?? [width / 2, height - 2];
	context.save();
	context.translate(snap(x), snap(y));
	context.rotate(turn);
	place(context, picture, -snap(gripX), -snap(gripY));
	context.restore();
}

/** The shadow under anything that stands. */
export function castShadow(brush: Brush, x: number, y: number, size = 1): void {
	let { context } = brush;
	context.fillStyle = "#12101c88";
	let half = snap(6 * size);
	context.fillRect(snap(x) - half, snap(y) - 2, half * 2, 3);
	context.fillRect(snap(x) - half + 2, snap(y) - 3, half * 2 - 4, 5);
}

/** How many times its size the head of a figure is when heads are giant, which keeps its pixels even. */
const GIANT_HEAD = 1.5;

/**
 * Draws a figure by its feet, larger when it is a strong one. One whose neck is known, counted in units
 * from the top of its picture, has its head grow from there when heads are giant.
 */
export function drawBody(
	{ context, isGiant }: Pick<Brush, "context" | "isGiant">,
	picture: Picture,
	x: number,
	y: number,
	size: number,
	neck = 0,
): void {
	let whole = sizeOf(picture);
	let width = snap(whole.width * size);
	let height = snap(whole.height * size);
	let left = x - snap(width / 2);
	if (!isGiant || neck === 0) {
		context.drawImage(picture, left, y - height, width, height);
		return;
	}
	let cut = neck * DETAIL;
	let shoulders = y - height + snap(neck * size);
	let below = y - shoulders;
	context.drawImage(
		picture,
		0,
		cut,
		picture.width,
		picture.height - cut,
		left,
		shoulders,
		width,
		below,
	);
	let [wide, tall] = [snap(width * GIANT_HEAD), snap(neck * size * GIANT_HEAD)];
	let top = shoulders - tall;
	context.drawImage(picture, 0, 0, picture.width, cut, x - snap(wide / 2), top, wide, tall);
}
