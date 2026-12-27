/**
 * What the Wolf's Lair does step by step: its berserkers get faster as things go wrong, the blocks its giants throw
 * stay as cover, and its ravens leave once half of the flock is gone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../../engine";
import type { Foe, Room, Vector } from "../../types";
import type { MonsterCraft, StyleCraft } from "../craft";
import type { Patches } from "../crypt/patches";

import { quarryOf } from "../../allies/state";
import { isDoorway } from "../../floor";
import { walk } from "../../foes/perform";
import { fullLifeOf, isBeaten, speedOf } from "../../foes/state";
import { tell } from "../../growing";
import { wayTo } from "../../movement";
import { TILE } from "../../world/geometry";

import { FURY } from "./berserker";
import { BLOCKS } from "./ice-giant";
import { LEAVES } from "./raven";

/** How close to the character a berserker stops walking faster. */
const NEAR = 28;

/** The room a block keeps around whatever is used, and around whoever stands there. */
const KEPT = { used: 34, body: 8 } as const;

/** What a berserker has seen: who was near on the last step, and how many of them fell. */
const SEEN = new WeakMap<Foe, { near: ReadonlyArray<Foe>; fallen: number }>();

/** The steps of fury a berserker is on: one for each wound and one for each foe that fell near. */
export function furyOf(foe: Foe): number {
	let wounds = Math.max(0, Math.ceil(fullLifeOf(foe) - foe.life));
	return Math.min(FURY.most, wounds + (SEEN.get(foe)?.fallen ?? 0));
}

/** Counts who has fallen near a berserker since the last step, and looks around again. */
function watch({ room }: Game, foe: Foe): void {
	let seen = SEEN.get(foe) ?? { near: [], fallen: 0 };
	let lost = seen.near.filter((other) => other.life <= 0 && !room.foes.includes(other)).length;
	let near = room.foes.filter(
		(other) => other !== foe && Math.hypot(other.x - foe.x, other.y - foe.y) <= FURY.near,
	);
	SEEN.set(foe, { near, fallen: seen.fallen + lost });
}

/** The berserker: everything but being off balance goes faster with their fury. */
const berserker: MonsterCraft = {
	step(game, foe, seconds) {
		watch(game, foe);
		let { action } = foe;
		let extra = furyOf(foe) * FURY.faster;
		if (extra === 0 || action.kind === "stagger" || action.kind === "idle") return false;
		if (action.kind !== "hunt") {
			action.time += seconds * extra;
			return false;
		}
		let quarry = quarryOf(game, foe);
		if (Math.hypot(quarry.x - foe.x, quarry.y - foe.y) > NEAR)
			walk(game, foe, wayTo(game.room, foe, quarry), speedOf(foe) * extra, seconds);
		return false;
	},
};

/** A block of ice that stands in a room, by its tile, with the seconds it has left. */
interface Block {
	column: number;
	row: number;
	left: number;
}

/** The blocks of each giant, and where the one in the air will land. */
const THROWN = new WeakMap<Foe, { blocks: Block[]; lands: Vector | null }>();

/** Puts a sign in a tile of a room. */
function putTile(
	{ tiles }: Room,
	{ column, row }: Pick<Block, "column" | "row">,
	sign: string,
): void {
	let line = tiles[row]!;
	tiles[row] = `${line.slice(0, column)}${sign}${line.slice(column + 1)}`;
}

/** Whether a block fits in a tile: with free floor all around, away from whatever is used, and over nobody. */
function fitsIn(game: Game, column: number, row: number): boolean {
	let { allies, hero, room } = game;
	for (let y = row - 1; y <= row + 1; y++)
		for (let x = column - 1; x <= column + 1; x++)
			if (room.tiles[y]?.[x] !== "." || isDoorway((x + 0.5) * TILE, (y + 0.5) * TILE)) return false;
	let middle = { x: (column + 0.5) * TILE, y: (row + 0.5) * TILE };
	let used = [...room.fixtures, ...(room.world?.fixtures ?? [])];
	if (used.some((one) => Math.hypot(one.x - middle.x, one.y - middle.y) < KEPT.used)) return false;
	return [hero, ...allies, ...room.foes].every(
		({ x, y }) =>
			Math.abs(x - middle.x) >= TILE / 2 + KEPT.body ||
			y <= row * TILE ||
			y >= (row + 1) * TILE + KEPT.body,
	);
}

/** The tile nearest to a point where a block fits, at a step from it at most, or null. */
function placeFor(game: Game, { x, y }: Vector): Pick<Block, "column" | "row"> | null {
	let [column, row] = [Math.floor(x / TILE), Math.floor((y - 3) / TILE)];
	let places = [-1, 0, 1].flatMap((down) =>
		[-1, 0, 1].map((right) => ({ column: column + right, row: row + down })),
	);
	let farFrom = (one: Pick<Block, "column" | "row">) =>
		Math.hypot((one.column + 0.5) * TILE - x, (one.row + 0.5) * TILE - y + 3);
	return (
		places
			.sort((one, other) => farFrom(one) - farFrom(other))
			.find((place) => fitsIn(game, place.column, place.row)) ?? null
	);
}

/** Melts a block, which leaves its tile as it was. */
function melt(game: Game, block: Block): void {
	putTile(game.room, block, ".");
	game.emit("crumbled", { x: (block.column + 0.5) * TILE, y: (block.row + 0.5) * TILE });
}

/** The giant: each block it throws stays where it lands for some seconds, unless it was sent back. */
const giant: MonsterCraft = {
	step(game, foe, seconds) {
		let thrown = THROWN.get(foe) ?? { blocks: [], lands: null };
		THROWN.set(foe, thrown);
		for (let block of thrown.blocks) block.left -= seconds;
		for (let block of thrown.blocks.filter(({ left }) => left <= 0)) melt(game, block);
		thrown.blocks = thrown.blocks.filter(({ left }) => left > 0);
		let flying = game.room.throws?.find(
			({ by, move }) => by.id === foe.id && move === "giant-block",
		);
		if (flying !== undefined) {
			thrown.lands = flying.turned ? null : { ...flying.to };
			return false;
		}
		if (thrown.lands === null) return false;
		let place = placeFor(game, thrown.lands);
		thrown.lands = null;
		if (place === null) return false;
		if (thrown.blocks.length >= BLOCKS.most) melt(game, thrown.blocks.shift()!);
		thrown.blocks.push({ ...place, left: BLOCKS.lasts });
		putTile(game.room, place, "o");
		return false;
	},
	/** Its blocks go with it, so an empty room is as it was. */
	fall(game, foe) {
		for (let block of THROWN.get(foe)?.blocks ?? []) melt(game, block);
		THROWN.delete(foe);
	},
};

/** How many ravens have fallen in each room. */
const FALLEN = new WeakMap<Room, number>();

/** The seconds each raven that flies off has been leaving for. */
const LEAVING = new WeakMap<Foe, number>();

/** Whether a raven stays to the end: one with a name, or one that a mission or a prize depends on. */
function isBound({ isMission, rival, strong }: Foe): boolean {
	return strong || isMission === true || rival !== undefined;
}

/** Whether at least half of the flock of a room has fallen. */
function isHalved(room: Room): boolean {
	let fallen = FALLEN.get(room) ?? 0;
	let left = room.foes.filter((foe) => foe.species === "raven" && !LEAVING.has(foe)).length;
	return fallen > 0 && fallen >= left;
}

/** The raven: it leaves, away from the character, once half of the flock has fallen. */
const raven: MonsterCraft = {
	step(game, foe, seconds) {
		let { room } = game;
		let isLeaving = LEAVING.has(foe) || (!isBound(foe) && isHalved(room));
		if (!isLeaving || foe.action.kind === "stagger") return false;
		let time = (LEAVING.get(foe) ?? 0) + seconds;
		LEAVING.set(foe, time);
		let { hero } = game;
		if (foe.action.kind !== "hunt") foe.action = { kind: "hunt", time: 0 };
		let side = foe.x < hero.x ? -1 : 1;
		foe.facing = side < 0 ? "left" : "right";
		walk(game, foe, { x: side * 0.8, y: -0.6 }, LEAVES.speed, seconds);
		if (time < LEAVES.after) return true;
		room.foes = room.foes.filter((other) => other !== foe);
		if (room.foes.every(isBeaten)) tell(game, { kind: "cleared" });
		return true;
	},
	/** Counts one less in the flock. */
	fall({ room }) {
		FALLEN.set(room, (FALLEN.get(room) ?? 0) + 1);
	},
};

/** How much of its way out a raven has flown, from 0 to 1, which the page lifts it by. */
export function leavingOf(foe: Foe): number {
	return Math.min(1, (LEAVING.get(foe) ?? 0) / LEAVES.after);
}

/** What the style does. */
export const LAIR_CRAFT: StyleCraft<Patches> = {
	monsters: { berserker, "ice-giant": giant, raven },
};
