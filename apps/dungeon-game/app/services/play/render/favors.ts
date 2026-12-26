/**
 * Draws the favor of the gods while it is at work, and what some of them ask for: the ground Athena
 * holds and the one Pachamama defends, the glint of Hermes' next hit, the chest to steal and how far each of its guards sees.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, Vector } from "~/app/services/game/types";

import { ATHENA, HECATE, HERMES, PACHAMAMA } from "~/app/services/game/balance";
import { FACINGS } from "~/app/services/game/combat";
import { runedFor } from "~/app/services/game/favors";
import { isInSight } from "~/app/services/game/floor";
import { wardOf } from "~/app/services/game/gods";
import { isSentry } from "~/app/services/game/growing";
import { FIELD, THEFT } from "~/app/services/game/growth/balance";
import { LIGHTS } from "~/resources/art/ascension";
import { place, sizeOf, snap } from "~/resources/art/sprite";

import type { Brush, Scene, Standing } from "./scene";

import { castShadow } from "./brush";
import { drawRim } from "./marks";

/** The radius of the ring around whoever holds their ground, and the seconds it takes to close. */
const GROUND = { radius: 15, closes: 0.18 } as const;

/** How far apart the dots of a guard's sight are, in units, and what they look like. */
const SIGHT = { step: 7, paint: "#ffd35a", opacity: 0.32 } as const;

/** Draws one guard's sight as dots on the floor it can see, which walls and pillars cut short. */
function drawSight({ context }: Brush, { game }: Scene, foe: Foe): void {
	let front = FACINGS[foe.facing];
	context.save();
	context.fillStyle = SIGHT.paint;
	for (let down = -THEFT.sight; down <= THEFT.sight; down += SIGHT.step) {
		for (let across = -THEFT.sight; across <= THEFT.sight; across += SIGHT.step) {
			let far = Math.hypot(across, down);
			if (far > THEFT.sight || far < SIGHT.step) continue;
			if ((across * front.x + down * front.y) / far <= THEFT.front) continue;
			let at = { x: foe.x + across, y: foe.y + down };
			if (!isInSight(game.room, foe, at)) continue;
			context.globalAlpha = SIGHT.opacity * (1.4 - far / THEFT.sight);
			context.fillRect(snap(at.x) - 1, snap(at.y) - 1, 2, 2);
		}
	}
	context.restore();
}

/** Draws over the dark how far each guard sees, since a thief plans the way before being near. */
export function drawSights(brush: Brush, scene: Scene): void {
	let { game } = scene;
	if (game.travel !== null || game.place !== "floor") return;
	for (let foe of game.room.foes) {
		if (isSentry(game, foe) && foe.action.kind === "idle") drawSight(brush, scene, foe);
	}
}

/** Draws on the floor the ring of Athena, which closes around the character as they stand firm. */
export function drawWard({ context }: Brush, { effects, game, time }: Scene): void {
	let { hero, progress } = game;
	if (wardOf(progress, hero) === null) return;
	let share = Math.min(1, ((hero.firm ?? 0) - ATHENA.after) / GROUND.closes);
	context.save();
	context.fillStyle = LIGHTS.athena[1];
	context.globalAlpha = 0.75 * share;
	drawRim(context, hero, GROUND.radius * (1.6 - 0.6 * share), effects.calm ? 0 : time * 0.6);
	context.restore();
}

/** The pixels each second the edge of the ground to defend turns, and how much it shows while empty. */
const EARTH = { turns: 0.25, resting: 0.5 } as const;

/** Draws the edge of the ground Pachamama wants defended, which blinks while the character is out of it. */
export function drawField({ context }: Brush, { effects, game, time }: Scene): void {
	let { field } = game;
	if (field === null || game.travel !== null) return;
	let isBlinking = field.outside > 0 && !effects.calm && Math.floor(time * 8) % 2 === 0;
	context.save();
	context.globalAlpha = field.outside > 0 ? 1 : EARTH.resting;
	context.fillStyle = LIGHTS.pachamama[isBlinking ? 0 : 1];
	drawRim(context, field, FIELD.radius, effects.calm ? 0 : time * EARTH.turns);
	context.fillStyle = LIGHTS.pachamama[2];
	drawRim(context, field, FIELD.radius - 3, effects.calm ? 0 : -time * EARTH.turns);
	context.restore();
}

/** Draws clods that rise from the floor around the character while Pachamama waits for an earth spell. */
export function drawRooted({ context }: Brush, { effects, game, time }: Scene): void {
	let { rooted = 0, x, y } = game.hero;
	if (rooted <= 0) return;
	context.save();
	context.globalAlpha = Math.min(1, rooted / (PACHAMAMA.time * 0.25));
	for (let clod = 0; clod < 5; clod++) {
		let turn = (clod / 5) * Math.PI * 2;
		let rise = effects.calm ? 3 : ((time * 9 + clod * 3) % 8) + 1;
		let left = snap(x + Math.cos(turn) * 11);
		let top = snap(y + Math.sin(turn) * 5 - rise);
		context.fillStyle = LIGHTS.pachamama[2];
		context.fillRect(left - 1, top - 1, 4, 4);
		context.fillStyle = LIGHTS.pachamama[1];
		context.fillRect(left - 1, top - 1, 2, 2);
	}
	context.restore();
}

/** Draws two glints that circle the character while Hermes makes their next hit stronger. */
export function drawPrimed({ context }: Brush, { effects, game, time }: Scene): void {
	let { primed = 0, x, y } = game.hero;
	if (primed <= 0) return;
	context.save();
	context.globalAlpha = Math.min(1, primed / (HERMES.time * 0.25));
	for (let side of [0, Math.PI]) {
		let turn = (effects.calm ? 0 : time * 6) + side;
		let left = snap(x + Math.cos(turn) * 11);
		let top = snap(y - 10 + Math.sin(turn) * 4);
		context.fillStyle = LIGHTS.hermes[1];
		context.fillRect(left - 2, top, 5, 1);
		context.fillRect(left, top - 2, 1, 5);
		context.fillStyle = LIGHTS.hermes[0];
		context.fillRect(left - 1, top - 1, 3, 3);
	}
	context.restore();
}

/** Draws three lights that open around the character, one for each road, when Hecate helps a spell. */
export function drawWoven({ context }: Brush, { effects, game }: Scene): void {
	let { woven } = game.magic;
	if (woven <= 0) return;
	let share = 1 - woven / HECATE.shows;
	let far = effects.calm ? 14 : 6 + 14 * Math.sqrt(share);
	context.save();
	context.globalAlpha = Math.min(1, (1 - share) * 2);
	for (let road = 0; road < 3; road++) {
		let turn = -Math.PI / 2 + (road * Math.PI * 2) / 3 + (effects.calm ? 0 : share * 1.6);
		let left = snap(game.hero.x + Math.cos(turn) * far);
		let top = snap(game.hero.y - 9 + Math.sin(turn) * far * 0.7);
		context.fillStyle = LIGHTS.hecate[1];
		context.fillRect(left - 2, top - 1, 5, 3);
		context.fillRect(left - 1, top - 2, 3, 5);
		context.fillStyle = LIGHTS.hecate[0];
		context.fillRect(left - 1, top - 1, 3, 3);
	}
	context.restore();
}

/** The rune Odin leaves over a foe, as the pixels of each of its rows that are lit. */
const RUNE = ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#"] as const;

/** Draws over each foe the rune that waits to be read, which blinks as it is about to go. */
export function drawInscribed({ context }: Brush, { effects, game, time }: Scene): void {
	if (game.travel !== null) return;
	context.save();
	for (let foe of game.room.foes) {
		let left = runedFor(foe);
		if (left <= 0 || (left < 1 && !effects.calm && Math.floor(time * 8) % 2 === 0)) continue;
		let from = { x: snap(foe.x) - 2, y: snap(foe.y - 34) };
		context.fillStyle = LIGHTS.odin[2];
		context.fillRect(from.x - 2, from.y - 2, 9, 10);
		context.fillStyle = LIGHTS.odin[1];
		for (let [down, row] of RUNE.entries()) {
			for (let across = 0; across < row.length; across++) {
				if (row[across] === "#") context.fillRect(from.x + across, from.y + down, 1, 1);
			}
		}
	}
	context.restore();
}

/** What Hermes wants stolen, standing in its room. */
export function prizeOf(brush: Brush, { artwork, game }: Scene): Standing[] {
	let { prize } = game;
	if (prize === null || game.travel !== null) return [];
	let { x, y } = prize;
	let picture = artwork.chests.closed;
	let { height, width } = sizeOf(picture);
	let draw = () => {
		castShadow(brush, x, y, 1.4);
		place(brush.context, picture, snap(x - width / 2), y - height);
	};
	return [{ y, draw }];
}

/** Draws a glint over the dark where the prize is, so it is found from any door of its room. */
export function drawPrizeGlint({ context }: Brush, { artwork, game, time }: Scene): void {
	let at: Vector | null = game.prize;
	let glint = artwork.glints[Math.floor(time * 6) % 12];
	if (at === null || glint === undefined || game.travel !== null) return;
	place(context, glint, snap(at.x), snap(at.y - 12));
}
