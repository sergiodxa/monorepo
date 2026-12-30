/**
 * The cracks that open on whoever is made of stone, metal or crystal as their life goes down, laid over the
 * frame of the body that shows now and nowhere else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, FoeSpecies, Vector } from "~/app/services/game/types";
import type { Picture } from "~/resources/art/sprite";

import { fullLifeOf } from "~/app/services/game/foes/state";
import { CRACK_STEPS, CRACKED, drawCracks } from "~/resources/art/creatures/cracks";
import { paintGrid } from "~/resources/art/imprint";
import { KEEPER } from "~/resources/art/keeper";
import { showPixels } from "~/resources/art/sprite";

/** Shares of life under which each step opens. The second one comes with the roar of a boss at half its bar. */
const OPENS = [0.76, 0.51, 0.26] as const satisfies { length: typeof CRACK_STEPS };

/** How the light inside breathes: how often, in radians a second, and between which shares of its strength. */
const BREATHES = { rate: 3.2, least: 0.62, most: 1 } as const;

/** Whose cracks show on a body, and how far they are, from 1 to {@link CRACK_STEPS}. */
export interface Cracks {
	species: FoeSpecies;
	step: number;
	time: number;
}

/** How far the cracks of a foe are, from 0 while there are none. Flesh stays at 0 whatever it has left. */
export function crackStepOf(foe: Foe): number {
	if (CRACKED[foe.species] === undefined) return 0;
	let share = foe.life / fullLifeOf(foe);
	return OPENS.filter((least) => share < least).length;
}

/** The pictures of a step of the cracks of a species. */
interface Pictures {
	body: Picture;
	light: Picture | null;
	feet: Vector;
}

/** The pictures of each step, made the first time it opens. */
const PICTURES = new Map<string, Pictures | null>();

/** The pictures of the cracks of a species at a step. */
function picturesOf({ species, step }: Cracks): Pictures | null {
	let key = `${species} ${step}`;
	let known = PICTURES.get(key);
	if (known !== undefined) return known;
	let drawn = drawCracks(species, step);
	let made: Pictures | null = null;
	if (drawn !== null) {
		let { body, feet, light, palette } = drawn;
		let show = (grid: typeof body) => showPixels(paintGrid({ grid, palette }));
		made = { body: show(body), light: light === null ? null : show(light), feet };
	}
	PICTURES.set(key, made);
	return made;
}

/** The frame of a sheet a body shows, in pixels of the sheet, and where the feet are in it. */
export interface Frame {
	picture: Picture;
	x: number;
	y: number;
	width: number;
	height: number;
	feet: Vector;
}

/** The ways a body is moved to leave out its edge, so the outline stays whole under the cracks. */
const INSIDE = [
	[1, 0],
	[-1, 0],
	[0, 1],
	[0, -1],
] as const;

/** Where the cracks take the shape of the body, the same canvas for everybody. */
let scratch: CanvasRenderingContext2D | null = null;

/**
 * The cracks over one frame of a body, in the corner of a canvas the next one takes, or null for whoever has none.
 * Only what falls on the body stays, so they follow every pose.
 */
export function crackedFrame(cracks: Cracks, frame: Frame): Picture | null {
	let pictures = picturesOf(cracks);
	if (pictures === null) return null;
	if (scratch === null) {
		let made = document.createElement("canvas");
		KEEPER.view(made);
		scratch = made.getContext("2d")!;
	}
	let { canvas } = scratch;
	let { feet, height, picture, width, x, y } = frame;
	if (canvas.width < width || canvas.height < height) {
		canvas.width = Math.max(canvas.width, width);
		canvas.height = Math.max(canvas.height, height);
	}
	scratch.globalCompositeOperation = "copy";
	scratch.globalAlpha = 1;
	scratch.drawImage(picture, x, y, width, height, 0, 0, width, height);
	scratch.globalCompositeOperation = "destination-in";
	for (let [across, down] of INSIDE) {
		scratch.drawImage(picture, x, y, width, height, across, down, width, height);
	}
	scratch.globalCompositeOperation = "source-in";
	let [left, top] = [Math.round(feet.x - pictures.feet.x), Math.round(feet.y - pictures.feet.y)];
	scratch.drawImage(pictures.body, left, top);
	if (pictures.light === null) return canvas;
	let { least, most, rate } = BREATHES;
	let share = (Math.sin(cracks.time * rate) + 1) / 2;
	scratch.globalCompositeOperation = "source-atop";
	scratch.globalAlpha = least + (most - least) * share;
	scratch.drawImage(pictures.light, left, top);
	return canvas;
}
