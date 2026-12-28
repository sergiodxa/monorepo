/**
 * The foes as pictures of the menus, each painted once, the first time something shows it. A page of many is
 * painted a few at a time, so opening it never holds a frame.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FoeSpecies } from "~/app/services/game/types";

import type { Piece } from "./creatures/likeness";
import type { Picture } from "./sprite";

import { likenessOf, WAITING } from "./creatures/likeness";
import { clearPixels, imprint } from "./imprint";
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

/** The sides of what some pieces cover. */
function boundsOf(pieces: ReadonlyArray<Piece>) {
	let [left, top, right, bottom] = [Infinity, Infinity, 0, 0];
	for (let { grid, x, y } of pieces) {
		for (let [line, row] of grid.entries()) {
			let from = row.search(/[^.]/);
			if (from === -1) continue;
			left = Math.min(left, x + from);
			right = Math.max(right, x + row.replace(/\.+$/, "").length);
			top = Math.min(top, y + line);
			bottom = Math.max(bottom, y + line + 1);
		}
	}
	return { left, top, width: right - left, height: bottom - top };
}

/** The picture of a foe, painted now when nobody asked for it before. */
export function foePicture(species: FoeSpecies): FoePicture {
	let known = PAINTED.get(species);
	if (known !== undefined) return known;
	let poses = Array.from({ length: WAITING.frames }, (_, frame) => likenessOf(species, frame));
	let { height, left, top, width } = boundsOf(poses.flat());
	let frames = poses.map((pieces) => {
		let right = Math.max(...pieces.map(({ grid, x }) => x + grid[0]!.length));
		let bottom = Math.max(...pieces.map(({ grid, y }) => y + grid.length));
		let pixels = clearPixels(right, bottom);
		imprint(pixels, pieces);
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
