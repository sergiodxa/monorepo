/**
 * Short texts written on the canvas with the game's own letters, for the few words that belong to the
 * picture instead of the page, such as the name over a door or over the life of a boss.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Picture } from "~/resources/art/sprite";

import { LETTERS } from "~/resources/art/pixel-font";
import { showPixels } from "~/resources/art/sprite";

import type { Vector } from "../game/types";

/** How many written texts are kept: many times what a screen shows, so none in sight is written twice. */
const MOST = 256;

/** The texts already written by their look, the ones used longest ago first. */
const WRITTEN = new Map<string, Picture>();

/** How wide a text is in the letters of the game, in units. */
export function widthOf(text: string): number {
	return LETTERS.measure(text).width;
}

/** A text as a picture, written once for as long as it goes on being used. */
function written(text: string, paint: string, isEdged: boolean): Picture {
	let name = `${paint} ${isEdged} ${text}`;
	let picture = WRITTEN.get(name);
	if (picture === undefined) {
		let words = LETTERS.write(text).recolor({ ink: paint });
		let drawn = isEdged ? words.pad(1).outline("edge", { corners: true }) : words;
		picture = showPixels(drawn.toImage());
	}
	WRITTEN.delete(name);
	WRITTEN.set(name, picture);
	if (WRITTEN.size > MOST) WRITTEN.delete(WRITTEN.keys().next().value!);
	return picture;
}

/** Writes a line of text from its left end, on a baseline. */
export function write(
	context: CanvasRenderingContext2D,
	text: string,
	{ x, y }: Vector,
	paint: string,
): void {
	context.drawImage(written(text, paint, false), x, y - LETTERS.baseline);
}

/** Writes a line of text from its left end with a dark edge around every letter, to be read over any floor. */
export function writeEdged(
	context: CanvasRenderingContext2D,
	text: string,
	{ x, y }: Vector,
	paint: string,
): void {
	context.drawImage(written(text, paint, true), x - 1, y - LETTERS.baseline - 1);
}
