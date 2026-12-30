/**
 * The face of whoever speaks, cut from the drawing they already have in the game: their head and the collar under
 * it, pixel for pixel. A new look or a new hat shows in the windows by itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Look } from "~/app/services/game/look";

import type { Outfit } from "./hero";
import type { Drawing } from "./item";
import type { PersonId } from "./people";
import type { Grid } from "./sprite";

import { drawCreature, momentOf } from "./creatures/creature";
import { CREATURES } from "./creatures/index";
import { heroFrames, heroPalette } from "./hero";
import { stillOf } from "./lost";
import { personFrames, personPalette } from "./people";

/** The side of a face, in pixels of its drawing. */
export const FACE_SIZE = 18;

/** The columns looked at for where the head begins, which leave out what is carried beside it. */
const HEAD_WIDTH = 8;

/** Where the head of the one who went before is in their drawing, whose raised sword is taller than them. */
const FORERUNNER = { left: 23, top: 19 } as const;

/** The faces already cut, since a window asks for the same one at every step of what it says. */
const CUT = new Map<PersonId, Drawing>();

/** Cuts the square of a face. Whatever is outside the drawing stays clear. */
function cut(grid: Grid, left: number, top: number): string[] {
	return Array.from({ length: FACE_SIZE }, (_, y) => {
		let row = grid[top + y] ?? "";
		return Array.from({ length: FACE_SIZE }, (_, x) => row[left + x] ?? ".").join("");
	});
}

/** The head of a figure that stands in the middle of its drawing, with a clear row over the hair. */
export function headOf(grid: Grid): string[] {
	let width = grid[0]!.length;
	let from = (width - HEAD_WIDTH) / 2;
	let crown = grid.findIndex((row) => /[^.]/.test(row.slice(from, from + HEAD_WIDTH)));
	return cut(grid, (width - FACE_SIZE) / 2, Math.max(0, crown - 1));
}

/**
 * Draws the face of somebody as they stand in the town or in a room. The game draws the one who went before as a
 * creature, here with their shield down, which would cover their mouth.
 */
function draw(who: PersonId): Drawing {
	if (who === "noa") {
		let moment = momentOf("idle", 0, "down", { isBare: true });
		let { grid, palette } = drawCreature(CREATURES.forerunner, moment, "common");
		return { grid: cut(grid, FORERUNNER.left, FORERUNNER.top), palette };
	}
	return { grid: headOf(personFrames(who).down[0]!), palette: personPalette(who) };
}

/** The face of somebody. */
export function faceOf(who: PersonId): Drawing {
	let known = CUT.get(who);
	if (known !== undefined) return known;
	let face = draw(who);
	CUT.set(who, face);
	return face;
}

/** The face of an adventurer who did not come back: gray, with the eyes shut. */
export function stillFaceOf(who: PersonId): Drawing {
	return stillOf(faceOf(who));
}

/** The face of the character, with what they wear on their head now. */
export function ownFace(look: Look, outfit: Outfit): Drawing {
	return {
		grid: headOf(heroFrames(look, outfit).walk.down[0]!),
		palette: heroPalette(look, outfit),
	};
}
