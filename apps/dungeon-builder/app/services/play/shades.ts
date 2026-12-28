/**
 * The pictures of what stands on the floor, darkened to the light they are in. Each one is made the first
 * time it is asked for, in a few tones that hardly change its colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Picture } from "~/resources/art/types";

import { createCanvas } from "./ground";

/** How much of its brightness a picture keeps in each tone, and the white of a blow. */
const TONES = [0.52, 0.66, 0.8, 0.92, 1] as const;

const FLASH = -1;

/** The tone of a figure in this light; it is always bright enough to be told apart. */
export function toneOf(brightness: number): number {
	let kept = brightness * 0.8 + 0.22;
	let tone = TONES.findIndex((share) => kept <= share + 0.06);
	return tone === -1 ? TONES.length - 1 : tone;
}

/** A picture turned the other way round, on an image of its own. What stood on the edge `x = 0` stands on `y = 0`. */
export function mirror(picture: Picture): Picture {
	let { anchorX, height, image, width, x, y } = picture;
	let { canvas, context } = createCanvas(width, height);
	context.scale(-1, 1);
	context.drawImage(image, x, y, width, height, -width, 0, width, height);
	return { ...picture, image: canvas, x: 0, y: 0, anchorX: width - anchorX };
}

/** Keeps the pictures of every tone. */
export class Shades {
	#made = new Map<CanvasImageSource, Map<string, Picture>>();

	/** The picture in a tone. */
	of(picture: Picture, tone: number): Picture {
		if (tone >= TONES.length - 1) return picture;
		return this.#get(picture, tone);
	}

	/** The picture in white, for the moment of a blow. */
	flash(picture: Picture): Picture {
		return this.#get(picture, FLASH);
	}

	#get(picture: Picture, tone: number): Picture {
		let { height, image, width, x, y } = picture;
		let tones = this.#made.get(image);
		if (tones === undefined) {
			tones = new Map();
			this.#made.set(image, tones);
		}
		let key = `${x},${y},${width},${height},${tone}`;
		let known = tones.get(key);
		if (known !== undefined) return known;
		let { canvas, context } = createCanvas(width, height);
		context.drawImage(image, x, y, width, height, 0, 0, width, height);
		context.globalCompositeOperation = tone === FLASH ? "source-atop" : "multiply";
		let share = TONES[tone] ?? 1;
		context.fillStyle =
			tone === FLASH
				? "rgb(255 246 232 / 0.75)"
				: `rgb(${255 * share} ${255 * share} ${255 * (share + (1 - share) * 0.35)})`;
		context.fillRect(0, 0, width, height);
		context.globalCompositeOperation = "destination-in";
		context.drawImage(image, x, y, width, height, 0, 0, width, height);
		let made = { ...picture, image: canvas, x: 0, y: 0 };
		tones.set(key, made);
		return made;
	}
}
