/**
 * Draws what a complete set keeps beside the character: the two ravens that fly over them and go for whoever is
 * marked, and the shield of light that waits for a blow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "~/app/services/game/types";

import { isBeaten, isLost, isUnseen } from "~/app/services/game/foes/state";
import { featsOf } from "~/app/services/game/named/feats";
import { guardReady } from "~/app/services/game/named/named";
import { preyOf } from "~/app/services/game/named/ravens";
import { powerWith } from "~/app/services/game/named/using";
import { completeSet } from "~/app/services/game/sets/sets";
import { snap } from "~/resources/art/sprite";

import type { Brush, Scene } from "./scene";

import { drawRim } from "./marks";

/** A raven with its wings up and with them down, looking to the right. */
const RAVENS = [
	[
		"#.......#.",
		"##.....##.",
		".##...##..",
		"..#ff##...",
		"..#####e#.",
		".######oo.",
		"##.###....",
	],
	[
		"..........",
		"..........",
		"..####....",
		".#ff###e#.",
		"########oo",
		"##.###....",
		"#...#.....",
	],
] as const;

/** The black of a raven, the blue of its feathers, its eye and its beak. */
const FEATHERS: Readonly<Record<string, string>> = {
	"#": "#1c2148",
	f: "#6c82c4",
	e: "#ffe070",
	o: "#a8a8b8",
};

/** Seconds a raven takes to go to whoever it pecks, and to come back. */
const FLIES = 0.3;

/** Draws one raven, turned to where it goes. */
function drawRaven(
	{ context }: Brush,
	{ x, y }: Vector,
	{ isFlapped, isLeft }: { isFlapped: boolean; isLeft: boolean },
): void {
	for (let [down, row] of RAVENS[isFlapped ? 1 : 0].entries()) {
		for (let across = 0; across < row.length; across++) {
			let color = FEATHERS[row[across]!];
			if (color === undefined) continue;
			context.fillStyle = color;
			let column = isLeft ? row.length - 1 - across : across;
			context.fillRect(snap(x) - 5 + column, snap(y) - 4 + down, 1, 1);
		}
	}
}

/** Draws the two ravens around the head of the character, one of them on its way to a marked foe. */
export function drawRavens(brush: Brush, { effects, game, time }: Scene): void {
	let ravens = powerWith(game.progress.gear, "ravens");
	if (ravens === null) return;
	let { hero } = game;
	let { next, pecks } = featsOf(hero).ravens;
	let prey = preyOf(game);
	let since = ravens.every - next;
	let near = Math.max(0, 1 - Math.min(since, next) / FLIES);
	for (let raven of [0, 1]) {
		let turn = (effects.calm ? 0 : time * 1.6) + raven * Math.PI;
		let home = { x: hero.x + Math.cos(turn) * 17, y: hero.y - 32 + Math.sin(turn) * 5 };
		let goes = since < next ? pecks % 2 : (pecks + 1) % 2;
		let share = prey !== null && goes === raven ? near : 0;
		let at = {
			x: home.x + ((prey?.x ?? 0) - home.x) * share,
			y: home.y + ((prey?.y ?? 0) - 12 - home.y) * share,
		};
		let isLeft = share > 0 ? prey!.x < home.x : Math.sin(turn) > 0;
		drawRaven(brush, at, { isFlapped: Math.floor(time * 7 + raven) % 2 === 0, isLeft });
	}
}

/** The mark over a foe that lost sight of the character, its outline and its light. */
const LOST_MARK = ["#####", "#ooo#", "###o#", " #o##", " ###", " #o#", " ###"] as const;

/** Draws a mark over every foe the set of Neith keeps from seeing the character. */
export function drawLost({ context }: Brush, { effects, game, time }: Scene): void {
	if (completeSet(game.progress.gear) !== "neith") return;
	for (let foe of game.room.foes) {
		if (!isLost(foe) || isBeaten(foe) || isUnseen(foe)) continue;
		let lifts = effects.calm ? 0 : Math.round(Math.sin(time * 5 + foe.id));
		for (let [down, row] of LOST_MARK.entries()) {
			for (let [across, key] of Array.from(row).entries()) {
				if (key === " ") continue;
				context.fillStyle = key === "o" ? "#d8f0c8" : "#18281c";
				context.fillRect(snap(foe.x) - 2 + across, snap(foe.y) - 38 + down + lifts, 1, 1);
			}
		}
	}
}

/** The embers that rise from whoever wears the set of the orc king, more of them with each wound. */
export function drawFury({ context }: Brush, { effects, game, time }: Scene): void {
	let { hero, progress } = game;
	if (completeSet(progress.gear) !== "orc-king" || hero.wounds === 0) return;
	let turn = effects.calm ? 0 : time;
	context.save();
	for (let ember = 0; ember < hero.wounds * EMBERS; ember++) {
		let share = (turn * 0.9 + ember * 0.37) % 1;
		let across = Math.sin(ember * 2.4 + turn) * 11;
		context.globalAlpha = 1 - share * 0.8;
		context.fillStyle = ember % 3 === 0 ? "#ffd070" : "#ff5038";
		context.fillRect(snap(hero.x + across), snap(hero.y - share * 30), 2, 2);
	}
	context.restore();
}

/** The embers each wound adds. */
const EMBERS = 9;

/** Draws the shield of light that is ready to stop a blow while the character holds their ground. */
export function drawGuard({ context }: Brush, { effects, game, time }: Scene): void {
	if (powerWith(game.progress.gear, "stands") === null || guardReady(game) === null) return;
	let { x, y } = game.hero;
	let turn = effects.calm ? 0 : time;
	context.save();
	context.fillStyle = "#ffe9a0";
	context.globalAlpha = 0.75;
	drawRim(context, { x, y: y - 9 }, 17, turn);
	context.fillStyle = "#ffffff";
	context.globalAlpha = 0.9;
	drawRim(context, { x, y: y - 9 }, 15, -turn);
	context.restore();
}
