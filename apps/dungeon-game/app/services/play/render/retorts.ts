/**
 * Draws what the shields that strike back do: the ring of fire, the stars of the force kept, the shield that goes
 * from foe to foe, the feathers, the scream and the blow with the shield.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Flown } from "~/app/services/game/named/retorts";
import type { Working } from "~/app/services/game/named/workings";
import type { Vector } from "~/app/services/game/types";

import { FACINGS } from "~/app/services/game/combat";
import { featsOf } from "~/app/services/game/named/feats";
import { powerWith } from "~/app/services/game/named/using";
import { HIPPOLYTA_SHIELD } from "~/resources/art/gear/shields/named/hippolyta";
import { snap } from "~/resources/art/sprite";

import { fillBitmap } from "../fill-bitmap";

import type { Brush, Scene } from "./scene";

import { drawRim } from "./marks";

/** The outline of what has to be told from any floor. */
const EDGE = "#1d1626";

/** The fire of the ring, from its feet to its tips. */
const FIRE = ["#ffe870", "#ff9030", "#e04828"] as const;

/** The flames around the ring, and the seconds it takes to open. */
const RING = { flames: 22, opens: 0.15 } as const;

/** The stars of the force kept: each one, and when there is no room for more. */
const STARS = { kept: "#fff0a0", full: "#ffffff", glow: "#4078d8" } as const;

/** The bronze of a feather, from its tip to its end. */
const BRONZE = ["#ffe08c", "#f0b070", "#c07038", "#74381c"] as const;

/** The rings of the scream, from the first one. */
const VOICE = ["#ffffff", "#ffdc50", "#c98a44"] as const;

/** The arc of the blow with the shield, from its edge. */
const BLOW = ["#ffffff", "#f4cf8c", "#d83840"] as const;

/** The pelta in its four turns. */
const TURNS = [
	HIPPOLYTA_SHIELD,
	HIPPOLYTA_SHIELD.rotate(90),
	HIPPOLYTA_SHIELD.rotate(180),
	HIPPOLYTA_SHIELD.rotate(270),
] as const;

/** Draws the ring of fire at the distance it burns from. */
function drawFire({ context }: Brush, { effects, time }: Scene, at: Vector, far: number): void {
	for (let flame = 0; flame < RING.flames; flame++) {
		let turn = (flame / RING.flames) * Math.PI * 2;
		let left = snap(at.x + Math.cos(turn) * far);
		let foot = snap(at.y + Math.sin(turn) * far * 0.85);
		let wave = effects.calm ? 0 : Math.sin(time * 9 + flame * 2.3);
		let tall = Math.round(5 + wave * 2);
		for (let up = 0; up < tall; up++) {
			let share = up / tall;
			context.fillStyle = FIRE[Math.min(2, Math.floor(share * 3))]!;
			let wide = 3 - Math.floor(share * 2.9);
			context.fillRect(left - 1, foot - up, wide, 1);
		}
	}
}

/** Draws a star over the character for each blow kept. */
function drawStars({ context }: Brush, at: Vector, kept: number, isFull: boolean): void {
	for (let star = 0; star < kept; star++) {
		let left = snap(at.x + (star - (kept - 1) / 2) * 6);
		let top = snap(at.y - 31 - (star % 2));
		context.fillStyle = EDGE;
		context.fillRect(left - 2, top - 1, 5, 3);
		context.fillRect(left - 1, top - 2, 3, 5);
		context.fillStyle = STARS.glow;
		context.fillRect(left - 1, top, 3, 1);
		context.fillRect(left, top - 1, 1, 3);
		context.fillStyle = isFull ? STARS.full : STARS.kept;
		context.fillRect(left, top, 1, 1);
	}
}

/** Draws the shield that is out, turning as it goes. */
function drawFlown({ context }: Brush, { time, x, y }: Flown): void {
	let picture = TURNS[Math.floor(time * 20) % TURNS.length]!;
	fillBitmap(context, picture, { x: snap(x) - 5, y: snap(y) - 13 });
}

/** Draws the light that keeps the guard up in front of the character while the shield is away. */
function drawLight({ context }: Brush, { facing, x, y }: Scene["game"]["hero"]): void {
	let front = FACINGS[facing];
	context.fillStyle = "#d8b0ff";
	for (let across = -7; across <= 7; across++) {
		let out = 12 - (across * across) / 12;
		let left = x + front.x * out - front.y * across;
		let top = y - 8 + front.y * out + front.x * across;
		context.fillRect(snap(left), snap(top), 1, 1);
	}
}

/** Draws what the shield of the character has under way. */
export function drawRetorts(brush: Brush, scene: Scene): void {
	let { hero, progress } = scene.game;
	let { flown, ringed, stored } = featsOf(hero);
	let ring = powerWith(progress.gear, "ring");
	let hoard = powerWith(progress.gear, "hoards");
	if (ring !== null && ringed > 0) {
		drawFire(brush, scene, hero, ring.radius * Math.min(1, ringed / RING.opens));
	}
	if (hoard !== null && stored > 0) drawStars(brush, hero, stored, stored >= hoard.most);
	if (flown === null) return;
	if (hero.guard !== null) drawLight(brush, hero);
	drawFlown(brush, flown);
}

/** Draws feathers that fly side by side, the middle one ahead. */
export function drawFeathers({ context }: Brush, { leaves, way, x, y }: Working): void {
	for (let feather = -2; feather <= 2; feather++) {
		let aside = (feather / 2) * (leaves.radius - 2);
		let behind = Math.abs(feather) * 4;
		for (let along = 0; along < 9; along++) {
			let back = behind + along;
			let left = snap(x - way.x * back - way.y * aside);
			let top = snap(y - 8 - way.y * back + way.x * aside);
			let wide = along > 1 && along < 7 ? 3 : 1;
			context.fillStyle = BRONZE[Math.min(3, Math.floor(along / 2.3))]!;
			context.fillRect(left - (wide >> 1), top - (wide >> 1), wide, wide);
		}
	}
}

/** Draws the scream as waves that open toward the foe it is for. */
export function drawScream({ context }: Brush, { leaves, time, way, x, y }: Working): void {
	let share = Math.min(1, time / leaves.lasts);
	let middle = Math.atan2(way.y, way.x);
	context.save();
	context.globalAlpha = 1 - share * 0.6;
	for (let [wave, color] of VOICE.entries()) {
		let out = leaves.radius * share - wave * 9;
		if (out < 6) continue;
		context.fillStyle = color;
		for (let dot = -14; dot <= 14; dot++) {
			let turn = middle + dot * 0.05;
			let jag = dot % 2 === 0 ? 2 : 0;
			let left = x + Math.cos(turn) * (out + jag);
			context.fillRect(snap(left) - 1, snap(y - 8 + Math.sin(turn) * (out + jag)) - 1, 2, 2);
		}
	}
	context.fillStyle = VOICE[1];
	drawRim(context, { x, y: y - 8 }, 10 + share * 6, share);
	context.restore();
}

/** Draws the arc of a blow with the shield, which opens in front of the character. */
export function drawBash({ context }: Brush, { leaves, time, way, x, y }: Working): void {
	let share = Math.min(1, time / leaves.lasts);
	let middle = Math.atan2(way.y, way.x);
	context.save();
	context.globalAlpha = 1 - share * 0.7;
	for (let [line, color] of BLOW.entries()) {
		let out = 10 + (leaves.radius - 10) * share - line * 3;
		context.fillStyle = color;
		for (let dot = -12; dot <= 12; dot++) {
			let turn = middle + dot * 0.08;
			context.fillRect(
				snap(x + Math.cos(turn) * out) - 1,
				snap(y - 8 + Math.sin(turn) * out) - 1,
				3,
				3,
			);
		}
	}
	context.restore();
}
