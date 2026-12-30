/**
 * The rooms of the dungeon made by hand, each around something large that is only there to be seen: a train off its
 * rails, a fallen colossus, a mushroom taller than its room. A few floors have one, in the place of a common room, and
 * everything else on the floor stays where the seed left it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Room } from "../types";

import type { StratumId, StyleId, WorldRoom } from "./types";

import { HANDMADE } from "./balance";
import { buildTiles, spanOf } from "./geometry";

/** The rooms made by hand. */
export const HANDMADE_IDS = [
	"train",
	"colossus",
	"mushroom",
	"trunk",
	"wreck",
	"bell",
	"crucible",
	"fountain",
] as const;

/** One of the rooms made by hand. */
export type HandmadeId = (typeof HANDMADE_IDS)[number];

/** The inside of a room made by hand, without its doors. */
interface Plan {
	/** Its eight rows: `.` floor, `#` rock and `x` whatever it was made around. */
	tiles: ReadonlyArray<string>;
	/** The ground of its floor, row by row; `.` is the common one of its style. */
	ground?: ReadonlyArray<string>;
}

/**
 * The plan of each room. All four doors fit in any of them, with the middle of the room open and every way two tiles
 * wide, so a fight goes around what it was made with.
 */
export const HANDMADE_PLANS: Readonly<Record<HandmadeId, Plan>> = {
	train: {
		tiles: [
			"####........xxxx..",
			"####........xxxx..",
			"..................",
			"..................",
			"..................",
			"..........xxxxxxxx",
			"xxxx......xxxxxxxx",
			"xxxx......xxxxxxxx",
		],
	},
	colossus: {
		tiles: [
			"..................",
			"..................",
			"..xxxxxx..xxxxxx..",
			"..xxxxxx..xxxxxx..",
			"..xxxxxx..xxxxxx..",
			"..................",
			"..................",
			"..................",
		],
	},
	mushroom: {
		tiles: [
			"..xxxx............",
			"..xxxx............",
			"..................",
			"..................",
			"..................",
			"............xxxx..",
			"####........xxxx..",
			"####........xxxx..",
		],
	},
	trunk: {
		tiles: [
			"..xxxxx.......####",
			"..xxxxx.......####",
			"..xxxxx...........",
			"..................",
			"..................",
			"..........xxxxxxxx",
			"..........xxxxxxxx",
			"..........xxxxxxxx",
		],
	},
	wreck: {
		tiles: [
			"...........xxxxxxx",
			"...........xxxxxxx",
			"...........xxxxxxx",
			"..................",
			"..................",
			"..................",
			"xxxxxxx...........",
			"xxxxxxx...........",
		],
		ground: [
			"..........~.......",
			".........~~.......",
			"........~~~.......",
			"......~~~~~~~~~...",
			".....~~~~~~~~~~~~.",
			"....~~~~~~~~~~~...",
			".......~~~~~......",
			"........~~........",
		],
	},
	bell: {
		tiles: [
			"xxxx..............",
			"xxxx..............",
			"..................",
			"..................",
			"..................",
			"...........xxxxx..",
			"...........xxxxx..",
			"...........xxxxx..",
		],
	},
	crucible: {
		tiles: [
			"..xxxxx...........",
			"..xxxxx...........",
			"..xxxxx...........",
			"..................",
			"..................",
			"..................",
			"............xxxxxx",
			"............xxxxxx",
		],
	},
	fountain: {
		tiles: [
			"...........xxxxx..",
			"...........xxxxx..",
			"...........xxxxx..",
			"..................",
			"..................",
			"..................",
			"xxxx............##",
			"xxxx............##",
		],
		ground: [
			"..................",
			"..................",
			"..........i.......",
			".........iiiiiiii.",
			".......iiiiiiiii..",
			".....iiiiiiiiii...",
			"......iiiii.......",
			"..................",
		],
	},
};

/** The rooms each style can have, the ones its places would have been left with. */
export const HANDMADE_OF: Readonly<Record<StyleId, ReadonlyArray<HandmadeId>>> = {
	caves: ["colossus"],
	burrow: ["colossus", "mushroom"],
	catacombs: ["colossus", "bell"],
	mine: ["train"],
	labyrinth: ["colossus"],
	forest: ["mushroom", "trunk"],
	garden: ["trunk", "mushroom"],
	marsh: ["mushroom", "trunk"],
	aerie: ["trunk"],
	loom: ["mushroom", "trunk"],
	ruins: ["bell", "colossus"],
	swamp: ["wreck"],
	temple: ["bell"],
	serpents: ["colossus", "bell"],
	reef: ["wreck"],
	forge: ["crucible"],
	fortress: ["crucible", "bell"],
	rivers: ["crucible"],
	gate: ["crucible"],
	bronze: ["crucible", "colossus"],
	frozen: ["fountain"],
	castle: ["fountain", "bell"],
	crypt: ["fountain", "colossus"],
	mountain: ["colossus"],
	lair: ["colossus"],
	dragons: ["colossus"],
};

/** The stratum whose rule each ground of a plan belongs to, without which it is common floor. */
const RULE_OF: Readonly<Record<string, StratumId>> = { "~": "ruins", i: "frozen" };

/** Whether a room can give its place: a common one of a single screen, where the seed left no more than a chest. */
function isPlainFight(room: WorldRoom): boolean {
	let { fixtures, id, world } = room;
	let { across, down } = spanOf(room);
	return (
		id !== 0 &&
		world.kind === "combat" &&
		across * down === 1 &&
		world.fixtures.length === 0 &&
		fixtures.every(({ kind }) => kind === "chest")
	);
}

/** The room of a floor that gives its place to one made by hand, and which one, or null on most floors. */
export function chooseHandmade(
	rooms: ReadonlyArray<WorldRoom>,
	style: StyleId,
	random: SeededRandom,
): { id: number; plan: HandmadeId } | null {
	if (!random.bool(HANDMADE.chance)) return null;
	let able = rooms.filter(isPlainFight);
	if (able.length === 0) return null;
	return { id: random.pick(able).id, plan: random.pick(HANDMADE_OF[style]) };
}

/** The tiles of a room made by hand with its doors open. */
export function tilesOfPlan(plan: HandmadeId, doors: Room["doors"]): string[] {
	return buildTiles(HANDMADE_PLANS[plan].tiles, doors);
}

/** The ground of a room made by hand, as large as the room, with only what its floor can have. */
function groundOfPlan(
	plan: HandmadeId,
	tiles: ReadonlyArray<string>,
	rules: ReadonlyArray<StratumId>,
): string[] {
	let { ground } = HANDMADE_PLANS[plan];
	return tiles.map((line, row) =>
		Array.from(line, (tile, column) => {
			let sign = ground?.[row - 3]?.[column - 1] ?? ".";
			let rule = RULE_OF[sign];
			return tile === "." && rule !== undefined && rules.includes(rule) ? sign : ".";
		}).join(""),
	);
}

/**
 * A common room turned into one made by hand: its doors, its place and whether it shuts are the ones it had, and a
 * chest is asked for where it was.
 */
export function rebuildAs(room: WorldRoom, plan: HandmadeId): WorldRoom {
	let tiles = tilesOfPlan(plan, room.doors);
	return {
		...room,
		tiles,
		fixtures: room.fixtures.map((fixture) => ({ ...fixture })),
		world: {
			...room.world,
			ground: groundOfPlan(plan, tiles, room.world.rules),
			slits: [],
			veins: [],
			adorned: true,
			handmade: plan,
		},
	};
}
