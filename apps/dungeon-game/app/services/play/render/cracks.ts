/**
 * The cracks that open on whoever is made of stone, metal or crystal as their life goes down, laid over the
 * frame of the body that shows now and nowhere else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, FoeSpecies, Vector } from "~/app/services/game/types";
import type { CreatureDrawing } from "~/resources/art/creatures/creature";
import type { Picture } from "~/resources/art/sprite";
import type { Sheet } from "~/resources/art/studio/studio";

import { fullLifeOf } from "~/app/services/game/foes/state";
import { CRACK_STEPS, CRACKED, drawCracks } from "~/resources/art/creatures/cracks";
import { feetOf, momentOf, POSES, posesOf, VIEWS } from "~/resources/art/creatures/creature";
import { paintGrid } from "~/resources/art/imprint";
import { KEEPER } from "~/resources/art/keeper";
import { showPixels } from "~/resources/art/sprite";
import { placeOf } from "~/resources/art/studio/sheet";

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

/** The ways a body is moved to leave out its edge, so the outline stays whole under the cracks. */
const INSIDE = [
	[1, 0],
	[-1, 0],
	[0, 1],
	[0, -1],
] as const;

/** The cracks over every frame of a sheet, without their light and the light by itself. */
export interface CrackedSheet {
	body: Picture;
	light: Picture | null;
}

/** The cracks of each sheet at each step, made the first time it opens. */
const SHEETS = new WeakMap<Picture, Map<string, CrackedSheet | null>>();

/** Lays a drawing of the cracks on every frame of a sheet, and leaves only what falls on the body. */
function layOver(sheet: Sheet, cracks: Picture, feet: Vector, creature: CreatureDrawing): Picture {
	let { columns, frame, picture } = sheet;
	let { width } = picture;
	return KEEPER.picture(width, picture.height, (context) => {
		for (let pose of posesOf(creature)) {
			for (let view of VIEWS) {
				for (let at = 0; at < POSES[pose].frames; at++) {
					let index = placeOf(creature, pose, view, at);
					let [x, y] = [
						(index % columns) * frame.width,
						Math.floor(index / columns) * frame.height,
					];
					let top = feet.y + momentOf(pose, at, view).sink;
					context.save();
					context.beginPath();
					context.rect(x, y, frame.width, frame.height);
					context.clip();
					context.drawImage(cracks, x + feet.x, y + top);
					context.restore();
				}
			}
		}
		context.globalCompositeOperation = "destination-in";
		for (let [across, down] of INSIDE) context.drawImage(picture, across, down);
		context.globalCompositeOperation = "source-over";
	});
}

/** The cracks of a foe over the sheet it is drawn from, so they follow every pose it has. */
export function crackedSheet(
	cracks: Cracks,
	sheet: Sheet,
	creature: CreatureDrawing,
	isGiant: boolean,
): CrackedSheet | null {
	let known = SHEETS.get(sheet.picture) ?? new Map<string, CrackedSheet | null>();
	SHEETS.set(sheet.picture, known);
	let key = `${cracks.species} ${cracks.step}`;
	let made = known.get(key);
	if (made !== undefined) return made;
	let pictures = picturesOf(cracks);
	made = null;
	if (pictures !== null) {
		let [x, y] = feetOf(creature, isGiant);
		let { body, feet, light } = pictures;
		let corner = { x: Math.round(x - feet.x), y: Math.round(y - feet.y) };
		made = {
			body: layOver(sheet, body, corner, creature),
			light: light === null ? null : layOver(sheet, light, corner, creature),
		};
	}
	known.set(key, made);
	return made;
}

/** How strong the light inside is at a moment, as a share. */
export function glowAt(time: number): number {
	let { least, most, rate } = BREATHES;
	return least + (most - least) * ((Math.sin(time * rate) + 1) / 2);
}
