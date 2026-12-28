/**
 * A small dungeon written as a drawing, for the tests of the screen: each letter is a tile, so a test shows
 * the place it talks about.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Adventurer, Monster, Piece, PieceId, Tile, World } from "~/app/services/game/types";

const PIECES: Record<string, PieceId> = { c: "chest", n: "nest", s: "spikes", t: "sticky" };

/** A piece as it is when it has just been placed. */
export function pieceOf(id: PieceId): Piece {
	let hasRoom = id === "chest" || id === "nest";
	return {
		id,
		gold: id === "chest" ? 50 : 0,
		rearm: 0,
		space: hasRoom ? 11 : 0,
		brood: id === "nest" ? { living: 0, most: 3, next: 2700 } : null,
	};
}

/** A world from its rows: `#` is rock, `.` is a dug tile, and `c n s t` are pieces. */
export function worldOf(rows: string[], more: Partial<World> = {}): World {
	let tiles = rows.flatMap((row) =>
		Array.from(row, (letter) => letter).map((letter): Tile => {
			let id = PIECES[letter];
			return {
				ground: letter === "#" ? "rock" : "floor",
				piece: id === undefined ? null : pieceOf(id),
			};
		}),
	);
	return {
		width: rows[0]!.length,
		height: rows.length,
		step: 0,
		ether: 100,
		capacity: 500,
		open: false,
		entrance: { x: 0, y: 0 },
		core: { x: rows[0]!.length - 1, y: rows.length - 1 },
		floors: [
			{
				top: 0,
				size: rows.length,
				arrival: { x: 0, y: 0 },
				exit: { x: rows[0]!.length - 1, y: rows.length - 1 },
				joined: true,
			},
		],
		tiles,
		monsters: [],
		adventurers: [],
		groups: [],
		animas: [],
		belongings: [],
		tally: { groups: 0, killed: 0, escaped: 0, stolen: 0, drained: 0, lost: 0 },
		...more,
	};
}

/** An adventurer who has just come in. */
export function adventurerOf(more: Partial<Adventurer> = {}): Adventurer {
	return {
		id: "a1",
		x: 0.5,
		y: 0.5,
		direction: "x+",
		pose: "stand",
		poseSteps: 0,
		health: 30,
		maxHealth: 30,
		level: 1,
		held: 0,
		class: "warrior",
		name: "Mirta",
		group: "g1",
		gold: 0,
		drained: 0,
		escapes: 0,
		intent: "explore",
		...more,
	};
}

/** A goblin at its post. */
export function monsterOf(more: Partial<Monster> = {}): Monster {
	return {
		id: "m1",
		x: 1.5,
		y: 0.5,
		direction: "x-",
		pose: "stand",
		poseSteps: 0,
		health: 30,
		maxHealth: 30,
		level: 1,
		held: 0,
		species: "goblin",
		kills: 0,
		nest: null,
		raised: false,
		intent: "guard",
		...more,
	};
}
