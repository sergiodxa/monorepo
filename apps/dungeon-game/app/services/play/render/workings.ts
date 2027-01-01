/**
 * Draws what the powers of the pieces with a name leave in a room: the puddle, the crack that opens ahead and
 * the wave that runs, the shield an ally comes with, and what a foe that dances or a blow that waits shows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Working } from "~/app/services/game/named/workings";
import type { Vector } from "~/app/services/game/types";

import { featsOf } from "~/app/services/game/named/feats";
import { NOTE } from "~/resources/art/signs/note";
import { BLOW_RADIUS } from "~/resources/art/spells/blows/blow-radius";
import { snap } from "~/resources/art/sprite";

import { fillBitmap } from "../fill-bitmap";

import type { Brush, Scene, Standing } from "./scene";

import { drawRim, FLOOR } from "./marks";
import { drawBash, drawFeathers, drawScream } from "./retorts";
import { drawEffectAt } from "./studio";

/** The seconds something on the floor takes to fade at its end. */
const FADES = 0.4;

/** The crack: the dark inside it, its broken edge, and what jumps out of it. */
const EARTH = { deep: "#140e14", edge: "#7a5a3c", light: "#c89a60" } as const;

/** The water of a wave, from its foam to its back. */
const WATER = ["#e8fcff", "#58b8f0", "#2468b0"] as const;

/** The gold of a blow that waits, and its light. */
const GOLD = ["#fff6c0", "#ffc648"] as const;

/** The shield around an ally, and its glint. */
const BUBBLE = ["#ffffff", "#9ce0ff"] as const;

/** The notes over a foe that dances. */
const NOTES = ["#ffe070", "#ff9cd0"] as const;

/** How visible something that lasts is: whole until it is about to go. */
function opacityOf({ leaves: { lasts, waits = 0 }, time }: Working): number {
	return Math.max(0, Math.min(1, (waits + lasts - time) / FADES));
}

/** How far a crack leaves its line at one of its steps, always the same for the same place. */
function jagOf({ x, y }: Vector, step: number): number {
	return snap(Math.sin(step * 2.4 + x) * 3 + Math.sin(step * 5.1 + y) * 2);
}

/** Draws a crack that opens from its beginning, wider in the middle, with clods that jump as it does. */
function drawCrack({ context }: Brush, working: Working): void {
	let { leaves, time, way, x, y } = working;
	let { length = 0, waits = 0 } = leaves;
	let opened = length * Math.min(1, time / Math.max(0.01, waits + 0.12));
	context.save();
	context.globalAlpha = opacityOf(working);
	let steps = Math.floor(opened / 3);
	for (let [color, wider] of [
		[EARTH.edge, 1.5],
		[EARTH.deep, 0],
	] as const) {
		context.fillStyle = color;
		for (let step = 0; step <= steps; step++) {
			let along = step * 3;
			let side = jagOf(working, step);
			let wide = 1 + 2.2 * Math.sin((along / length) * Math.PI) + wider;
			let at = { x: x + way.x * along - way.y * side, y: y + way.y * along + way.x * side };
			context.fillRect(snap(at.x - wide), snap(at.y - wide), snap(wide * 2), snap(wide * 2));
		}
	}
	context.fillStyle = EARTH.light;
	for (let clod = 0; clod < 9; clod++) {
		let along = ((clod + 0.5) / 9) * length;
		let since = time - (along / length) * 0.15;
		if (since < 0 || since > 0.45 || along > opened) continue;
		let rise = 60 * since - 133 * since * since;
		let side = (clod % 2 === 0 ? 1 : -1) * (5 + since * 24);
		let at = { x: x + way.x * along - way.y * side, y: y + way.y * along + way.x * side - rise };
		context.fillRect(snap(at.x) - 1, snap(at.y) - 1, 2, 2);
	}
	context.restore();
}

/** The wave of a blow, from its edge to its back. */
const STEEL = ["#ffffff", "#a8f0b0", "#3c9058"] as const;

/** Draws a wave as wide as it reaches, curved toward where it runs, with foam that breaks at its edge. */
function drawWave(
	{ context }: Brush,
	working: Working,
	colors: ReadonlyArray<string> = WATER,
): void {
	let { leaves, time, way, x, y } = working;
	context.save();
	context.globalAlpha = opacityOf(working);
	for (let across = -leaves.radius; across <= leaves.radius; across++) {
		let bend = (across / leaves.radius) ** 2 * leaves.radius * 0.7;
		let foam = Math.sin(across * 0.9 + time * 22);
		for (let [index, color] of [...colors.entries()].reverse()) {
			let back = bend + index * 3 - (index === 0 ? Math.max(0, foam) : 0);
			let at = { x: x - way.x * back - way.y * across, y: y - way.y * back + way.x * across };
			context.fillStyle = color;
			context.fillRect(snap(at.x) - 1, snap(at.y) - 1, index === 0 ? 2 : 3, index === 0 ? 2 : 3);
		}
	}
	context.restore();
}

/** Draws the water that jumps in a ring from where the character lands. */
function drawSplash({ context }: Brush, working: Working): void {
	let { leaves, time, x, y } = working;
	let share = Math.min(1, time / leaves.lasts);
	context.save();
	context.globalAlpha = 1 - share * 0.7;
	for (let drop = 0; drop < 18; drop++) {
		let turn = (drop / 18) * Math.PI * 2;
		let far = leaves.radius * (0.35 + 0.65 * share) - (drop % 3) * 2;
		let rise = Math.sin(share * Math.PI) * (5 + (drop % 3) * 3);
		let at = { x: x + Math.cos(turn) * far, y: y + Math.sin(turn) * far * 0.7 - rise };
		context.fillStyle = WATER[drop % 3]!;
		context.fillRect(snap(at.x) - 1, snap(at.y) - 1, 2, drop % 2 === 0 ? 3 : 2);
	}
	context.restore();
}

/** The green of the sprouts, from their tips to their feet. */
const LEAF = ["#d0f888", "#68c048", "#2c7038"] as const;

/** Draws the sprouts that come up around a place and curl over whoever stands there. */
function drawSprouts({ context }: Brush, working: Working): void {
	let { leaves, time, x, y } = working;
	let grown = Math.min(1, time / 0.18);
	context.save();
	context.globalAlpha = opacityOf(working);
	for (let sprout = 0; sprout < 17; sprout++) {
		let turn = sprout * 2.4;
		let far = leaves.radius * Math.sqrt((sprout + 0.5) / 17) * 0.9;
		let at = { x: x + Math.cos(turn) * far, y: y + Math.sin(turn) * far * 0.7 };
		let tall = Math.round((7 + (sprout % 3) * 2) * grown);
		let leans = sprout % 2 === 0 ? 1 : -1;
		for (let up = 0; up < tall; up++) {
			let share = up / tall;
			context.fillStyle = LEAF[Math.min(2, Math.floor((1 - share) * 3))]!;
			let bend = share * share * 3 * leans;
			context.fillRect(snap(at.x + bend) - 1, snap(at.y) - up, share > 0.8 ? 1 : 2, 1);
		}
		if (grown < 1) continue;
		context.fillStyle = LEAF[1];
		context.fillRect(snap(at.x) - (leans > 0 ? 3 : -1), snap(at.y) - 3, 2, 1);
	}
	context.restore();
}

/** Draws one of the marks of a blow as wide as what a power leaves reaches. */
function drawBlow(brush: Brush, name: string, { leaves, time, x, y }: Working): void {
	drawEffectAt(brush, name, { x, y }, { time, size: leaves.radius / BLOW_RADIUS });
}

/** The bursts of a breath, the seconds between each and the next, and those each one burns. */
const BREATH = { bursts: 6, apart: 0.09, burns: 0.28 } as const;

/** Draws the fire a dragon breathes: bursts that open one after another, each further and larger. */
function drawBreath(brush: Brush, { leaves, time, way, x, y }: Working): void {
	let { length = 0, radius } = leaves;
	for (let burst = BREATH.bursts - 1; burst >= 0; burst--) {
		let since = time - burst * BREATH.apart;
		if (since < 0 || since > BREATH.burns) continue;
		let share = (burst + 1) / BREATH.bursts;
		let at = { x: x + way.x * length * share, y: y - 6 + way.y * length * share };
		let size = ((0.45 + 0.75 * share) * radius) / BLOW_RADIUS;
		drawEffectAt(brush, "blow/fire", at, { time: since, size });
	}
}

/** The light of a bolt that falls, from its heart to its edge. */
const BOLT = [
	["#ffd84c", 3],
	["#fff8c8", 1],
] as const;

/** Draws a bolt that falls from above on a place, broken in another way each instant. */
function drawBolt({ context }: Brush, working: Working): void {
	let { time, x, y } = working;
	let shape = Math.floor(time * 16);
	let bendAt = (joint: number) => (joint === 0 ? 0 : Math.sin(joint * 3.7 + shape * 2.1) * 8);
	context.save();
	context.globalAlpha = Math.min(1, (working.leaves.lasts - time) * 8);
	for (let [color, wide] of BOLT) {
		context.fillStyle = color;
		for (let up = 0; up < 80; up++) {
			let joint = Math.floor(up / 9);
			let share = (up % 9) / 9;
			let across = x + bendAt(joint) * (1 - share) + bendAt(joint + 1) * share;
			context.fillRect(snap(across - wide / 2), snap(y - up), wide, 1);
		}
		drawRim(context, { x, y }, 5 + time * 50 + wide, shape);
	}
	context.restore();
}

/** The light of a flash and the air of a gust, from the inside out. */
const SUN = ["#ffffff", "#ffe48c", "#ffa850"] as const;
const AIR = ["#ffffff", "#c0ecff", "#74b8e8"] as const;

/** Draws rays that leave a place at once and fade as they go. */
function drawFlash({ context }: Brush, { leaves, time, x, y }: Working): void {
	let share = Math.min(1, time / leaves.lasts);
	context.save();
	context.globalAlpha = 1 - share * 0.8;
	for (let ray = 0; ray < 16; ray++) {
		let turn = (ray / 16) * Math.PI * 2;
		let long = leaves.radius * share * (ray % 2 === 0 ? 1 : 0.65);
		for (let along = long * 0.45; along < long; along += 2) {
			context.fillStyle = SUN[Math.min(2, Math.floor((along / leaves.radius) * 3))]!;
			context.fillRect(
				snap(x + Math.cos(turn) * along) - 1,
				snap(y - 8 + Math.sin(turn) * along * 0.8) - 1,
				2,
				2,
			);
		}
	}
	context.restore();
}

/** Draws a gust that opens in rings around a place, each behind the last one. */
function drawGust({ context }: Brush, { leaves, time, x, y }: Working): void {
	let share = Math.min(1, time / leaves.lasts);
	context.save();
	context.globalAlpha = 1 - share * 0.7;
	for (let [behind, color] of AIR.entries()) {
		let far = leaves.radius * (0.25 + 0.75 * share) - behind * 6;
		if (far <= 2) continue;
		context.fillStyle = color;
		drawRim(context, { x, y: y - 4 }, far, share * 2 + behind);
	}
	context.restore();
}

/** The sparks of a forge, from the hottest. */
const SPARKS = ["#fffbd8", "#ffc048", "#f06428"] as const;

/** Draws sparks that jump from a blow and fall. */
function drawSparks({ context }: Brush, { leaves, time, x, y }: Working): void {
	let share = Math.min(1, time / leaves.lasts);
	context.save();
	context.globalAlpha = 1 - share * 0.5;
	for (let spark = 0; spark < 20; spark++) {
		let turn = spark * 2.4;
		let far = leaves.radius * share * (0.55 + (spark % 4) * 0.15);
		let rise = 9 + Math.sin(share * Math.PI) * 7;
		context.fillStyle = SPARKS[spark % 3]!;
		let size = spark % 3 < 2 && share < 0.7 ? 2 : 1;
		context.fillRect(
			snap(x + Math.cos(turn) * far),
			snap(y - rise + Math.sin(turn) * far * 0.8),
			size,
			size,
		);
	}
	context.restore();
}

/** The stone that comes up: its edge, its light side and its shade. */
const STONE = ["#1c1418", "#c09870", "#7c5840"] as const;

/** Draws stones that come up in a ring around a place and sink again. */
function drawStones({ context }: Brush, { leaves, time, x, y }: Working): void {
	let up = Math.sin(Math.min(1, time / leaves.lasts) * Math.PI);
	let stones = Array.from({ length: 11 }, (_, stone) => {
		let turn = (stone / 11) * Math.PI * 2;
		let far = leaves.radius * 0.72;
		let tall = Math.round((8 + (stone % 3) * 3) * Math.min(1, up * 1.6));
		return { x: x + Math.cos(turn) * far, y: y + Math.sin(turn) * far * 0.75, tall };
	}).sort((one, other) => one.y - other.y);
	context.save();
	for (let { tall, x: left, y: foot } of stones) {
		for (let row = 0; row < tall; row++) {
			let half = 1 + Math.min(3, Math.floor(row / 2));
			let top = snap(foot) - tall + row;
			context.fillStyle = STONE[0];
			context.fillRect(snap(left) - half - 1, top, half * 2 + 2, 1);
			if (row === 0) continue;
			context.fillStyle = STONE[1];
			context.fillRect(snap(left) - half, top, half, 1);
			context.fillStyle = STONE[2];
			context.fillRect(snap(left), top, half, 1);
		}
	}
	context.restore();
}

/** What the powers left in the room, each to draw at its turn. */
export function workingsOf(brush: Brush, { game }: Scene): Standing[] {
	return game.workings.map((working): Standing => {
		let { leaves, time, x, y } = working;
		switch (leaves.kind) {
			case "puddle": {
				let play = { time, size: leaves.radius / BLOW_RADIUS, opacity: opacityOf(working) };
				return { y: FLOOR, draw: () => void drawEffectAt(brush, "left/puddle", { x, y }, play) };
			}
			case "crack":
				return { y: FLOOR, draw: () => drawCrack(brush, working) };
			case "wave":
				return { y, draw: () => drawWave(brush, working) };
			case "gale":
				return { y, draw: () => drawWave(brush, working, STEEL) };
			case "feathers":
				return { y, draw: () => drawFeathers(brush, working) };
			case "scream":
				return { y: y + 1, draw: () => drawScream(brush, working) };
			case "bash":
				return { y: y + 1, draw: () => drawBash(brush, working) };
			case "blaze":
				return { y: y + 1, draw: () => drawBlow(brush, "blow/burst", working) };
			case "miasma":
				return { y: y + 1, draw: () => drawBlow(brush, "blow/venom", working) };
			case "bolt":
				return { y: y + 1, draw: () => drawBolt(brush, working) };
			case "flash":
				return { y: y + 1, draw: () => drawFlash(brush, working) };
			case "gust":
				return { y: y + 1, draw: () => drawGust(brush, working) };
			case "sparks":
				return { y: y + 1, draw: () => drawSparks(brush, working) };
			case "stones":
				return { y, draw: () => drawStones(brush, working) };
			case "splash":
				return { y: FLOOR, draw: () => drawSplash(brush, working) };
			case "sprouts":
				return { y, draw: () => drawSprouts(brush, working) };
			case "breath":
				return { y: y + 1, draw: () => drawBreath(brush, working) };
		}
	});
}

/** Draws the shield some allies come with: a ring of light at their feet, with a glint that goes around. */
export function drawWards({ context }: Brush, { effects, game, time }: Scene): void {
	context.save();
	for (let ally of game.allies) {
		if (ally.isShielded !== true) continue;
		let turn = effects.calm ? 0 : time * 2;
		context.globalAlpha = 0.8;
		context.fillStyle = BUBBLE[1];
		drawRim(context, { x: ally.x, y: ally.y - 8 }, 13, turn * 0.3);
		context.globalAlpha = 1;
		context.fillStyle = BUBBLE[0];
		let left = snap(ally.x + Math.cos(turn) * 13);
		let top = snap(ally.y - 8 + Math.sin(turn) * 13);
		context.fillRect(left - 1, top - 1, 3, 3);
	}
	context.restore();
}

/** Draws the notes that climb over each foe that dances. */
export function drawNotes({ context }: Brush, { effects, game, time }: Scene): void {
	context.save();
	for (let foe of game.room.foes) {
		if ((foe.mind?.dancing ?? 0) <= 0) continue;
		for (let [index, paint] of NOTES.entries()) {
			let up = effects.calm ? 0.4 : (time * 1.1 + index * 0.5) % 1;
			let from = {
				x: snap(foe.x + (index === 0 ? -11 : 7) + Math.sin(up * 6) * 2),
				y: snap(foe.y - 24 - up * 12),
			};
			context.globalAlpha = Math.min(1, (1 - up) * 2);
			fillBitmap(context, NOTE, { ...from, color: paint });
		}
	}
	context.restore();
}

/** Draws a glint that circles the character while a blow that is free or stronger waits to be used. */
export function drawReady({ context }: Brush, { effects, game, time }: Scene): void {
	let { bash, countering, eased } = featsOf(game.hero);
	let left = Math.max(eased, bash, countering?.swing === undefined ? (countering?.left ?? 0) : 0);
	if (left <= 0) return;
	context.save();
	context.globalAlpha = Math.min(1, left);
	for (let side of [0, Math.PI]) {
		let turn = (effects.calm ? 0 : -time * 5) + side;
		let across = snap(game.hero.x + Math.cos(turn) * 12);
		let down = snap(game.hero.y - 8 + Math.sin(turn) * 5);
		context.fillStyle = GOLD[1];
		context.fillRect(across - 1, down - 3, 3, 7);
		context.fillStyle = GOLD[0];
		context.fillRect(across, down - 2, 1, 5);
	}
	context.restore();
}
