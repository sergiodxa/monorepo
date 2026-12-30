/**
 * The last moment of an only life, on the floor where it ended: the character lies beside a gravestone, a
 * light comes down from above, and what they were rises along it and is gone, leaving the candle lit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GodId } from "~/app/services/game/types";

import type { Picture } from "../sprite";

import { LIGHTS } from "../ascension";
import { mixPaint } from "../strata/kit";

/** The room the scene needs, in pixels of its drawings, and the point of it the body lies on. */
export const FRAME = { width: 176, height: 164, x: 88, y: 128 } as const;

/** When each thing begins, and how long it takes, in seconds. */
export const CUES = {
	/** The scene comes out of the dark. */
	opens: { at: 0, lasts: 0.7 },
	/** The light comes down. */
	falls: { at: 1.1, lasts: 0.9 },
	/** The spirit comes off the body, and stands up in the air. */
	leaves: { at: 1.9, lasts: 1 },
	stands: { at: 2.5, lasts: 1.3 },
	/** It goes up with the light, and is lost in it. */
	rises: { at: 3, lasts: 4 },
	fades: { at: 5.6, lasts: 1.4 },
	/** The light grows thin, and stays. */
	calms: { at: 6.6, lasts: 1.8 },
} as const;

/** A time when everything has happened, for a player who asks for stillness. */
export const STILL = 12;

/** What the spirit is doing. */
export interface Spirit {
	/** How much of it shows, from 0 to 1. */
	opacity: number;
	/** How far up from the body it is, from 0 to 1. */
	height: number;
	/** The turn from lying down, in radians; none once it stands. */
	turn: number;
}

/** What a moment of the scene shows, each from 0 to 1. */
export interface Moment {
	open: number;
	/** How far down the light has come, and how thin it is again. */
	beam: number;
	calm: number;
	spirit: Spirit | null;
}

/** How far something with a cue has gone, from 0 to 1. */
function progressOf(time: number, { at, lasts }: { at: number; lasts: number }): number {
	return Math.min(1, Math.max(0, (time - at) / lasts));
}

/** Starts and ends a movement gently. */
function ease(share: number): number {
	return share * share * (3 - 2 * share);
}

/** What happens at a time. */
export function momentAt(time: number): Moment {
	let leaves = progressOf(time, CUES.leaves);
	let fades = progressOf(time, CUES.fades);
	let isThere = leaves > 0 && fades < 1;
	return {
		open: progressOf(time, CUES.opens),
		beam: ease(progressOf(time, CUES.falls)),
		calm: ease(progressOf(time, CUES.calms)),
		spirit: isThere
			? {
					opacity: ease(leaves) * (1 - fades),
					height: ease(leaves) * 0.12 + progressOf(time, CUES.rises) ** 1.6 * 0.88,
					turn: (ease(progressOf(time, CUES.stands)) - 1) * (Math.PI / 2),
				}
			: null,
	};
}

/** Something of the character left on the ground, by its middle, from the body. */
export interface Belonging {
	picture: Picture;
	x: number;
	y: number;
	turn: number;
}

/** The pictures of the scene. */
export interface FarewellPictures {
	/** The floor and the far wall, and the point of it the body lies on. */
	ground: { picture: Picture; x: number; y: number };
	stone: Picture;
	candles: ReadonlyArray<Picture>;
	flowers: Picture;
	body: Picture;
	spirit: Picture;
	belongings: ReadonlyArray<Belonging>;
	/** Where the dark is put together, which light then opens. */
	shade: Picture;
}

/** Everything a moment is drawn from. */
export interface Farewell {
	pictures: FarewellPictures;
	/** The god whose light it is, or null for the plain one. */
	god: GodId | null;
	/** The color of the dark of the floor. */
	night: string;
	/** The size of the canvas, and the upper left corner of the {@link FRAME} in it. */
	size: { width: number; height: number };
	corner: { x: number; y: number };
	/** Seconds since it began. */
	time: number;
}

/** Where each thing stands, by the middle of its foot, from where the body lies. */
const SPOTS = {
	stone: { x: -50, y: -10 },
	candle: { x: -76, y: 0 },
	flowers: { x: -44, y: -3 },
} as const;

/** The light of a character without a god. */
const PLAIN = "#ffe6a8";

/** How dark it is where no light reaches. */
const DARK = 0.93;

/** How wide the light is, at the top and on the floor, and how much of it is left at the end. */
const BEAM = { top: 17, foot: 34, thin: 0.62 } as const;

/** How many motes of dust hang in the light, and how many sparks go up with the spirit. */
const COUNTS = { motes: 22, sparks: 26 } as const;

/** Fills an ellipse of whole pixels. */
function oval(
	context: CanvasRenderingContext2D,
	{ x, y }: { x: number; y: number },
	across: number,
	down: number,
): void {
	for (let row = -Math.floor(down); row <= down; row++) {
		let half = Math.round(across * Math.sqrt(Math.max(0, 1 - (row / down) ** 2)));
		if (half > 0) context.fillRect(Math.round(x) - half, Math.round(y) + row, half * 2, 1);
	}
}

/** Fills the light from the top of the canvas as far down as it has come, wider towards the floor. */
function column(
	context: CanvasRenderingContext2D,
	foot: { x: number; y: number },
	share: number,
	reach: number,
): void {
	let end = Math.round(foot.y * reach);
	let x = Math.round(foot.x);
	let [top, base] = [BEAM.top * share, BEAM.foot * share];
	context.beginPath();
	let step = 6;
	for (let y = 0; y < end; y += step) {
		let half = Math.round(top + (base - top) * (y / foot.y));
		context.rect(x - half, y, half * 2, Math.min(step, end - y));
	}
	context.fill();
}

/** A number from 0 to 1 that wanders slowly, for a flame. */
function flicker(time: number): number {
	return 0.5 + 0.28 * Math.sin(time * 7.3) + 0.22 * Math.sin(time * 11.9 + 1);
}

/** Lays the dark over the scene, open around the candle and wherever the light from above reaches. */
function drawShade(
	context: CanvasRenderingContext2D,
	{ night, pictures: { shade }, size, time }: Farewell,
	{ beam, calm, open }: Moment,
	body: { x: number; y: number },
): void {
	if (shade.width !== size.width || shade.height !== size.height) Object.assign(shade, size);
	let dark = shade.getContext("2d")!;
	dark.globalCompositeOperation = "source-over";
	dark.clearRect(0, 0, size.width, size.height);
	dark.fillStyle = night;
	dark.globalAlpha = DARK;
	dark.fillRect(0, 0, size.width, size.height);
	dark.globalCompositeOperation = "destination-out";
	let flame = { x: body.x + SPOTS.candle.x, y: body.y + SPOTS.candle.y - 14 };
	let warm = Math.round(flicker(time) * 2);
	for (let [across, share] of [
		[74, 0.2],
		[52, 0.26],
		[32, 0.34],
	] as const) {
		dark.globalAlpha = share;
		oval(dark, flame, across + warm, (across + warm) * 0.8);
	}
	for (let [across, share] of [
		[164, 0.04],
		[142, 0.05],
		[120, 0.07],
		[98, 0.1],
		[76, 0.16],
		[56, 0.2],
	] as const) {
		dark.globalAlpha = share;
		oval(dark, { x: body.x, y: body.y - 14 }, across, across * 0.56);
	}
	let lit = beam * (1 - calm * 0.45);
	let floor = { x: body.x, y: body.y - 10 };
	for (let [wide, share] of [
		[1.5, 0.22],
		[1.2, 0.3],
		[1, 0.45],
	] as const) {
		dark.globalAlpha = share * lit;
		column(dark, floor, wide, beam);
		dark.globalAlpha = share * lit * beam;
		oval(dark, floor, BEAM.foot * wide * 1.35, BEAM.foot * wide * 0.62);
	}
	dark.globalAlpha = 1;
	context.drawImage(shade, 0, 0);
	if (open === 1) return;
	context.globalAlpha = 1 - open;
	context.fillStyle = night;
	context.fillRect(0, 0, size.width, size.height);
	context.globalAlpha = 1;
}

/** Draws the light itself, brighter at its heart, with the pool it leaves on the floor. */
function drawBeam(
	context: CanvasRenderingContext2D,
	light: string,
	{ beam, calm }: Moment,
	body: { x: number; y: number },
	time: number,
): void {
	if (beam === 0) return;
	let floor = { x: body.x, y: body.y - 10 };
	let thin = 1 - calm * (1 - BEAM.thin);
	let strength = 1 - calm * 0.55;
	for (let [wide, share, color] of [
		[1, 0.2, light],
		[0.7, 0.2, mixPaint(light, "#ffffff", 0.4)],
		[0.34, 0.24, mixPaint(light, "#ffffff", 0.75)],
	] as const) {
		let breath = 1 + Math.sin(time * 1.3 + wide * 4) * 0.03;
		context.fillStyle = color;
		context.globalAlpha = share * strength;
		column(context, floor, wide * thin * breath, beam);
		context.globalAlpha = share * strength * beam * 0.45;
		oval(context, floor, BEAM.foot * wide * thin * 1.3, BEAM.foot * wide * thin * 0.46);
	}
	context.globalAlpha = 1;
}

/** Draws the dust that hangs in the light, and the sparks that go up with the spirit. */
function drawMotes(
	context: CanvasRenderingContext2D,
	light: string,
	{ beam, calm }: Moment,
	body: { x: number; y: number },
	time: number,
): void {
	let lit = Math.max(0, beam * 2 - 1);
	if (lit === 0) return;
	let reach = body.y;
	for (let mote = 0; mote < COUNTS.motes + COUNTS.sparks; mote++) {
		let isSpark = mote >= COUNTS.motes;
		let luck = (mote * 0.618) % 1;
		let speed = isSpark ? 0.16 + luck * 0.12 : 0.018 + luck * 0.02;
		let life = (time * speed + luck * 7.3) % 1;
		let half = (BEAM.foot + (BEAM.top - BEAM.foot) * life) * (1 - calm * (1 - BEAM.thin)) * 0.9;
		let across = Math.sin(mote * 2.4 + time * (isSpark ? 0.7 : 0.22)) * half;
		context.fillStyle = mote % 3 === 0 ? "#ffffff" : light;
		context.globalAlpha = Math.sin(life * Math.PI) * lit * (isSpark ? 0.8 * (1 - calm) : 0.7);
		let side = mote % 5 === 0 ? 2 : 1;
		context.fillRect(
			Math.round(body.x + across),
			Math.round(body.y - 6 - life * reach),
			side,
			side,
		);
	}
	context.globalAlpha = 1;
}

/** Draws the spirit, with the light it gives around it. */
function drawSpirit(
	context: CanvasRenderingContext2D,
	picture: Picture,
	{ height, opacity, turn }: Spirit,
	body: { x: number; y: number },
	time: number,
): void {
	let x = Math.round(body.x + Math.sin(time * 1.5) * 3 * height);
	let y = Math.round(body.y - 16 - height * (body.y + 4));
	context.fillStyle = "#d8ecff";
	for (let radius of [34, 24]) {
		context.globalAlpha = opacity * 0.08;
		oval(context, { x, y }, radius, radius * 1.1);
	}
	context.save();
	context.globalAlpha = opacity * 0.8;
	context.translate(x, y);
	context.rotate(turn);
	context.drawImage(picture, -Math.round(picture.width / 2), -Math.round(picture.height / 2));
	context.restore();
	context.globalAlpha = 1;
}

/** Draws a picture by the middle of its foot. */
function stand(context: CanvasRenderingContext2D, picture: Picture, x: number, y: number): void {
	context.drawImage(picture, x - Math.round(picture.width / 2), y - picture.height);
}

/** Draws what is on the ground: the grave with what was left by it, the body and its things. */
function drawGround(
	context: CanvasRenderingContext2D,
	{ pictures, time }: Farewell,
	{ x, y }: { x: number; y: number },
): void {
	let { belongings, body, candles, flowers, ground, stone } = pictures;
	context.drawImage(ground.picture, x - ground.x, y - ground.y);
	context.fillStyle = "#12101c88";
	oval(context, { x: x + SPOTS.stone.x + 3, y: y + SPOTS.stone.y - 1 }, 28, 6);
	oval(context, { x, y: y - 6 }, body.width / 2 + 1, 9);
	oval(context, { x: x + SPOTS.candle.x, y: y + SPOTS.candle.y - 1 }, 7, 3);
	stand(context, stone, x + SPOTS.stone.x, y + SPOTS.stone.y);
	stand(context, flowers, x + SPOTS.flowers.x, y + SPOTS.flowers.y);
	context.drawImage(body, x - Math.round(body.width / 2), y - body.height);
	for (let { picture, turn, ...at } of belongings) {
		context.save();
		context.translate(x + at.x, y + at.y);
		context.rotate(turn);
		context.drawImage(picture, -Math.round(picture.width / 2), -Math.round(picture.height / 2));
		context.restore();
	}
	let candle = candles[Math.floor(time * 7) % candles.length]!;
	stand(context, candle, x + SPOTS.candle.x, y + SPOTS.candle.y);
}

/** Draws the warm light around the flame, over the dark. */
function drawGlow(
	context: CanvasRenderingContext2D,
	time: number,
	{ x, y }: { x: number; y: number },
): void {
	context.fillStyle = "#ffb050";
	let flame = { x: x + SPOTS.candle.x, y: y + SPOTS.candle.y - 14 };
	for (let radius of [30, 18, 9]) {
		context.globalAlpha = 0.09;
		oval(context, flame, radius + flicker(time) * 2, radius + flicker(time) * 2);
	}
	context.globalAlpha = 1;
}

/** Draws a moment of the scene over the whole canvas. */
export function drawFarewell(context: CanvasRenderingContext2D, scene: Farewell): void {
	let { corner, god, night, pictures, size, time } = scene;
	let moment = momentAt(time);
	let body = { x: corner.x + FRAME.x, y: corner.y + FRAME.y };
	let light = god === null ? PLAIN : mixPaint(LIGHTS[god][1], "#ffffff", 0.3);
	context.imageSmoothingEnabled = false;
	context.fillStyle = night;
	context.fillRect(0, 0, size.width, size.height);
	drawGround(context, scene, body);
	drawShade(context, scene, moment, body);
	if (moment.open === 1) drawGlow(context, time, body);
	drawBeam(context, light, moment, body, time);
	drawMotes(context, light, moment, body, time);
	if (moment.spirit !== null) drawSpirit(context, pictures.spirit, moment.spirit, body, time);
}
