/**
 * Room between figures that stand. Those who end up on nearly the same point step aside little by little,
 * over any free floor around them, so each one can be told from the next.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Guard, State, Visitor } from "./state";
import type { Point } from "./types";

import { canReach, findFigure, statsOf } from "./combat";
import { isEnd } from "./depth";
import { ROOM_AROUND } from "./movement";
import { bodies, isGuard, tileOf } from "./state";

/** The most a figure steps aside each step, and how near a wall it gets. */
const ASIDE = { each: 0.012, margin: 0.18 } as const;

/** Radians a push turns, so three in a line find their way to a triangle. */
const TWIST = 0.35;

/** Share of the way to its foe a figure takes with each push around it, which keeps it in reach. */
const CLOSER = 0.002;

/** The longest reach of those who fight hand to hand. */
const MELEE = 1.5;

/** Whether a figure can stand on a tile it was not sent to without having to walk back. */
function mayStep(state: State, figure: Guard | Visitor, tile: number): boolean {
	let floor = state.world.tiles[tile];
	if (floor?.ground !== "floor" || floor.piece) return false;
	if (isEnd(state, tile)) return false;
	if (figure.goal === null || figure.intent === "fight" || figure.intent === "guard") return true;
	return state.paths.between(tile, figure.goal) <= figure.near;
}

/** Moves a point along one axis, up to the wall or to the floor the figure may not take. */
function slide(
	state: State,
	figure: Guard | Visitor,
	from: Point,
	axis: "x" | "y",
	by: number,
): Point {
	let to = { ...from, [axis]: from[axis] + by };
	let probe = { ...from, [axis]: to[axis] + Math.sign(by) * ASIDE.margin };
	let here = tileOf(state, figure);
	let beside = tileOf(state, probe);
	return beside === here || mayStep(state, figure, beside) ? to : from;
}

/** Turns a push that would take a figure away from its foe into one around it. */
function keepReach(state: State, figure: Guard | Visitor, push: Point): Point {
	let foe = figure.intent === "fight" ? findFigure(state, figure.foe) : undefined;
	if (!foe || !canReach(state, figure, foe)) return push;
	let after = { ...figure, x: figure.x + push.x, y: figure.y + push.y };
	if (canReach(state, after, foe)) return push;
	let dx = foe.x - figure.x;
	let dy = foe.y - figure.y;
	let away = (push.x * dx + push.y * dy) / (dx * dx + dy * dy);
	return { x: push.x - away * dx + dx * CLOSER, y: push.y - away * dy + dy * CLOSER };
}

/** Pushes a figure a little. One in a fight keeps its foe in reach, and one at rest stays where it ends. */
function nudge(state: State, figure: Guard | Visitor, x: number, y: number): void {
	if (figure.held > 0) return;
	let push = keepReach(state, figure, { x, y });
	let to = slide(state, figure, slide(state, figure, figure, "x", push.x), "y", push.y);
	let rests = figure.x === figure.toX && figure.y === figure.toY;
	let here = tileOf(state, figure);
	let tile = tileOf(state, to);
	if (tile !== here && !mayStep(state, figure, tile)) return;
	figure.x = to.x;
	figure.y = to.y;
	if (!rests && tile === here) return;
	figure.toX = to.x;
	figure.toY = to.y;
	if (tile !== here && isGuard(figure) && figure.intent === "guard") figure.goal = tile;
}

/** Whether somebody already stands where a figure would stop to strike, so it should come closer first. */
export function isCrowded(state: State, figure: Guard | Visitor, foe: Point): boolean {
	if (statsOf(figure).reach > MELEE) return false;
	if (Math.hypot(foe.x - figure.x, foe.y - figure.y) < ROOM_AROUND) return false;
	return bodies(state).some(
		(other) =>
			other !== figure &&
			other.pose !== "walk" &&
			Math.hypot(other.x - figure.x, other.y - figure.y) < ROOM_AROUND * 0.7,
	);
}

/**
 * Makes room between figures that stand too close. Those who walk pass each other, and beside one that is
 * held the free one gives all the room.
 */
export function spread(state: State): void {
	let still = bodies(state).filter((figure) => figure.pose !== "walk");
	for (let index = 0; index < still.length; index++) {
		let one = still[index];
		if (!one) continue;
		for (let next = index + 1; next < still.length; next++) {
			let other = still[next];
			if (!other) continue;
			let dx = other.x - one.x;
			let dy = other.y - one.y;
			if (Math.abs(dx) >= ROOM_AROUND || Math.abs(dy) >= ROOM_AROUND) continue;
			let distance = Math.hypot(dx, dy);
			if (distance >= ROOM_AROUND) continue;
			let angle = distance < 0.01 ? one.seq * 2.4 : Math.atan2(dy, dx) + TWIST;
			let isHeld = one.held > 0 || other.held > 0;
			let push = Math.min(ASIDE.each, (ROOM_AROUND - distance) / 4) * (isHeld ? 2 : 1);
			nudge(state, one, -Math.cos(angle) * push, -Math.sin(angle) * push);
			nudge(state, other, Math.cos(angle) * push, Math.sin(angle) * push);
		}
	}
}
