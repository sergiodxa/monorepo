/**
 * Puts every frame of a creature, or of an effect, in one sheet of numbers, which any thread can paint.
 * The game then draws each frame as a piece of the sheet, so a new pose costs nothing while it plays.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Condition, CreatureDrawing, CreaturePose } from "../creatures/creature";
import type { CREATURES } from "../creatures/index";
import type { FoeCoat } from "../foe";
import type { View } from "../hero";
import type { Drawing } from "../item";
import type { Animation } from "../spells/effect";
import type { Palette, Pixels } from "../sprite";

import {
	drawMoment,
	momentOf,
	paletteOf,
	poseFor,
	POSES,
	posesOf,
	VIEWS,
} from "../creatures/creature";
import { clearPixels, imprint } from "../imprint";

/** The name of a creature that has its drawings here. */
export type CreatureId = keyof typeof CREATURES;

/** A creature as it looks for a whole fight. */
export interface CreatureLook {
	id: CreatureId;
	coat: FoeCoat;
	condition: Condition;
	/** Whether its head is giant, which makes every frame larger. */
	isGiant?: boolean;
}

/** Where a piece is in its sheet, and where its corner goes from the place it is drawn at, in pixels. */
export interface PieceBox {
	x: number;
	y: number;
	width: number;
	height: number;
	left: number;
	top: number;
}

/** Frames of one size side by side, in rows. */
export interface PaintedSheet {
	pixels: Pixels;
	/** The size of each frame, in pixels of the sheet. */
	frame: { width: number; height: number };
	columns: number;
	/** Where each piece is, by its name, in a sheet whose drawings are of many sizes. */
	pieces?: Readonly<Record<string, PieceBox>>;
}

/** Puts drawings of one size in a sheet as close to a square as they allow. */
export function paintSheet(drawings: ReadonlyArray<Drawing>): PaintedSheet {
	let { grid } = drawings[0]!;
	let frame = { width: grid[0]!.length, height: grid.length };
	let columns = Math.ceil(Math.sqrt((drawings.length * frame.height) / frame.width));
	let width = columns * frame.width;
	let height = Math.ceil(drawings.length / columns) * frame.height;
	let pixels = clearPixels(width, height);
	let pieces = drawings.map(({ grid, palette }, index) => ({
		grid,
		palette,
		x: (index % columns) * frame.width,
		y: Math.floor(index / columns) * frame.height,
	}));
	imprint(pixels, pieces);
	return { pixels, frame, columns };
}

/** Paints every frame of a creature, in the order {@link placeOf} finds them in. */
export function paintCreature(
	creature: CreatureDrawing,
	{ coat, condition, isGiant }: Omit<CreatureLook, "id">,
): PaintedSheet {
	let palette: Palette = paletteOf(creature, condition, coat);
	let drawings = posesOf(creature).flatMap((pose) =>
		VIEWS.flatMap((view) =>
			Array.from({ length: POSES[pose].frames }, (_, frame) => ({
				grid: drawMoment(creature, momentOf(pose, frame, view, condition), isGiant),
				palette,
			})),
		),
	);
	return paintSheet(drawings);
}

/** Paints every frame of an effect. */
export function paintAnimation({ draw, frames }: Animation): PaintedSheet {
	return paintSheet(Array.from({ length: frames }, (_, frame) => draw(frame)));
}

/** Where a frame of a creature is in its sheet; one asked for a pose it lacks does the nearest. */
export function placeOf(
	creature: Pick<CreatureDrawing, "extras">,
	asked: CreaturePose,
	view: View,
	frame: number,
): number {
	let pose = poseFor(creature, asked);
	let before = 0;
	for (let other of posesOf(creature)) {
		if (other === pose) break;
		before += POSES[other].frames * VIEWS.length;
	}
	let { frames } = POSES[pose];
	return before + VIEWS.indexOf(view) * frames + (frame % frames);
}
