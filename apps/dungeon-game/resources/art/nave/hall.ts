/**
 * The dark hall behind a great statue while its style is on the page: a round glow of the color of the god's
 * magic, dithered so it stays made of pixels, over a wall of stone and a floor that takes the light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { grain } from "../sketch";

/** The size of the hall and where its light is, in pixels. */
export interface Hall {
	width: number;
	height: number;
	/** The middle of the light. */
	x: number;
	y: number;
	/** The row where the wall meets the floor. */
	floor: number;
	/** The color of the light, as `#rrggbb`. */
	light: string;
}

/** A color by its parts, from 0 to 255. */
type Rgb = readonly [red: number, green: number, blue: number];

/** The hall with no light. */
const DARK: Rgb = [11, 10, 38];

/** The order the pixels of each four by four light up in. */
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** How many steps the light fades in, and how much of its color the brightest one has. */
const FADE = { steps: 9, most: 0.62 } as const;

/** How far the light and the ring around the statue reach, in pixels. */
const REACH = { light: 190, ring: 104 } as const;

/** The size of the stones of the wall, in pixels. */
const STONE = { width: 34, height: 18 } as const;

/** Reads a color. */
function parse(color: string): Rgb {
	let parts = [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16));
	return [parts[0]!, parts[1]!, parts[2]!];
}

/** How much a pixel of the wall adds to its light: less at the joints, and more on some stones. */
function wallAt(x: number, y: number): number {
	let row = Math.floor(y / STONE.height);
	let along = x + (row % 2 === 0 ? 0 : STONE.width / 2);
	let isJoint = y % STONE.height === 0 || along % STONE.width === 0;
	if (isJoint) return -0.09;
	return (grain(Math.floor(along / STONE.width), row, 41) - 0.5) * 0.06;
}

/** How much light a pixel of the hall has, from 0 to 1. */
function lightAt(hall: Hall, x: number, y: number): number {
	let [across, down] = [x - hall.x, y - hall.y];
	if (y >= hall.floor) {
		let deep = y - hall.floor;
		let pool = 1 - Math.hypot(across / 150, (deep - 16) / 46);
		let isJoint = deep === 0 || (deep === 14 && x % 2 === 0);
		return Math.max(0, pool) * 0.8 - (isJoint ? 0.2 : 0);
	}
	let far = Math.hypot(across, down);
	let light = Math.max(0, 1 - far / REACH.light) ** 1.3;
	let ring = Math.abs(far - REACH.ring);
	if (ring < 1.6) light += 0.24;
	else if (Math.abs(ring - 7) < 0.7) light += 0.12;
	return light === 0 ? 0 : light + wallAt(x, y);
}

/** Paints the hall from the upper left corner of a canvas. */
export function paintHall(context: CanvasRenderingContext2D, hall: Hall): void {
	let { height, light, width } = hall;
	let image = context.createImageData(width, height);
	let lit = parse(light);
	let pixels = new DataView(image.data.buffer);
	let colors = Array.from({ length: FADE.steps + 1 }, (_, step) => {
		let share = (step / FADE.steps) * FADE.most;
		let [red, green, blue] = DARK.map((part, at) => Math.round(part + (lit[at]! - part) * share));
		return ((red! << 24) | (green! << 16) | (blue! << 8) | 255) >>> 0;
	});
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let order = (DITHER[(y % 4) * 4 + (x % 4)]! + 0.5) / 16;
			let step = Math.floor(lightAt(hall, x, y) * FADE.steps + order);
			let color = colors[Math.min(FADE.steps, Math.max(0, step))]!;
			pixels.setUint32((y * width + x) * 4, color);
		}
	}
	context.putImageData(image, 0, 0);
}
