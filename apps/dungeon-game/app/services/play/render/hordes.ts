/**
 * What shows a horde: the floor that cracks where each of its foes is about to come out, and what keeps the
 * character in sight in the middle of thirty bodies, a light at their feet and an arrow over their head.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Arrival } from "~/app/services/game/hordes/horde";
import type { Foe, Vector } from "~/app/services/game/types";

import { HORDE } from "~/app/services/game/hordes/balance";
import { snap } from "~/resources/art/sprite";

import type { Brush, Scene, Standing } from "./scene";

import { drawRim, FLOOR } from "./marks";

/** The colors of the floor as it opens: the hole, its edge, the light under it, and the stones that jump. */
const CRACK = { hole: "#120c14", edge: "#a08878", light: "#ffb060", stone: "#c8b8a4" } as const;

/** How wide a hole gets, in units, and the stones that jump out of it. */
const HOLE = { radius: 9, stones: 5 } as const;

/** The light around the character's feet and the arrow over them. */
const FOUND = { paint: "#fff6c0", edge: "#1a1624", radius: 11, over: 34 } as const;

/** How solid a body is drawn while it stands before the character, and how near it has to be to cover them. */
const COVERS = { opacity: 0.45, across: 15, down: 26 } as const;

/** Whether the room has a horde that has already begun. */
function isFighting({ game }: Pick<Scene, "game">): boolean {
	return game.place === "floor" && game.room.horde?.hasBegun === true;
}

/** How solid to draw a foe: less when it is of a horde and its body is in front of the character's. */
export function solidityOf({ hero }: { hero: Vector }, { isHorde, x, y }: Foe): number {
	if (isHorde !== true) return 1;
	let down = y - hero.y;
	return down > 0 && down < COVERS.down && Math.abs(x - hero.x) < COVERS.across
		? COVERS.opacity
		: 1;
}

/** Draws the hole one is about to come out of, which grows until it does. */
function drawHole({ context }: Brush, { time, x, y }: Arrival): void {
	let share = Math.min(1, time / HORDE.sign);
	let radius = Math.max(2, Math.round(HOLE.radius * share));
	for (let [paint, wider] of [
		[CRACK.edge, 1],
		[CRACK.hole, 0],
	] as const) {
		context.fillStyle = paint;
		for (let row = -Math.ceil(radius / 2); row <= Math.ceil(radius / 2); row++) {
			let half = Math.round(
				(radius + wider) * Math.sqrt(Math.max(0, 1 - (row / (radius / 2 + 1)) ** 2)),
			);
			context.fillRect(snap(x) - half, snap(y) + row - (wider > 0 ? 1 : 0), half * 2, 1);
		}
	}
}

/** The holes a horde is about to come out of, on the floor under everybody. */
export function holesOf(brush: Brush, scene: Scene): Standing[] {
	let { arrivals = [] } = scene.game.room.horde ?? {};
	return arrivals.map((arrival) => ({ y: FLOOR, draw: () => drawHole(brush, arrival) }));
}

/** Draws over the dark the light of each hole and the stones that jump from it, higher as it opens. */
export function drawHordeSigns({ context }: Brush, scene: Scene): void {
	for (let arrival of scene.game.room.horde?.arrivals ?? []) {
		let share = Math.min(1, arrival.time / HORDE.sign);
		context.save();
		context.fillStyle = CRACK.light;
		context.globalAlpha = 0.35 + share * 0.5;
		drawRim(context, arrival, Math.round(HOLE.radius * (0.6 + share * 0.6)), scene.time * 2);
		context.globalAlpha = 1;
		context.fillStyle = CRACK.stone;
		for (let stone = 0; stone < HOLE.stones; stone++) {
			let beat = (scene.time * 2.4 + stone / HOLE.stones) % 1;
			let across = Math.sin(stone * 2.4 + arrival.x) * HOLE.radius;
			let up = Math.sin(beat * Math.PI) * (4 + share * 10);
			context.fillRect(snap(arrival.x + across), snap(arrival.y - up), 2, 2);
		}
		context.restore();
	}
}

/** The light under the character's feet while a horde surrounds them. */
export function haloOf({ context }: Brush, scene: Scene): Standing[] {
	if (!isFighting(scene)) return [];
	let { hero } = scene.game;
	let draw = () => {
		context.save();
		context.fillStyle = FOUND.paint;
		context.globalAlpha = 0.85;
		drawRim(context, hero, FOUND.radius, scene.time * 1.2);
		context.restore();
	};
	return [{ y: FLOOR + 2, draw }];
}

/** Draws the arrow that says where the character is, over every body of a horde. */
export function drawFinder({ context, isGiant }: Brush, scene: Scene): void {
	if (!isFighting(scene)) return;
	let { hero } = scene.game;
	let top = snap(hero.y) - FOUND.over - (isGiant ? 7 : 0) + Math.round(Math.sin(scene.time * 6));
	for (let row = 0; row < 5; row++) {
		let half = 5 - row;
		context.fillStyle = FOUND.edge;
		context.fillRect(snap(hero.x) - half - 1, top + row, half * 2 + 2, 2);
	}
	context.fillStyle = FOUND.paint;
	for (let row = 0; row < 4; row++)
		context.fillRect(snap(hero.x) - 4 + row, top + row + 1, (4 - row) * 2, 1);
}
