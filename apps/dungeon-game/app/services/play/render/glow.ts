/**
 * Draws the glow that gathers loot, with the trail it leaves. Beside the character it goes behind and in
 * front of them; away from them it shows over the dark, which stays as dark as it was, and under every
 * warning of an attack.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Glow } from "~/app/services/game/glow";
import type { Vector } from "~/app/services/game/types";

import { GLOW } from "~/app/services/game/balance";
import { GLOW as LIGHT, GLOW_TRAIL } from "~/resources/art/glow";
import { DETAIL, snap } from "~/resources/art/sprite";

import type { Brush, Scene, Standing } from "./scene";

/** The light over something there is no room for. */
const RED = LIGHT.recolor("red");

/** How high it flies over the floor, in units. */
const LIFT = 13;

/** How far from the character, in units, it still counts as beside them. */
const BESIDE = GLOW.orbit.x + 4;

/** How long the trail lasts in seconds, the units between two of its sparks, and the jump that cuts it. */
const TRAIL = { lasts: 0.22, apart: 3, cut: 48 } as const;

/** The blinks in a second over something that does not fit. */
const BLINKS = 6;

/** Where it stays beside the character for somebody who asked for less motion. */
const STILL: Vector = { x: 13, y: -2 };

/** A place it was in, and when. */
interface Past extends Vector {
	time: number;
}

/** Where each glow has just been, from the oldest to the newest. */
const PASTS = new WeakMap<Glow, Past[]>();

/** Whether the glow is beside the character, with nothing to do away from them. */
function isBeside({ hero }: Scene["game"], { errand, x, y }: Glow): boolean {
	return errand === null && Math.hypot(x - hero.x, y - hero.y) <= BESIDE;
}

/** Remembers where the glow is in this frame, and answers where it has been since the trail began. */
function pastOf(glow: Glow, { x, y }: Vector, time: number): Past[] {
	let past = (PASTS.get(glow) ?? []).filter((one) => time - one.time < TRAIL.lasts);
	let last = past.at(-1);
	if (last !== undefined && Math.hypot(last.x - x, last.y - y) > TRAIL.cut) past = [];
	past.push({ x, y, time });
	PASTS.set(glow, past);
	return past;
}

/** Draws the sparks between the places it has just been in, smaller and fainter the older they are. */
function drawTrail(context: CanvasRenderingContext2D, past: ReadonlyArray<Past>, now: number) {
	for (let [index, to] of past.entries()) {
		let from = past[index - 1];
		if (from === undefined) continue;
		let left = 1 - (now - to.time) / TRAIL.lasts;
		let count = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / TRAIL.apart);
		let size = left > 0.5 ? 2 : 1;
		context.globalAlpha = 0.75 * left;
		context.fillStyle = GLOW_TRAIL[Math.min(2, Math.floor((1 - left) * 3))]!;
		for (let spark = 0; spark < count; spark++) {
			let x = from.x + ((to.x - from.x) * spark) / count;
			let y = from.y + ((to.y - from.y) * spark) / count - LIFT;
			context.fillRect(snap(x - size / 2), snap(y - size / 2), size, size);
		}
	}
	context.globalAlpha = 1;
}

/** Draws the light itself, straight on the canvas since its few pixels let through what is behind. */
function shine(context: CanvasRenderingContext2D, light: typeof LIGHT, x: number, y: number): void {
	for (let line = 0; line < light.height; line++) {
		for (let column = 0; column < light.width; column++) {
			let color = light.get(column, line);
			if (color === null) continue;
			context.fillStyle = light.colors[color];
			context.fillRect(x + column / DETAIL, y + line / DETAIL, 1 / DETAIL, 1 / DETAIL);
		}
	}
}

/** Draws the glow where it is now. */
function draw({ context }: Brush, { effects, game, time }: Scene, glow: Glow): void {
	let isStill = effects.calm && isBeside(game, glow);
	let at = isStill ? { x: game.hero.x + STILL.x, y: game.hero.y + STILL.y } : glow;
	context.save();
	let past = pastOf(glow, at, time);
	if (!effects.calm) drawTrail(context, past, time);
	let isRed =
		glow.refusing > 0 && (effects.calm || Math.floor(glow.refusing * BLINKS * 2) % 2 === 0);
	let half = LIGHT.height / DETAIL / 2;
	shine(context, isRed ? RED : LIGHT, snap(at.x - half), snap(at.y - LIFT - half));
	context.restore();
}

/**
 * The glow beside the character, which goes behind them and in front as it circles them. While their weapon
 * flashes for a link it stays behind, so the flash is always whole.
 */
export function glowOf(brush: Brush, scene: Scene): Standing[] {
	let { glow, hero } = scene.game;
	if (glow === null || !isBeside(scene.game, glow)) return [];
	let y = hero.link ? Math.min(glow.y, hero.y - 1) : glow.y;
	return [{ y, draw: () => draw(brush, scene, glow) }];
}

/** Draws the glow over the dark while it is away from the character. */
export function drawGlow(brush: Brush, scene: Scene): void {
	let { glow } = scene.game;
	if (glow !== null && !isBeside(scene.game, glow)) draw(brush, scene, glow);
}
