/**
 * Draws what the mythic shields keep beside the character: the copies of the Ancile that turn around them, the spark
 * of the element the World of Achilles holds and the eye of light of the one that sees blows coming.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MagicDamageType } from "~/app/services/game/damage";

import { featsOf } from "~/app/services/game/named/feats";
import { heldElement } from "~/app/services/game/named/mythic-shields";
import { powerWith } from "~/app/services/game/named/using";
import { ANCILE_SHIELD } from "~/resources/art/gear/shields/named/ancile";
import { snap } from "~/resources/art/sprite";

import { fillBitmap } from "../fill-bitmap";

import type { Brush, Scene } from "./scene";

import { drawRim } from "./marks";

/** How the copies turn around the character: how far, how high, and how many turns a second. */
const ORBIT = { across: 19, down: 7, over: 9, turns: 0.5 } as const;

/** Seconds before they vanish during which the copies blink. */
const FADES = 1.5;

/** The light and the edge of the spark of each element. */
const SPARKS: Readonly<Record<MagicDamageType, readonly [light: string, edge: string]>> = {
	fire: ["#ffb040", "#c03818"],
	ice: ["#d8f6ff", "#58a8e0"],
	lightning: ["#fff6a0", "#d0a020"],
	wind: ["#d8f8d8", "#70b898"],
	earth: ["#c8d070", "#786030"],
	light: ["#fffce0", "#e0c060"],
	darkness: ["#b080e0", "#502878"],
	water: ["#80b8ff", "#2858c0"],
	energy: ["#ffb0f0", "#b040a8"],
};

/** Draws each copy left of the shield, blinking once they are about to go. */
function drawCopies({ context }: Brush, { effects, game, time }: Scene): void {
	let { hero } = game;
	let { copies } = featsOf(hero);
	if (copies === null) return;
	let isDim = copies.time < FADES && Math.floor(copies.time * 8) % 2 === 0;
	context.save();
	context.globalAlpha = isDim ? 0.35 : 0.9;
	for (let index = 0; index < copies.left; index++) {
		let turn = (effects.calm ? 0.12 : time * ORBIT.turns) + index / copies.left;
		let angle = turn * Math.PI * 2;
		let { height, width } = ANCILE_SHIELD;
		fillBitmap(context, ANCILE_SHIELD, {
			x: snap(hero.x + Math.cos(angle) * ORBIT.across - width / 2),
			y: snap(hero.y - ORBIT.over + Math.sin(angle) * ORBIT.down - height / 2),
		});
	}
	context.restore();
}

/** Draws the element the shield holds, as a spark over the head. */
function drawHeld({ context }: Brush, { effects, game, time }: Scene): void {
	let element = heldElement(game);
	if (element === null) return;
	let [light, edge] = SPARKS[element];
	let x = snap(game.hero.x);
	let y = snap(game.hero.y - 31 + (effects.calm ? 0 : Math.sin(time * 3) * 1.5));
	context.fillStyle = "#181018";
	context.fillRect(x - 1, y - 3, 3, 7);
	context.fillRect(x - 3, y - 1, 7, 3);
	context.fillStyle = edge;
	context.fillRect(x, y - 2, 1, 5);
	context.fillRect(x - 2, y, 5, 1);
	context.fillRect(x - 1, y - 1, 3, 3);
	context.fillStyle = light;
	context.fillRect(x, y - 1, 1, 3);
	context.fillRect(x - 1, y, 3, 1);
}

/** Draws the ring inside which blows come slower, while the shield is up. */
function drawForesight({ context }: Brush, { effects, game, time }: Scene): void {
	let { guard, x, y } = game.hero;
	if (guard === null || powerWith(game.progress.gear, "foresees") === null) return;
	context.save();
	context.fillStyle = "#c8b0ff";
	context.globalAlpha = Math.min(1, guard / 0.2) * 0.6;
	drawRim(context, { x, y: y - 9 }, 19, effects.calm ? 0 : -time * 0.5);
	context.restore();
}

/** Draws what the shield in use keeps beside the character. */
export function drawMythicShields(brush: Brush, scene: Scene): void {
	drawForesight(brush, scene);
	drawCopies(brush, scene);
	drawHeld(brush, scene);
}
