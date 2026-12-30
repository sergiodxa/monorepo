/**
 * The scene of a new level: the statue of the god in the dark, the light that wakes up behind it and
 * gathers in the character, larger than the night around them, and the frame of the god that it draws.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { iife } from "@sdxc/iife";
import { isFailure, success } from "@sdxc/result";

import type { GodId } from "~/app/services/game/types";

import type { Grid, Picture } from "./sprite";

import { FRAME_TILE, GOD_FRAMES } from "./god-frames";
import { drawGrid, flip } from "./sprite";

/** The room the statue and the character take, in pixels of the drawing. */
export const ALTAR = { width: 120, height: 116 } as const;

/** Where each stands in that room, by the middle of their feet. */
const SPOTS = { statue: { x: 60, y: 74 }, hero: { x: 60, y: 112 } } as const;

/** When each part of the scene begins, in seconds: the light, and the moment the level is given. */
const CUES = { light: 0.5, given: 1.7 } as const;

/** When the scene has told everything and the words can come. */
export const REVEALED = 2.1;

/** A time by which nothing moves in a way that matters, for a player who asks for stillness. */
export const STILL = 6;

/** The light of each god, from its heart to its edge. */
export const LIGHTS: Readonly<Record<GodId, readonly [string, string, string]>> = {
	tyr: ["#fff8dc", "#ffd86a", "#a86c28"],
	neith: ["#f0f8ff", "#88c4ff", "#3c58b8"],
	kagutsuchi: ["#fff0b8", "#ff9a48", "#a83830"],
	athena: ["#f8ffe8", "#a8dc88", "#3f7f6a"],
	thor: ["#f4f4ff", "#a8a4ff", "#4c3c9c"],
	hermes: ["#f0fffa", "#6ae0cc", "#247c88"],
	pollux: ["#fff0e8", "#ff9c88", "#a03c50"],
	skadi: ["#ffffff", "#b4ecff", "#5c88b4"],
	illapa: ["#ffffe0", "#ffee58", "#8c5cb8"],
	hecate: ["#fff0ff", "#d88cf0", "#5c2c88"],
	shu: ["#ffffff", "#c8ecf4", "#5c8ca8"],
	pachamama: ["#fff4d0", "#d8a05c", "#7c4c2c"],
	amaterasu: ["#fffff0", "#ffe07c", "#e07c30"],
	morrigan: ["#f4e0ff", "#a070c8", "#3c2454"],
	hades: ["#e0fff4", "#6cc8a8", "#24483c"],
	ogun: ["#f0fff0", "#7cd87c", "#2c6c48"],
	cernunnos: ["#f8ffd8", "#b8d050", "#5c5a24"],
	odin: ["#f0fcff", "#58a8e8", "#283c78"],
	loki: ["#fcfff0", "#58d078", "#6c2c78"],
	hephaestus: ["#fff4d8", "#f88838", "#8c3420"],
	poseidon: ["#f0ffff", "#48c0d0", "#1c5078"],
};

/** The light of a character without a god. */
export const PLAIN_LIGHT = ["#ffffff", "#cdb8ff", "#44387c"] as const;

/** The night the scene comes out of. */
const NIGHT = "#0b0a26";

/** How many rays the light has, and how many sparks gather in the character. */
const COUNTS = { rays: 14, sparks: 36 } as const;

/** The dark around the shapes of a frame. */
const FRAME_DARK = "#0a0818";

/** A part of the canvas. */
interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** The frame of a god ready to draw: its seal, and its border as it goes along each side. */
export interface FramePictures {
	seal: Picture;
	top: Picture;
	right: Picture;
	bottom: Picture;
	left: Picture;
}

/** Everything a moment of the scene is drawn from. */
export interface Ascension {
	god: GodId;
	statue: Picture;
	hero: Picture;
	/** The size of the canvas, and the upper left corner of the {@link ALTAR} in it. */
	size: { width: number; height: number };
	corner: { x: number; y: number };
	/** The frame of the god, and the part of the canvas it goes around, clear of a notch. */
	frame: FramePictures | null;
	frameBox: Box;
	/** Seconds since it began. */
	time: number;
}

/** How far something that begins at a cue and lasts some seconds has gone, from 0 to 1. */
function progressOf(time: number, from: number, lasts: number): number {
	return Math.min(1, Math.max(0, (time - from) / lasts));
}

/** A disc of whole pixels. */
function disc(context: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
	for (let row = -Math.floor(radius); row <= radius; row++) {
		let half = Math.round(Math.sqrt(radius * radius - row * row));
		context.fillRect(Math.round(x) - half, Math.round(y) + row, half * 2, 1);
	}
}

/** The rays that turn slowly behind the statue, longer than the screen, in bands of one color. */
function drawRays(
	context: CanvasRenderingContext2D,
	{ color, size, time }: { color: string; size: Ascension["size"]; time: number },
	heart: { x: number; y: number },
): void {
	let strength = progressOf(time, CUES.light, 1.2);
	let reach = Math.hypot(size.width, size.height) * strength;
	context.fillStyle = color;
	context.globalAlpha = 0.34 * strength;
	for (let ray = 0; ray < COUNTS.rays; ray++) {
		let middle = (ray / COUNTS.rays) * Math.PI * 2 + time * 0.06;
		let half = (ray % 2 === 0 ? 0.1 : 0.05) * strength;
		context.beginPath();
		context.moveTo(heart.x, heart.y);
		for (let angle of [middle - half, middle + half]) {
			context.lineTo(heart.x + Math.cos(angle) * reach, heart.y + Math.sin(angle) * reach);
		}
		context.fill();
	}
	context.globalAlpha = 1;
}

/** The sparks: they come to the character until the level is given, and rise from them after it. */
function drawSparks(
	context: CanvasRenderingContext2D,
	{ god, time }: Ascension,
	feet: { x: number; y: number },
): void {
	let isGiven = time >= CUES.given;
	for (let spark = 0; spark < COUNTS.sparks; spark++) {
		let luck = (spark * 0.618) % 1;
		let turn = spark * 2.4;
		let life = (time * (0.5 + luck * 0.4) + luck) % 1;
		context.fillStyle = LIGHTS[god][spark % 3 === 0 ? 0 : 1];
		context.globalAlpha = Math.sin(life * Math.PI) * progressOf(time, CUES.light, 0.6);
		let far = isGiven ? 8 + luck * 34 : (1 - life) * (50 + luck * 60);
		let rise = isGiven ? life * 90 : 22 + Math.sin(turn) * far;
		let x = Math.round(feet.x + Math.cos(turn) * far);
		let side = spark % 4 === 0 ? 2 : 1;
		context.fillRect(x, Math.round(feet.y - rise), side, side);
	}
	context.globalAlpha = 1;
}

/** Turns a border from along the top to along the left, with its first row still at the edge. */
function onLeft(border: Grid): string[] {
	return Array.from(border[0]!, (_, column) => border.map((row) => row[column]).join(""));
}

/** Draws the parts of the frame of a god in the colors of their light. */
export async function pictureFrame(god: GodId): Promise<Result<FramePictures, Error>> {
	let { border, seal } = GOD_FRAMES[god];
	let [b, m, d] = LIGHTS[god];
	let palette = { b, m, d, k: FRAME_DARK };
	let left = onLeft(border);
	let grids = [seal, border, flip(left), [...border].reverse(), left];
	let pictures: Picture[] = [];
	for (let picture of await Promise.all(grids.map((grid) => drawGrid(grid, palette)))) {
		if (isFailure(picture)) return picture;
		pictures.push(picture.data);
	}
	let [corner, top, right, bottom, start] = pictures;
	return success({ seal: corner!, top: top!, right: right!, bottom: bottom!, left: start! });
}

/**
 * The frame, whose seals light up first and whose borders run from them until they meet in the middle of
 * each side. A border is centered on its side, so both of its ends are alike.
 */
function drawFrame(
	context: CanvasRenderingContext2D,
	{ bottom, left, right, seal, top }: FramePictures,
	box: Box,
	lit: number,
): void {
	if (lit === 0) return;
	let far = { x: box.x + box.width, y: box.y + box.height };
	let side = { x: box.width - FRAME_TILE * 2, y: box.height - FRAME_TILE * 2 };
	let count = { x: Math.ceil(side.x / FRAME_TILE), y: Math.ceil(side.y / FRAME_TILE) };
	let from = {
		x: box.x + Math.round((box.width - count.x * FRAME_TILE) / 2),
		y: box.y + Math.round((box.height - count.y * FRAME_TILE) / 2),
	};
	let reach = { x: Math.ceil((side.x / 2) * lit), y: Math.ceil((side.y / 2) * lit) };
	let start = { x: box.x + FRAME_TILE, y: box.y + FRAME_TILE };
	let end = { x: far.x - FRAME_TILE, y: far.y - FRAME_TILE };
	context.save();
	context.beginPath();
	for (let x of [start.x, end.x - reach.x]) {
		context.rect(x, box.y, reach.x, FRAME_TILE);
		context.rect(x, end.y, reach.x, FRAME_TILE);
	}
	for (let y of [start.y, end.y - reach.y]) {
		context.rect(box.x, y, FRAME_TILE, reach.y);
		context.rect(end.x, y, FRAME_TILE, reach.y);
	}
	context.clip();
	for (let index = 0; index < count.x; index++) {
		context.drawImage(top, from.x + index * FRAME_TILE, box.y);
		context.drawImage(bottom, from.x + index * FRAME_TILE, far.y - bottom.height);
	}
	for (let index = 0; index < count.y; index++) {
		context.drawImage(left, box.x, from.y + index * FRAME_TILE);
		context.drawImage(right, far.x - right.width, from.y + index * FRAME_TILE);
	}
	context.restore();
	context.globalAlpha = Math.min(1, lit * 3);
	for (let x of [box.x, end.x]) {
		for (let y of [box.y, end.y]) context.drawImage(seal, x, y);
	}
	context.globalAlpha = 1;
}

/** The column of light the level comes down in, which narrows until it only wraps the character. */
function drawColumn(
	context: CanvasRenderingContext2D,
	{ god, time }: Ascension,
	feet: { x: number; y: number },
): void {
	let falls = progressOf(time, CUES.given - 0.25, 0.25);
	if (falls === 0) return;
	let settles = progressOf(time, CUES.given, 1.1);
	for (let [index, color] of [...LIGHTS[god]].reverse().entries()) {
		let half = Math.round((30 - index * 9) * (1 - settles * 0.35));
		context.fillStyle = color;
		context.globalAlpha = (0.5 - settles * 0.34) * (0.5 + index * 0.25);
		context.fillRect(Math.round(feet.x) - half, 0, half * 2, Math.round(feet.y * falls));
	}
	context.globalAlpha = 1;
}

/**
 * Draws a moment of the scene over the whole canvas. The statue is only an outline at first; the light
 * reaches it, comes down on the character, and stays with them.
 */
export function drawAscension(context: CanvasRenderingContext2D, scene: Ascension): void {
	let { corner, frame, frameBox, god, hero, size, statue, time } = scene;
	let [bright, middle, deep] = LIGHTS[god];
	let base = { x: corner.x + SPOTS.statue.x, y: corner.y + SPOTS.statue.y };
	let feet = { x: corner.x + SPOTS.hero.x, y: corner.y + SPOTS.hero.y };
	let heart = { x: base.x, y: base.y - statue.height * 0.6 };
	let lit = progressOf(time, CUES.light, 1);
	context.imageSmoothingEnabled = false;
	context.fillStyle = NIGHT;
	context.fillRect(0, 0, size.width, size.height);
	drawRays(context, { color: deep, size, time }, heart);
	for (let [index, color] of [deep, middle].entries()) {
		context.fillStyle = color;
		context.globalAlpha = lit * (0.22 + index * 0.1);
		disc(context, heart.x, heart.y, (50 - index * 14) * lit + Math.sin(time * 2) * 1.5);
	}
	context.globalAlpha = 0.25 + lit * 0.75;
	context.drawImage(statue, Math.round(base.x - statue.width / 2), base.y - statue.height);
	drawColumn(context, scene, feet);
	let isGiven = time >= CUES.given;
	context.fillStyle = isGiven ? middle : "#1c1c44";
	context.globalAlpha = isGiven ? 0.55 : 1;
	for (let row = -4; row <= 4; row++) {
		let half = Math.round(22 * Math.sqrt(1 - (row / 5) ** 2));
		context.fillRect(Math.round(feet.x) - half, feet.y - 1 + row, half * 2, 1);
	}
	context.globalAlpha = 1;
	let place = [Math.round(feet.x - hero.width / 2), feet.y - hero.height] as const;
	context.globalAlpha = 0.35 + lit * 0.65;
	context.drawImage(hero, ...place);
	context.globalAlpha = 1;
	drawSparks(context, scene, feet);
	if (frame !== null) drawFrame(context, frame, frameBox, lit);
	let flash = isGiven ? 1 - progressOf(time, CUES.given, 0.45) : 0;
	if (flash === 0) return;
	context.fillStyle = bright;
	context.globalAlpha = flash * 0.85;
	context.fillRect(0, 0, size.width, size.height);
	context.globalAlpha = 1;
}

/** How a statue stands behind the cards of the new skills. */
export interface Backdrop {
	/** The god, or null for a character without one, who only gets the light. */
	god: GodId | null;
	statue: Picture | null;
	size: Ascension["size"];
	frame: FramePictures | null;
	frameBox: Box;
	/** How many cards there are, and whether they go one under the other. */
	cards: number;
	isStacked: boolean;
	/** Seconds since it began. */
	time: number;
}

/** The room the backdrop leaves: the title over the statue, the frame under it, and the sides. */
const MARGINS = { title: 48, low: 38, foot: 14, side: 18 } as const;

/** How far down a statue behind three cards is still seen, in rows of its drawing. */
const HEAD_ROWS = 54;

/** How much of the width a whole statue takes at most, so the cards stay clear of it. */
const WHOLE_SHARE = 0.42;

/**
 * Where a statue goes and how many times larger it is drawn: whole when the cards leave it room, beside
 * the only one or between two, and otherwise as large as the screen, for its head to show over three.
 */
export function placeStatue(
	statue: { width: number; height: number },
	{ cards, frameBox: box, isStacked }: Pick<Backdrop, "cards" | "frameBox" | "isStacked">,
): { x: number; y: number; scale: number } {
	let isWhole = cards < 3;
	let most = iife(() => {
		if (isStacked) {
			let share = isWhole ? 0.62 : 0.55;
			let across = (box.width - MARGINS.side * 2) / statue.width;
			return Math.min(across, (box.height * share) / statue.height);
		}
		if (!isWhole) return (box.height - MARGINS.title + MARGINS.foot) / HEAD_ROWS;
		let up = Math.round((box.height - MARGINS.title - MARGINS.foot) / statue.height);
		return Math.min(up, (box.width * WHOLE_SHARE) / statue.width);
	});
	let scale = Math.max(1, Math.floor(most));
	let center = box.width * (cards === 1 && !isStacked ? 0.31 : 0.5);
	let top = iife(() => {
		if (isStacked) return MARGINS.low;
		if (!isWhole) return MARGINS.title;
		return Math.max(MARGINS.low, box.height - MARGINS.foot - statue.height * scale);
	});
	return { x: Math.round(box.x + center - (statue.width * scale) / 2), y: box.y + top, scale };
}

/** Draws the statue in its light behind the cards, dimmer where they go over it, and the frame around. */
export function drawBackdrop(context: CanvasRenderingContext2D, scene: Backdrop): void {
	let { cards, frame, frameBox, god, isStacked, size, statue, time } = scene;
	let [, middle, deep] = god === null ? PLAIN_LIGHT : LIGHTS[god];
	let heart = { x: size.width / 2, y: size.height * 0.4 };
	let place = statue === null ? null : placeStatue(statue, scene);
	if (statue !== null && place !== null) {
		heart.x = place.x + (statue.width * place.scale) / 2;
		heart.y = place.y + statue.height * place.scale * 0.35;
	}
	context.imageSmoothingEnabled = false;
	context.globalAlpha = 1;
	context.fillStyle = NIGHT;
	context.fillRect(0, 0, size.width, size.height);
	drawRays(context, { color: deep, size, time: time + STILL }, heart);
	for (let [index, color] of [deep, middle].entries()) {
		context.fillStyle = color;
		context.globalAlpha = 0.3 - index * 0.08;
		disc(context, heart.x, heart.y, (isStacked ? 100 : 130) - index * 30);
	}
	if (statue !== null && place !== null) {
		context.globalAlpha = cards < 3 ? 0.95 : 0.68;
		let [width, height] = [statue.width * place.scale, statue.height * place.scale];
		context.drawImage(statue, place.x, place.y, width, height);
	}
	context.globalAlpha = 1;
	if (frame !== null) drawFrame(context, frame, frameBox, 1);
}
