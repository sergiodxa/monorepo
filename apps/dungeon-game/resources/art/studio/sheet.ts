/**
 * Puts every frame of a creature, or of an effect, in one sheet of numbers, which any thread can paint.
 * The game then draws each frame as a piece of the sheet, so a new pose costs nothing while it plays.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

import type { Condition, CreatureDrawing, CreaturePose } from "../creatures/creature";
import type { CREATURES } from "../creatures/index";
import type { FoeCoat } from "../foe";
import type { View } from "../hero";
import type { Animation } from "../spells/effect";
import type { Palette, Pixels } from "../sprite";

import {
	drawBitmap,
	momentOf,
	paletteOf,
	poseFor,
	POSES,
	posesOf,
	VIEWS,
} from "../creatures/creature";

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

/** Puts bitmaps of one size, with one anchor, in a sheet as close to a square as they allow. */
export function paintFrames(bitmaps: ReadonlyArray<Bitmap>): PaintedSheet {
	let { anchor, height, width } = bitmaps[0]!;
	let columns = Math.ceil(Math.sqrt((bitmaps.length * height) / width));
	let size = { width: columns * width, height: Math.ceil(bitmaps.length / columns) * height };
	let pieces = bitmaps.map((bitmap, index) => ({
		bitmap,
		x: (index % columns) * width + anchor.x,
		y: Math.floor(index / columns) * height + anchor.y,
	}));
	return { pixels: Bitmap.compose(size, pieces), frame: { width, height }, columns };
}

/** Every frame of a creature by its pose, its side and its turn, in all of its coats. A coat changes no pixel. */
export function spriteOf(
	creature: CreatureDrawing,
	{ condition, isGiant }: Omit<CreatureLook, "id" | "coat">,
): Sprite {
	let coat = (name: FoeCoat): Palette => ({ ...paletteOf(creature, condition, name) });
	let [strong, rare, rareStrong] = [coat("strong"), coat("rare"), coat("rare-strong")];
	let every = { ...rareStrong, ...rare, ...strong, ...coat("common") };
	let palettes = { default: every, strong, rare, "rare-strong": rareStrong };
	let frames = posesOf(creature).flatMap((pose) =>
		VIEWS.flatMap((view) =>
			Array.from({ length: POSES[pose].frames }, (_, frame) => {
				let moment = momentOf(pose, frame, view, condition);
				return [`${pose}/${view}/${frame}`, drawBitmap(creature, moment, palettes, isGiant)];
			}),
		),
	);
	return new Sprite({ frames: Object.fromEntries(frames) as Record<string, Bitmap> });
}

/** Paints every frame of a sprite in a coat, in the order {@link placeOf} finds them in. */
export function paintSprite(sprite: Sprite, coat: FoeCoat): PaintedSheet {
	let dressed = sprite.recolor(coat === "common" ? "default" : coat);
	return paintFrames([...dressed].map(([, frame]) => frame));
}

/** Every frame of an effect, by its number. */
export function effectSprite({ draw, frames }: Animation): Sprite {
	let drawn = Array.from({ length: frames }, (_, frame) => [frame, draw(frame)] as const);
	return new Sprite({ frames: Object.fromEntries(drawn) as Record<string, Bitmap> });
}

/** Paints every frame of an effect, in the order it plays them. */
export function paintAnimation(animation: Animation): PaintedSheet {
	return paintFrames([...effectSprite(animation)].map(([, frame]) => frame));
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
