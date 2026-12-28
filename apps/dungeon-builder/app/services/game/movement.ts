/**
 * How figures move. They walk from a spot in one tile to a spot in the next, and each tile offers several
 * spots, so people who share one stand beside each other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Body, Guard, State, Visitor } from "./state";
import type { Direction, Point, Pose } from "./types";

import { floorOfTile } from "./depth";
import { bodies, centerOf, steps, tileOf } from "./state";
import { STEPS_PER_SECOND } from "./types";

/** Where figures stand inside a tile, from its center, in the order they are taken. */
const SPOTS: readonly Point[] = [
	{ x: 0, y: 0 },
	{ x: 0.25, y: -0.25 },
	{ x: -0.25, y: 0.25 },
	{ x: 0.25, y: 0.25 },
	{ x: -0.25, y: -0.25 },
	{ x: 0.3, y: 0 },
	{ x: -0.3, y: 0 },
	{ x: 0, y: 0.3 },
	{ x: 0, y: -0.3 },
];

/** The distance between two figures that tells one from the other. */
export const ROOM_AROUND = 0.52;

/** How close two people walk in the same line, and the share of their speed the one behind keeps. */
const QUEUE = { distance: 0.5, pace: 0.6 } as const;

/** Shows a pose from its beginning, unless it is already seen. A lock keeps it for some seconds. */
export function show(figure: Guard | Visitor, pose: Pose, locked = 0): void {
	if (figure.pose !== pose || locked > 0) {
		figure.pose = pose;
		figure.poseSteps = 0;
	}
	if (locked > 0) figure.lock = steps(locked);
}

/** Turns a figure toward a point, along the axis where it is farther. */
export function face(figure: Guard | Visitor, at: Point): void {
	let dx = at.x - figure.x;
	let dy = at.y - figure.y;
	if (dx === 0 && dy === 0) return;
	let across: Direction = dx > 0 ? "x+" : "x-";
	let along: Direction = dy > 0 ? "y+" : "y-";
	figure.direction = Math.abs(dx) >= Math.abs(dy) ? across : along;
}

/** Passes one step of everything that runs out by itself. */
export function tick(figure: Guard | Visitor): void {
	figure.poseSteps += 1;
	if (figure.cooldown > 0) figure.cooldown -= 1;
	if (figure.lock > 0) figure.lock -= 1;
	if (figure.held > 0) figure.held -= 1;
}

/** The first spot of a tile with room around it, or the one with the most when the tile is crowded. */
export function freeSpot(state: State, tile: number, self: Body | null = null): Point {
	let center = centerOf(state, tile);
	let best = center;
	let widest = -1;
	for (let spot of SPOTS) {
		let at = { x: center.x + spot.x, y: center.y + spot.y };
		let room = ROOM_AROUND;
		for (let body of bodies(state)) {
			if (body !== self) room = Math.min(room, Math.hypot(body.toX - at.x, body.toY - at.y));
		}
		if (room <= widest) continue;
		widest = room;
		best = at;
	}
	return best;
}

/** Sends a figure to a tile, to stop within some steps of it. */
export function head(figure: Body, goal: number | null, near = 0): void {
	figure.goal = goal;
	figure.near = near;
}

/** Whether a figure is close enough to where it was sent and has stopped on a spot. */
export function hasArrived(state: State, figure: Guard | Visitor): boolean {
	if (figure.x !== figure.toX || figure.y !== figure.toY || figure.goal === null) return false;
	return state.paths.between(tileOf(state, figure), figure.goal) <= figure.near;
}

/** Takes a figure to the other side of the stairs it stands on. It is there at once, on a spot of its own. */
function climb(state: State, figure: Guard | Visitor, to: number): void {
	let from = floorOfTile(tileOf(state, figure));
	let spot = freeSpot(state, to, figure);
	figure.x = figure.toX = spot.x;
	figure.y = figure.toY = spot.y;
	state.events.push({ type: "climbed", figure: figure.id, from, to: floorOfTile(to) });
}

/** Picks the next tile toward the goal, going straight while it can, and takes a spot in it. */
function chooseNext(state: State, figure: Guard | Visitor): boolean {
	if (figure.goal === null) return false;
	let here = tileOf(state, figure);
	if (state.paths.between(here, figure.goal) <= figure.near) return false;
	let ahead = { "x+": 1, "x-": -1, "y+": state.world.width, "y-": -state.world.width }[
		figure.direction
	];
	let closer = state.paths.closer(here, figure.goal);
	let next = closer.find((beside) => beside === here + ahead) ?? closer[0];
	if (next === undefined) return false;
	if (state.paths.isStairs(here, next)) {
		climb(state, figure, next);
		return true;
	}
	let spot = freeSpot(state, next, figure);
	figure.toX = spot.x;
	figure.toY = spot.y;
	let center = centerOf(state, next);
	let from = centerOf(state, here);
	face(figure, { x: figure.x + center.x - from.x, y: figure.y + center.y - from.y });
	return true;
}

/** The unit step of each direction. */
const AHEAD: Readonly<Record<Direction, Point>> = {
	"x+": { x: 1, y: 0 },
	"x-": { x: -1, y: 0 },
	"y+": { x: 0, y: 1 },
	"y-": { x: 0, y: -1 },
};

/** Whether somebody walks the same line just ahead. Of two on the same point, the newest gives way. */
function isBehind(state: State, figure: Guard | Visitor): boolean {
	let { x, y } = AHEAD[figure.direction];
	let isAhead = (other: Guard | Visitor): boolean => {
		if (other === figure || other.pose !== "walk" || other.direction !== figure.direction)
			return false;
		let dx = other.x - figure.x;
		let dy = other.y - figure.y;
		if (Math.abs(dx) > QUEUE.distance || Math.abs(dy) > QUEUE.distance) return false;
		if (Math.hypot(dx, dy) > QUEUE.distance) return false;
		let ahead = dx * x + dy * y;
		return ahead > 0.02 || (ahead > -0.02 && other.seq < figure.seq);
	};
	return state.world.monsters.some(isAhead) || state.world.adventurers.some(isAhead);
}

/**
 * Moves a figure one step toward its goal at a speed in tiles each second. It answers whether it moved;
 * one that is held, or in the middle of a blow, stays.
 */
export function walk(state: State, figure: Guard | Visitor, speed: number): boolean {
	if (figure.held > 0 || (figure.lock > 0 && figure.pose === "attack")) return false;
	let isThere = figure.x === figure.toX && figure.y === figure.toY;
	if (isThere && !chooseNext(state, figure)) return false;
	let dx = figure.toX - figure.x;
	let dy = figure.toY - figure.y;
	let left = Math.hypot(dx, dy);
	let stride = (speed * (isBehind(state, figure) ? QUEUE.pace : 1)) / STEPS_PER_SECOND;
	if (left <= stride) {
		figure.x = figure.toX;
		figure.y = figure.toY;
	} else {
		figure.x += (dx / left) * stride;
		figure.y += (dy / left) * stride;
	}
	return true;
}

/** Whether nothing but dug tiles lies between two points, so a blow or a spell can cross. */
export function isClear(state: State, from: Point, to: Point): boolean {
	let parts = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) * 5);
	for (let part = 1; part < parts; part++) {
		let at = {
			x: from.x + ((to.x - from.x) * part) / parts,
			y: from.y + ((to.y - from.y) * part) / parts,
		};
		if (state.world.tiles[tileOf(state, at)]?.ground !== "floor") return false;
	}
	return true;
}
