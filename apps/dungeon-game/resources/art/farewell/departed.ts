/**
 * The character as the last screen of an only life shows them: lying with their eyes shut, and the pale copy of them
 * that the light takes away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Likeness } from "~/app/services/game/look";

import type { Plate } from "../bitmap";
import type { Outfit } from "../hero";
import type { Palette } from "../sprite";

import { heroPoses } from "../hero";
import { mixPaint } from "../strata/kit";

/**
 * Shuts the eyes of a figure seen from the front. The white and the pupil above the color of each eye turn to
 * skin, and the row of the color becomes the line of the lashes.
 */
export function shutEyes(figure: Bitmap): Bitmap {
	let shut = figure.clone();
	for (let y = 1; y < figure.height; y++) {
		for (let x = 0; x < figure.width; x++) {
			if (figure.get(x, y) !== "e") continue;
			shut.set(x, y, "o").set(x, y - 1, "s");
			for (let side of [x - 1, x + 1]) {
				if (figure.get(side, y) !== "w" && shut.get(side, y - 1) !== "w") continue;
				shut.set(side, y, "o").set(side, y - 1, "s");
			}
		}
	}
	return shut;
}

/** The name of the bright line around a spirit. */
const EDGE = "~";

/** How light a color is, from 0 to 1. */
function lightnessOf(paint: string): number {
	let [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => Number.parseInt(paint.slice(at, at + 2), 16));
	return (0.3 * r + 0.55 * g + 0.15 * b) / 255;
}

/** The colors of a spirit: what was dark is pale blue and what was light is nearly white, with a hint of its own. */
export function paleOf(palette: Palette): Palette {
	let pale = Object.entries(palette).map(([key, paint]) => {
		let light = mixPaint("#5470b4", "#f8fcff", lightnessOf(paint) ** 0.6);
		return [key, mixPaint(light, paint, 0.16)];
	});
	return { ...Object.fromEntries(pale), [EDGE]: "#e8f6ff" };
}

/** A figure in pale colors, with a bright line around it. */
function spiritOf(figure: Bitmap): Bitmap {
	let { colors, height, width } = figure;
	let options = { width: width + 2, height: height + 2, palettes: { default: paleOf(colors) } };
	let spirit = new Bitmap(options) as unknown as Bitmap;
	return spirit.stamp(figure, figure.anchor.x + 1, figure.anchor.y + 1).outline(EDGE);
}

/** The character as the last screen shows them. */
export interface Departed {
	/** Lying where they fell, on their back and with the head to the left. */
	body: Plate;
	/** What leaves the body, standing. */
	spirit: Plate;
}

/** Draws the character as they are, with the clothes they wear, at rest. */
export function drawDeparted(look: Likeness, outfit: Outfit): Departed {
	let standing = shutEyes(heroPoses(look, outfit).walk.down[0]!);
	return { body: { bitmap: standing.rotate(270) }, spirit: { bitmap: spiritOf(standing) } };
}
