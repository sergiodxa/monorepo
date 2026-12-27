/**
 * Finding the way through a room: around pillars, and around the deep water and the lava nobody can
 * step on, so whoever chases the character never pushes against a pool.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Room, Vector } from "./types";
import type { Ground, RoomWorld } from "./world/types";

import { move, wayTo } from "./movement";

/** Rows of open floor between walls. */
const TILES = Array.from({ length: 12 }, (_, row) =>
	row < 3 || row === 11 ? "#".repeat(20) : `#${".".repeat(18)}#`,
);

/** A room with a pool across its middle that leaves a way along the lower wall. */
function poolRoom(ground: Ground): Room {
	let world = {
		kind: "combat",
		rules: [],
		ground: TILES.map((row, index) =>
			index < 9 ? `${".".repeat(9)}${ground.repeat(2)}${".".repeat(9)}` : ".".repeat(row.length),
		),
	} as unknown as RoomWorld;
	return {
		id: 0,
		at: { x: 0, y: 0 },
		tiles: [...TILES],
		doors: {},
		depth: 0,
		foes: [],
		fixtures: [],
		crystals: [],
		visited: true,
		world,
	};
}

/** Walks toward a point for some seconds and answers how far it stayed. */
function walk(room: Room, from: Vector, to: Vector): number {
	let figure = { ...from };
	for (let step = 0; step < 60 * 8; step++) {
		let way = wayTo(room, figure, to);
		move(room, figure, { x: way.x * 1.2, y: way.y * 1.2 });
	}
	return Math.hypot(figure.x - to.x, figure.y - to.y);
}

describe(wayTo, () => {
	test.each(["w", "l"] as const)("goes around a pool of %s", (ground) => {
		expect(walk(poolRoom(ground), { x: 60, y: 90 }, { x: 260, y: 90 })).toBeLessThan(3);
	});

	test("takes the short way as soon as a pillar on it breaks", () => {
		let room = poolRoom(".");
		let from = { x: 60, y: 90 };
		let to = { x: 260, y: 90 };
		for (let row = 3; row < 10; row++) room.tiles[row] = `#${".".repeat(8)}oo${".".repeat(8)}#`;
		let near = { x: 136, y: 90 };
		expect(wayTo(room, near, to).y).toBeGreaterThan(0);
		room.tiles[4] = TILES[4]!;
		expect(wayTo(room, near, to).y).toBeLessThan(0);
		expect(walk(room, from, to)).toBeLessThan(3);
	});

	test("goes around a pool that appears after the way was known", () => {
		let room = poolRoom(".");
		room.tiles[5] = `#${".".repeat(8)}oo${".".repeat(8)}#`;
		let to = { x: 260, y: 90 };
		expect(walk(room, { x: 60, y: 90 }, to)).toBeLessThan(3);
		room.world!.ground = poolRoom("w").world!.ground;
		expect(walk(room, { x: 60, y: 90 }, to)).toBeLessThan(3);
	});

	test("walks straight through shallow water", () => {
		expect(wayTo(poolRoom("~"), { x: 60, y: 90 }, { x: 260, y: 90 })).toEqual({ x: 1, y: 0 });
	});
});
