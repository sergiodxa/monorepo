/**
 * How a body is drawn in a pose: from the neck to the boots, once for each side and moment. The hands and the torso
 * take letters of their own here, which gloves and armor then color without another look at the drawing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

import type { Grid } from "../../sprite";
import type { View } from "../part";

import { LETTERS } from "../letters";
import { VIEWS } from "../part";

/** A body from a side at a moment of its pose. */
export type Moment = `${View} ${number}`;

/** The bodies of a pose, whose anchor is the upper left corner of the figure. */
export type Bodies = Sprite<Moment>;

/** The first row of a body, which begins at the collar, and how many of its rows armor covers. */
const COLLAR = 14;
const TORSO = 4;

/** The letter armor uses in place of each tone of the cloth under it. */
const ARMOR: Readonly<Record<string, string>> = { b: "u", a: "v", A: "V" };

/** The letters of the skin of a hand, which a cestus covers. The neck and the face keep their own. */
const HANDS: Readonly<Record<string, string>> = { s: "f", S: "F" };

/** The rows of an arm, with its hand in the letters of one. */
export function handed(rows: Grid): string[] {
	return rows.map((row) => Array.from(row, (key) => HANDS[key] ?? key).join(""));
}

/** Reads a body. The middle of its first row is the neck, whose skin stays as it is. */
function bodyOf(rows: Grid): Bitmap {
	let marked = rows.map((row, y) =>
		Array.from(row, (key, x) => {
			let isNeck = y === 0 && x > 4 && x < 11;
			let own = isNeck ? key : (HANDS[key] ?? key);
			return y < TORSO ? (ARMOR[own] ?? own) : own;
		}).join(""),
	);
	return Bitmap.parse(marked, {
		palettes: LETTERS,
		anchor: { x: 0, y: -COLLAR },
	}) as unknown as Bitmap;
}

/** The bodies of a pose from their moments on each side, as rows or as one another pose already has. */
export function bodiesOf(views: Readonly<Record<View, ReadonlyArray<Grid | Bitmap>>>): Bodies {
	let frames = VIEWS.flatMap((view) =>
		views[view].map((body, index) => {
			let bitmap = body instanceof Bitmap ? body : bodyOf(body);
			return [`${view} ${index}`, bitmap] as const;
		}),
	);
	return new Sprite({ frames: Object.fromEntries(frames) }) as unknown as Bodies;
}
