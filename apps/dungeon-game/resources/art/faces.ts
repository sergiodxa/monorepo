/**
 * The face of whoever speaks, cut from the drawing they already have in the game: their head and the collar under
 * it, pixel for pixel. A new look or a new hat shows in the windows by itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Look } from "~/app/services/game/look";

import type { Plate } from "./bitmap";
import type { Outfit } from "./hero";
import type { PersonId } from "./people";

import { flatOf } from "./bitmap";
import { drawCreature, momentOf } from "./creatures/creature";
import { CREATURES } from "./creatures/index";
import { heroPoses } from "./hero";
import { stillOf } from "./lost";
import { personFrames } from "./people";

/** The side of a face, in pixels of its drawing. */
export const FACE_SIZE = 18;

/** The columns looked at for where the head begins, which leave out what is carried beside it. */
const HEAD_WIDTH = 8;

/** Where the head of the one who went before is in their drawing, whose raised sword is taller than them. */
const FORERUNNER = { left: 23, top: 19 } as const;

/** The faces already cut, since a window asks for the same one at every step of what it says. */
const CUT = new Map<PersonId, Plate>();

/** Cuts the square of a face. Whatever is outside the drawing stays clear. */
function cut(drawing: Bitmap, left: number, top: number): Bitmap {
	return drawing.crop({ x: left, y: top, width: FACE_SIZE, height: FACE_SIZE });
}

/** The first row of a drawing with something in the columns where a head begins, or -1 when they are clear. */
function crownOf(drawing: Bitmap): number {
	let from = (drawing.width - HEAD_WIDTH) / 2;
	for (let y = 0; y < drawing.height; y++) {
		for (let x = from; x < from + HEAD_WIDTH; x++) if (drawing.get(x, y) !== null) return y;
	}
	return -1;
}

/** The head of a figure that stands in the middle of its drawing, with a clear row over the hair. */
export function headOf(drawing: Bitmap): Bitmap {
	return cut(drawing, (drawing.width - FACE_SIZE) / 2, Math.max(0, crownOf(drawing) - 1));
}

/**
 * Draws the face of somebody as they stand in the town or in a room. The game draws the one who went before as a
 * creature, here with their shield down, which would cover their mouth.
 */
function draw(who: PersonId): Plate {
	if (who === "noa") {
		let moment = momentOf("idle", 0, "down", { isBare: true });
		let standing = flatOf(drawCreature(CREATURES.forerunner, moment, "common"));
		return { bitmap: cut(standing, FORERUNNER.left, FORERUNNER.top) };
	}
	return { bitmap: headOf(personFrames(who).down[0]!) };
}

/** The face of somebody. */
export function faceOf(who: PersonId): Plate {
	let known = CUT.get(who);
	if (known !== undefined) return known;
	let face = draw(who);
	CUT.set(who, face);
	return face;
}

/** The face of an adventurer who did not come back: gray, with the eyes shut. */
export function stillFaceOf(who: Exclude<PersonId, "noa">): Plate {
	return { bitmap: stillOf(faceOf(who).bitmap) };
}

/** The face of the character, with what they wear on their head now. */
export function ownFace(look: Look, outfit: Outfit): Plate {
	return { bitmap: headOf(heroPoses(look, outfit).walk.down[0]!) };
}
