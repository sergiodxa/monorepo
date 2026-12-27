/**
 * The rule of each stratum, from what a figure feels where it stands to how lightning runs through the
 * water, and the traps, which keep their time and hurt anybody.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createFoe } from "../foes/create";

import type { Ground, RoomWorld, StratumId, WorldRoom } from "./types";

import { SLITS, SPIKES } from "./balance";
import { conditionsAt, isHidden, PLAIN, poisonDrain, shockedWith, wade } from "./conditions";
import { buildTiles } from "./geometry";
import { OPEN } from "./interiors";
import { slitArrows, spikeHit, spikesAt } from "./traps";

/** A room of one stratum with the same ground on its left half, and a plain right half. */
function roomOf(
	rules: StratumId[],
	{ harshness = 1, sign = "." }: { harshness?: number; sign?: Ground } = {},
	more: Partial<RoomWorld> = {},
): WorldRoom {
	let tiles = buildTiles(OPEN, {});
	return {
		id: 0,
		at: { x: 0, y: 0 },
		tiles,
		doors: {},
		depth: 1,
		foes: [],
		fixtures: [],
		crystals: [],
		visited: true,
		world: {
			kind: "combat",
			stratum: rules[0]!,
			rules,
			style: rules[0]!,
			detail: null,
			harshness,
			ground: tiles.map(() => sign.repeat(10) + ".".repeat(10)),
			slits: [],
			fixtures: [],
			veins: [],
			shut: false,
			boss: null,
			guardian: null,
			buildings: [],
			...more,
		},
	};
}

/** A point on the left half, and one on the right. */
const LEFT = { x: 60, y: 100 };
const RIGHT = { x: 260, y: 100 };

describe("the rules", () => {
	test("caves: the light reaches less", () => {
		let { sight, ...rest } = conditionsAt(roomOf(["caves"]), LEFT);

		expect(sight).toBeCloseTo(0.45);
		expect({ ...rest, sight: 1 }).toEqual(PLAIN);
	});

	test("forest: spores poison whoever steps on them, and undergrowth hides", () => {
		let spores = roomOf(["forest"], { sign: "%" });

		expect(conditionsAt(spores, LEFT).poison).toBeGreaterThan(0);
		expect(conditionsAt(spores, RIGHT)).toEqual(PLAIN);
		expect(poisonDrain(spores)).toBe(26);
		expect(isHidden(roomOf(["forest"], { sign: '"' }), LEFT)).toBe(true);
		expect(isHidden(roomOf(["forest"], { sign: '"' }), RIGHT)).toBe(false);
	});

	test("ruins: water slows", () => {
		let pool = roomOf(["ruins"], { sign: "~" });

		expect(conditionsAt(pool, LEFT).speed).toBeCloseTo(0.55);
		expect(wade(pool, RIGHT)).toBe(1);
	});

	test("ruins: lightning reaches whoever stands in the same water, and nobody on dry ground", () => {
		let pool = roomOf(["ruins"], { sign: "~" });
		let hit = createFoe(1, "skeleton", LEFT);
		let near = createFoe(2, "skeleton", { x: 100, y: 110 });
		let dry = createFoe(3, "skeleton", { x: 165, y: 100 });
		let split = {
			...pool,
			world: { ...pool.world, ground: pool.world.ground.map(() => "~~~~~.~~~~") },
		};

		expect(shockedWith(pool, hit, [hit, near, dry])).toEqual([near]);
		expect(shockedWith(pool, dry, [hit, near, dry])).toEqual([]);
		expect(shockedWith(split, hit, [hit, near, dry])).toEqual([]);
	});

	test("forge: heavy armor makes every action cost more, and light armor does not", () => {
		let forge = roomOf(["forge"]);

		expect(conditionsAt(forge, LEFT, { isHeavy: true }).cost).toBeCloseTo(1.6);
		expect(conditionsAt(forge, LEFT)).toEqual(PLAIN);
	});

	test("frozen: stamina returns more slowly", () => {
		expect(conditionsAt(roomOf(["frozen"]), LEFT)).toEqual({ ...PLAIN, recovery: 0.5 });
	});

	test("the Abyss applies both of its rules at once", () => {
		let abyss = roomOf(["caves", "frozen"], { harshness: 1.25 });
		let { recovery, sight } = conditionsAt(abyss, LEFT);

		expect(sight).toBeCloseTo(0.3125);
		expect(recovery).toBeCloseTo(0.375);
	});

	test("the first floors barely feel them, and places at peace never do", () => {
		let first = roomOf(["caves"], { harshness: 0.04 });

		expect(conditionsAt(first, LEFT).sight).toBeGreaterThan(0.97);
		for (let kind of ["safe", "camp", "city"] as const) {
			expect(conditionsAt(roomOf(["caves", "frozen"], {}, { kind }), LEFT)).toEqual(PLAIN);
		}
	});

	test("a room without a world changes nothing", () => {
		let { world: _world, ...plain } = roomOf(["caves"]);

		expect(conditionsAt(plain, LEFT)).toEqual(PLAIN);
	});
});

describe("spikes", () => {
	let room = roomOf(["caves"], { sign: "^" });

	test("their points show before they rise, and then they go down again", () => {
		let states = [0, SPIKES.every - 1.2, SPIKES.every - 0.1, SPIKES.every].map((time) =>
			spikesAt(room, time),
		);

		expect(states).toEqual(["down", "warning", "up", "down"]);
	});

	test("they wound only while up and only on them, harder on deeper floors", () => {
		let time = SPIKES.every - 0.1;

		expect(spikeHit(room, LEFT, { floor: 1, time })?.power).toBe(SPIKES.power);
		expect(spikeHit(room, LEFT, { floor: 11, time })?.power).toBeGreaterThan(SPIKES.power);
		expect(spikeHit(room, RIGHT, { floor: 1, time })).toBeNull();
		expect(spikeHit(room, LEFT, { floor: 1, time: 0 })).toBeNull();
	});
});

describe("arrow slits", () => {
	let slits = [
		{ x: 20, y: 90, towards: 1, offset: 0 },
		{ x: 300, y: 150, towards: -1, offset: 1.1 },
	] as const;
	let room = roomOf(["caves"], {}, { slits: [...slits] });
	room.foes = [createFoe(1, "skeleton", RIGHT)];

	test("each shoots across the room once every turn, one after the other", () => {
		let shots: number[] = [];
		for (let step = 0; step < 60 * SLITS.every * 3; step++) {
			let arrows = slitArrows(room, { floor: 1, from: step / 60, to: (step + 1) / 60 });
			shots.push(...arrows.map(({ velocity }) => Math.sign(velocity.x)));
		}

		expect(shots.length).toBeGreaterThanOrEqual(5);
		for (let [index, side] of shots.entries()) expect(side).not.toBe(shots[index + 1]);
	});

	test("nothing shoots once the room is cleared", () => {
		expect(slitArrows({ ...room, foes: [] }, { floor: 1, from: 0, to: 10 })).toEqual([]);
	});
});
