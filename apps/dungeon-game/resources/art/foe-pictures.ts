/**
 * The foes as pictures of the menus, each painted once, the first time something shows it. A page of many is
 * painted a few at a time, so opening it never holds a frame.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art";

import type { FoeSpecies } from "~/app/services/game/types";

import type { Picture } from "./sprite";

import { flatOf } from "./bitmap";
import { likenessOf, WAITING } from "./creatures/likeness";
import { imprint } from "./imprint";
import { KEEPER } from "./keeper";

/** A foe as it waits, cut to what is drawn. */
export interface FoePicture {
	width: number;
	height: number;
	/** The frames of its waiting, all of the same size. */
	frames: ReadonlyArray<Picture>;
}

/** Milliseconds of a frame that go to painting the ones that wait. */
const BUDGET = 6;

/** The pictures already painted. */
const PAINTED = new Map<FoeSpecies, FoePicture>();

/** Who waits for a picture, in the order they asked. */
const WAITERS: { species: FoeSpecies; tell: (picture: FoePicture) => void }[] = [];

/** A piece of a foe as a bitmap, by its upper left corner. */
interface Placed {
	bitmap: Bitmap<any, any>;
	x: number;
	y: number;
}

/** The sides of what some pieces cover. */
function boundsOf(pieces: ReadonlyArray<Placed>) {
	let [left, top, right, bottom] = [Infinity, Infinity, 0, 0];
	for (let { bitmap, x, y } of pieces) {
		let drawn = bitmap.trim();
		let from = x + bitmap.anchor.x - drawn.anchor.x;
		let above = y + bitmap.anchor.y - drawn.anchor.y;
		left = Math.min(left, from);
		right = Math.max(right, from + drawn.width);
		top = Math.min(top, above);
		bottom = Math.max(bottom, above + drawn.height);
	}
	return { left, top, width: right - left, height: bottom - top };
}

/** The picture of a foe, painted now when nobody asked for it before. */
export function foePicture(species: FoeSpecies): FoePicture {
	let known = PAINTED.get(species);
	if (known !== undefined) return known;
	let poses = Array.from({ length: WAITING.frames }, (_, frame) =>
		likenessOf(species, frame).map(({ x, y, ...art }): Placed => ({ bitmap: flatOf(art), x, y })),
	);
	let { height, left, top, width } = boundsOf(poses.flat());
	let frames = poses.map((pieces) => {
		let right = Math.max(...pieces.map(({ bitmap, x }) => x + bitmap.width));
		let bottom = Math.max(...pieces.map(({ bitmap, y }) => y + bitmap.height));
		let pixels = imprint({ width: right, height: bottom }, pieces);
		let data = new ImageData(new Uint8ClampedArray(pixels.data), right, bottom);
		return KEEPER.picture(width, height, (context) => context.putImageData(data, -left, -top));
	});
	let picture = { width, height, frames };
	PAINTED.set(species, picture);
	return picture;
}

/** Paints the ones that wait until the time of this frame is over, and goes on in the next one. */
function paintSome(): void {
	let start = performance.now();
	while (WAITERS.length > 0 && performance.now() - start < BUDGET) {
		let { species, tell } = WAITERS.shift()!;
		tell(foePicture(species));
	}
	if (WAITERS.length > 0) requestAnimationFrame(paintSome);
}

/** Answers with the picture of a foe: at once when it is painted, or in its turn. */
export function whenPainted(species: FoeSpecies, tell: (picture: FoePicture) => void): void {
	let known = PAINTED.get(species);
	if (known !== undefined) {
		tell(known);
		return;
	}
	WAITERS.push({ species, tell });
	if (WAITERS.length === 1) requestAnimationFrame(paintSome);
}
