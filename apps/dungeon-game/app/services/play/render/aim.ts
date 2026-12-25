/**
 * Where a spell or an arrow will go while the player aims it: a short dotted line, corners around the foe
 * it is for, and the edge of what it covers. Light over near black, so it reads in the dark, over a pale
 * floor and with few colors.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AimedSpell } from "~/app/services/game/magic/magic";
import type { SpellElement } from "~/app/services/game/magic/spells";
import type { Foe, Vector } from "~/app/services/game/types";

import { SPELLBOOK } from "~/app/services/game/magic/spells";
import { aimedShot } from "~/app/services/game/weapons/bow";
import { sizeOf, snap } from "~/resources/art/sprite";

import { grownBy } from "../foe-size";

import type { Brush, Scene } from "./scene";

/** What is behind every light dot. */
const SHADE = "#0a0818";

/** The light of each element, all of them pale so they tell from the floor by brightness. */
const LIGHTS: Readonly<Record<SpellElement | "arrow", string>> = {
	fire: "#ffd0a0",
	ice: "#d0f4ff",
	lightning: "#fff8b0",
	wind: "#d4ffe4",
	earth: "#f0d8a8",
	light: "#ffffe8",
	darkness: "#f0b8ff",
	necromancy: "#c0ffe8",
	arrow: "#ffffff",
};

/** The line, in units: where it starts, the longest it gets, and the space between dots. */
const LINE = { from: 15, longest: 66, step: 7, high: 7 } as const;

/** The space between the dots of an edge, in units. */
const EDGE_STEP = 6;

/** Half the width and the height of the corners around a common foe, and how long each arm is. */
const CORNERS = { half: 10, height: 22, arm: 4 } as const;

/** Draws some dots, first what is behind all of them, so close ones never cover each other. */
function drawDots({ context }: Brush, dots: ReadonlyArray<Vector>, light: string): void {
	for (let [paint, grow] of [
		[SHADE, 1],
		[light, 0],
	] as const) {
		context.fillStyle = paint;
		for (let { x, y } of dots) {
			context.fillRect(snap(x) - 1 - grow, snap(y) - 1 - grow, 2 + grow * 2, 2 + grow * 2);
		}
	}
}

/** The dots of the line, which move toward where it goes and end in the point of an arrow. */
function lineOf(from: Vector, way: Vector, foe: Foe | undefined, time: number): Vector[] {
	let distance = foe === undefined ? Infinity : Math.hypot(foe.x - from.x, foe.y - from.y);
	let end = Math.min(LINE.longest, distance - CORNERS.height);
	let at = (along: number, aside = 0): Vector => ({
		x: from.x + way.x * along - way.y * aside,
		y: from.y - LINE.high + way.y * along + way.x * aside,
	});
	if (end < LINE.from + LINE.step) return [];
	let dots: Vector[] = [];
	let moved = (time * 14) % LINE.step;
	for (let along = LINE.from + moved; along < end - 3; along += LINE.step) dots.push(at(along));
	return [
		...dots,
		at(end),
		at(end - 2.5, 2.5),
		at(end - 2.5, -2.5),
		at(end - 5, 5),
		at(end - 5, -5),
	];
}

/** The dots of the edge of a circle, which turn slowly. */
function rimOf({ radius, x, y }: Vector & { radius: number }, time: number): Vector[] {
	let count = Math.max(8, Math.round((radius * Math.PI * 2) / EDGE_STEP));
	return Array.from({ length: count }, (_, dot) => {
		let angle = (dot / count) * Math.PI * 2 + time * 0.4;
		return { x: x + Math.cos(angle) * radius, y: y + Math.sin(angle) * radius };
	});
}

/** The dots of the edge of a wall: its two sides, and its ends. */
function wallEdge({ half, radius, x, y }: NonNullable<AimedSpell["wall"]>): Vector[] {
	let length = Math.hypot(half.x, half.y);
	let along = { x: half.x / length, y: half.y / length };
	let at = (far: number, aside: number): Vector => ({
		x: x + along.x * far - along.y * aside,
		y: y + along.y * far + along.x * aside,
	});
	let count = Math.round((length * 2) / EDGE_STEP);
	let sides = Array.from({ length: count + 1 }, (_, dot) => (dot / count) * length * 2 - length);
	return [
		...sides.flatMap((far) => [at(far, radius), at(far, -radius)]),
		at(length + 3, 0),
		at(-length - 3, 0),
	];
}

/** Draws the corners around a foe, which close on it and open again. */
function markFoe({ context }: Brush, foe: Foe, light: string, time: number): void {
	let size = grownBy(foe);
	let breath = Math.floor(time * 4) % 2;
	let [half, height] = [CORNERS.half * size + breath, CORNERS.height * size + breath];
	let { arm } = CORNERS;
	let [left, right] = [snap(foe.x - half), snap(foe.x + half)];
	let [top, bottom] = [snap(foe.y - height), snap(foe.y + 3 + breath)];
	for (let [paint, grow] of [
		[SHADE, 1],
		[light, 0],
	] as const) {
		context.fillStyle = paint;
		for (let [x, across] of [
			[left, 0],
			[right, 1],
		] as const) {
			for (let [y, down] of [
				[top, 0],
				[bottom, 1],
			] as const) {
				let [column, row] = [x - across * arm - grow, y - down * arm - grow];
				let long = arm + 1 + grow * 2;
				let thin = 1 + grow * 2;
				context.fillRect(column, y - grow, long, thin);
				context.fillRect(x - grow, row, thin, long);
			}
		}
	}
}

/** Whether a foe stands in the character's own light, so a mark on it gives nothing away. */
function isInLight({ artwork, game }: Scene, { x, y }: Foe): boolean {
	let reach = (sizeOf(artwork.lights.hero).width / 2) * game.conditions.sight;
	return Math.hypot(x - game.hero.x, y - game.hero.y) <= reach;
}

/** Draws where the spell in hand or the arrow on the string would go, over the dark. */
export function drawAimed(brush: Brush, scene: Scene): void {
	let { game, time } = scene;
	let { hero, magic } = game;
	let { aimed } = magic;
	if (aimed !== null) {
		let { circles, direction, distance, spell, wall } = aimed;
		let foes = aimed.foes.filter((foe) => isInLight(scene, foe));
		let light = LIGHTS[SPELLBOOK[spell].element];
		for (let circle of circles) drawDots(brush, rimOf(circle, time), light);
		if (wall !== null) drawDots(brush, wallEdge(wall), light);
		if (distance > 0) drawDots(brush, lineOf(hero, direction, foes[0], time), light);
		for (let foe of foes) markFoe(brush, foe, light, time);
		return;
	}
	let shot = aimedShot(game);
	if (shot === null) return;
	let foe = shot.foe !== null && isInLight(scene, shot.foe) ? shot.foe : undefined;
	drawDots(brush, lineOf(hero, shot.direction, foe, time), LIGHTS.arrow);
	if (foe !== undefined) markFoe(brush, foe, LIGHTS.arrow, time);
}
