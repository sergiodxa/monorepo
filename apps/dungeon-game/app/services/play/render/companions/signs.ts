/**
 * What a fight beside companions writes over the dark: the mark of a foe left open, which closes as its time
 * runs out, the glint before a signature move, and how long somebody on their knees holds out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Companion } from "~/app/services/game/allies/state";
import type { Vector } from "~/app/services/game/types";

import { KNEELING, SIGNATURE } from "~/app/services/game/companions/balance";
import { isBeaten } from "~/app/services/game/foes/state";
import { snap } from "~/resources/art/sprite";

import type { Brush, Scene } from "../scene";

import { grownBy } from "../../foe-size";

/** The colors of an opening, which nothing else in a room shares, over their dark edge. */
const OPEN = { light: "#fff2a0", deep: "#ff9a3c", edge: "#3a1420" } as const;

/** The corners of the mark: how far from the middle of the foe they begin, how far they end, and how long each is. */
const CORNERS = { from: 17, to: 10, long: 5 } as const;

/** How high the middle of a body is over its feet, in units. */
const MIDDLE = 11;

/** The bars of somebody on their knees: the time they have left, and the help they are getting. */
const BAR = { width: 18, high: 30, time: "#f0b050", help: "#7dff9c", edge: "#1a1624" } as const;

/** One corner of the mark, which points at the middle. */
function drawCorner(
	context: CanvasRenderingContext2D,
	{ x, y }: Vector,
	[across, down]: readonly [number, number],
	far: number,
): void {
	let [left, top] = [snap(x + across * far), snap(y + down * far)];
	for (let dot = 0; dot < CORNERS.long; dot++) {
		context.fillRect(left - across * dot, top, 1.5, 1.5);
		context.fillRect(left, top - down * dot, 1.5, 1.5);
	}
}

/** The four corners of the mark. */
const SIDES = [
	[-1, -1],
	[1, -1],
	[-1, 1],
	[1, 1],
] as const;

/** Draws four corners around each open foe, that close on it until its time is over. */
export function drawOpenings({ context }: Brush, { game, time }: Scene): void {
	for (let foe of game.room.foes) {
		let opened = foe.mind?.opened ?? null;
		if (opened === null || isBeaten(foe)) continue;
		let size = grownBy(foe);
		let share = opened.left / opened.lasts;
		let far = (CORNERS.to + (CORNERS.from - CORNERS.to) * share) * size;
		let at = { x: foe.x, y: foe.y - MIDDLE * size };
		context.fillStyle = OPEN.edge;
		for (let side of SIDES) drawCorner(context, { x: at.x, y: at.y + 1 }, side, far + 0.5);
		context.fillStyle = Math.floor(time * 12) % 2 === 0 ? OPEN.light : OPEN.deep;
		for (let side of SIDES) drawCorner(context, at, side, far);
	}
}

/** Draws the glint over somebody about to use their signature move: a star that grows until they do. */
function drawGlint(context: CanvasRenderingContext2D, ally: Companion): void {
	let { action, mate, x, y } = ally;
	if (!mate.isSigning || action.kind !== "windup") return;
	let share = Math.min(1, action.time / SIGNATURE.windup[mate.style.way]);
	let long = Math.round(2 + share * 5);
	let [left, top] = [snap(x), snap(y) - 32];
	context.fillStyle = share > 0.75 ? "#ffffff" : OPEN.light;
	context.fillRect(left - long, top, long * 2 + 1, 1);
	context.fillRect(left, top - long, 1, long * 2 + 1);
	context.fillRect(left - 1, top - 1, 3, 3);
}

/** Draws a bar over somebody, as full as a share. */
function drawBar(
	context: CanvasRenderingContext2D,
	{ x, y }: Vector,
	share: number,
	paint: string,
): void {
	let [left, top] = [snap(x - BAR.width / 2), snap(y)];
	context.fillStyle = BAR.edge;
	context.fillRect(left, top, BAR.width, 4);
	context.fillStyle = paint;
	context.fillRect(left + 1, top + 1, snap((BAR.width - 2) * Math.min(1, share)), 2);
}

/** Draws what a companion shows over the dark: the glint of their move, or how long they hold out on their knees. */
export function drawCompanionSigns({ context }: Brush, { game }: Scene, ally: Companion): void {
	drawGlint(context, ally);
	if (ally.action.kind !== "kneel") return;
	let left = 1 - ally.action.time / KNEELING.lasts;
	drawBar(context, { x: ally.x, y: ally.y - BAR.high }, left, BAR.time);
	if (game.helping?.who !== ally.mate.who) return;
	drawBar(context, { x: ally.x, y: ally.y - BAR.high - 5 }, game.helping.share, BAR.help);
}
