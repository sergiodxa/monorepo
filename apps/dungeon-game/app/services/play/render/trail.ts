/**
 * Draws the prints of the prey a god sends the character after: on the floor, and again over the dark
 * as a glint that runs the way it went, so the trail can be read from anywhere in the room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Track } from "~/app/services/game/growth/missions";

import { snap } from "~/resources/art/sprite";

import type { Print } from "../trail";

import { trailIn } from "../trail";

import type { Brush, Scene } from "./scene";

/** The parts of a paw: how far ahead and to the side each is, and its size, in units. */
const PAW = [
	{ ahead: -1, side: 0, size: 3 },
	{ ahead: 1.5, side: -2, size: 1.5 },
	{ ahead: 2.5, side: 0, size: 1.5 },
	{ ahead: 1.5, side: 2, size: 1.5 },
] as const;

/** The colors of a print, and of the edge that sets it apart from a floor as pale as itself. */
const PAINT = { print: "#d8f4ff", edge: "#20304c" } as const;

/** How bright the glint is, how fast it runs and how long it is, in prints. */
const GLINT = { least: 0.3, most: 0.9, speed: 9, length: 11 } as const;

/** The trail of each room, by the tracks it is read from. */
const TRAILS = new WeakMap<ReadonlyArray<Track>, Map<number, Print[]>>();

/** The prints of the room the character is in, worked out once for each hiding place. */
function printsOf({ game }: Scene): Print[] {
	let { current, rooms, tracks } = game;
	if (tracks.length === 0) return [];
	let known = TRAILS.get(tracks) ?? new Map<number, Print[]>();
	TRAILS.set(tracks, known);
	let prints = known.get(current) ?? trailIn(rooms, tracks, current);
	known.set(current, prints);
	return prints;
}

/** Draws one print, larger by its edge. */
function drawPrint(context: CanvasRenderingContext2D, { toward, x, y }: Print, edge: number): void {
	for (let { ahead, side, size } of PAW) {
		let left = snap(x + toward.x * ahead - toward.y * side - size / 2) - edge;
		let top = snap(y + toward.y * ahead + toward.x * side - size / 2) - edge;
		context.fillRect(left, top, size + edge * 2, size + edge * 2);
	}
}

/** Draws the prints on the floor, under everything that stands. */
export function drawTrail({ context }: Brush, scene: Scene): void {
	let prints = printsOf(scene);
	context.fillStyle = PAINT.edge;
	for (let print of prints) drawPrint(context, print, 0.5);
	context.fillStyle = PAINT.print;
	for (let print of prints) drawPrint(context, print, 0);
}

/** Draws the glint of the prints over the dark; it stays even for who asks for less motion. */
export function drawTrailGlint({ context }: Brush, scene: Scene): void {
	let { effects, game, time } = scene;
	if (game.travel !== null) return;
	context.save();
	context.fillStyle = PAINT.print;
	for (let [index, print] of printsOf(scene).entries()) {
		let behind = (((time * GLINT.speed - index) % GLINT.length) + GLINT.length) % GLINT.length;
		let share = effects.calm ? 0.5 : Math.max(0, 1 - behind / 5);
		context.globalAlpha = GLINT.least + (GLINT.most - GLINT.least) * share;
		drawPrint(context, print, 0);
	}
	context.restore();
}
