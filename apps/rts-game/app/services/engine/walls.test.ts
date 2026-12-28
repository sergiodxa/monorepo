/**
 * Plays walls, gates and the buildings with rules of their own: laying lines, who a gate lets by, getting
 * through a wall, standing on a shore, trading, and winning with a wonder.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { MEDIEVAL } from "~/app/services/packs/medieval";
import { Arena } from "~/app/test/arena";

import { CONQUEST } from "./extensions/conquest";
import { isStanding, lookOf } from "./extensions/structure";
import { Match } from "./match";
import { ONE, tileOf } from "./math";

/** Gives a side enough of everything, and the ages that open every building. */
function enrich(arena: Arena, player = 1): void {
	let side = arena.world.players[player]!;
	side.stock = { food: 5000, wood: 5000, gold: 5000, stone: 5000 };
	side.technologies.push("feudal-age", "castle-age");
	arena.world.refreshTypes(side);
}

/** What a side has of a type. */
function all(arena: Arena, type: string, owner = 1) {
	return [...arena.world.entities.values()].filter((one) => {
		return one.type === type && one.owner === owner;
	});
}

/** Closes the map from side to side along a row, but for the tiles of a gate at a column. */
function wallOff(arena: Arena, row: number, gateAt: number, owner = 1) {
	for (let x = 0; x < 48; x++) {
		if (x < gateAt || x > gateAt + 2) arena.building("wall", owner, x, row);
	}
	return arena.building("gate", owner, gateAt, row);
}

describe("walls", () => {
	test("a line is laid around a corner, paid by the piece, and finished by its builders", () => {
		let arena = new Arena(MEDIEVAL, ["britons"]);
		let units = all(arena, "villager").map(({ id }) => id);
		arena.building("tree", 0, 13, 32);
		let line = { left: 11, top: 32, toLeft: 15, toTop: 34 };
		arena.match.give(1, { kind: "build", units, type: "palisade", ...line });
		arena.match.step();
		let pieces = all(arena, "palisade");
		expect(pieces.map(({ x, y }) => `${tileOf(x)},${tileOf(y)}`)).toEqual([
			"11,32",
			"12,32",
			"14,32",
			"15,32",
			"15,33",
			"15,34",
		]);
		expect(arena.world.players[1]!.stock["wood"]).toBe(250 - 6 * 4);
		arena.until(() => pieces.every((piece) => isStanding(piece)));
	});

	test("a line ends where the resources do, and says what is short", () => {
		let arena = new Arena(MEDIEVAL, ["britons"]);
		arena.world.players[1]!.stock["wood"] = 10;
		arena.world.takeHappenings();
		let units = [all(arena, "villager")[0]!.id];
		let line = { left: 11, top: 32, toLeft: 16, toTop: 32 };
		arena.match.give(1, { kind: "build", units, type: "palisade", ...line });
		arena.match.step();
		expect(all(arena, "palisade")).toHaveLength(2);
		let refusals = arena.world.takeHappenings().filter(({ kind }) => kind === "refused");
		expect(refusals.map(({ detail, subject }) => [subject, detail])).toEqual([["lacks", "wood"]]);
	});

	test("each piece looks by its neighbours, and again when one falls", () => {
		let arena = new Arena(MEDIEVAL, ["britons", "franks"]);
		let corner = arena.building("wall", 1, 20, 20);
		let right = arena.building("wall", 1, 21, 20);
		arena.building("palisade", 1, 20, 21);
		arena.building("wall", 2, 19, 20);
		expect(lookOf(arena.world, corner)).toBe("wall-3");
		expect(lookOf(arena.world, right)).toBe("wall-4");
		arena.world.remove(right);
		expect(lookOf(arena.world, corner)).toBe("wall-2");
	});

	test("a gate goes over the wall it is placed on", () => {
		let arena = new Arena(MEDIEVAL, ["britons"]);
		enrich(arena);
		for (let y = 30; y < 36; y++) arena.building("wall", 1, 14, y);
		let units = [all(arena, "villager")[0]!.id];
		let spot = { left: 14, top: 31, isTurned: true };
		arena.match.give(1, { kind: "build", units, type: "gate", ...spot });
		arena.match.step();
		let [gate] = all(arena, "gate");
		expect(all(arena, "wall")).toHaveLength(3);
		expect(lookOf(arena.world, gate!)).toBe("gate-y");
		arena.until(() => isStanding(gate!));
	});
});

describe("gates", () => {
	test("a gate lets its own side by and stops the other", () => {
		let arena = new Arena(MEDIEVAL, ["britons", "franks"]);
		wallOff(arena, 24, 20);
		let own = arena.unit("spearman", 1, 21, 28);
		let foe = arena.unit("villager", 2, 24, 28);
		let place = { x: 21 * ONE, y: 18 * ONE };
		arena.match.give(1, { kind: "move", units: [own.id], ...place });
		arena.match.give(2, { kind: "move", units: [foe.id], ...place });
		arena.wait(20);
		expect(tileOf(own.y)).toBeLessThan(20);
		expect(tileOf(foe.y)).toBeGreaterThan(24);
	});

	test("it opens for who is near, and a copy of the match goes on the same", () => {
		let arena = new Arena(MEDIEVAL, ["britons", "franks"]);
		let gate = wallOff(arena, 24, 20);
		expect(lookOf(arena.world, gate)).toBe("gate-x");
		let own = arena.unit("spearman", 1, 21, 28);
		arena.match.give(1, { kind: "move", units: [own.id], x: 21 * ONE, y: 18 * ONE });
		arena.until(() => lookOf(arena.world, gate) === "gate-x-open");
		let copy = Match.restore(arena.world.pack, arena.match.snapshot());
		for (let tick = 0; tick < 200; tick++) {
			arena.match.step();
			copy.step();
		}
		expect(copy.hash()).toBe(arena.match.hash());
		expect(tileOf(own.y)).toBeLessThan(20);
		expect(lookOf(arena.world, gate)).toBe("gate-x");
	});

	test("an army breaks through the wall between it and its enemy", () => {
		let arena = new Arena(MEDIEVAL, ["britons", "franks"]);
		wallOff(arena, 24, 40);
		let house = arena.building("house", 1, 20, 28);
		let ids = [18, 19, 20, 21, 22].map((x) => arena.unit("ram", 2, x, 19).id);
		arena.match.give(2, { kind: "march", units: ids, x: house.x, y: house.y });
		arena.until(() => !arena.world.entities.has(house.id), 120);
		expect(all(arena, "wall").length).toBeGreaterThan(38);
	});
});

describe("buildings with rules of their own", () => {
	test("a dock needs both water and ground", () => {
		let arena = new Arena(MEDIEVAL, ["britons"]);
		let { grid } = arena.world;
		let water = Object.keys(MEDIEVAL.terrains).indexOf("water");
		let pond = { left: 14, top: 32, width: 6, height: 6 };
		for (let tile of grid.tilesOf(pond)) grid.terrain[tile] = water;
		grid.mark(0, pond, 0);
		let [builder] = all(arena, "villager");
		let ask = (left: number, top: number) => {
			arena.match.give(1, { kind: "build", units: [builder!.id], type: "dock", left, top });
			arena.match.step();
			return all(arena, "dock").length;
		};
		expect(ask(10, 30)).toBe(0);
		expect(ask(15, 33)).toBe(0);
		expect(ask(12, 33)).toBe(1);
	});

	test("a market pays less each time for the same thing", () => {
		let arena = new Arena(MEDIEVAL, ["britons"]);
		let market = arena.building("market", 1, 16, 30);
		let { stock } = arena.world.players[1]!;
		let sale = { kind: "exchange", building: market.id, resource: "wood", isBuying: false };
		arena.match.give(1, sale);
		arena.match.step();
		expect([stock["wood"], stock["gold"]]).toEqual([150, 170]);
		arena.match.give(1, sale);
		arena.match.step();
		expect([stock["wood"], stock["gold"]]).toEqual([50, 238]);
		arena.match.give(1, sale);
		arena.match.give(1, { ...sale, isBuying: true });
		arena.match.step();
		expect([stock["wood"], stock["gold"]]).toEqual([150, 116]);
	});

	test("a wonder wins once it has stood long enough", () => {
		let arena = new Arena(MEDIEVAL, ["britons", "franks"]);
		let first = arena.building("wonder", 1, 20, 20);
		arena.wait(200);
		arena.world.remove(first);
		arena.building("wonder", 1, 20, 20);
		arena.wait(299);
		expect(CONQUEST.sharedOf(arena.world).winner).toBe(0);
		arena.wait(2);
		expect(CONQUEST.sharedOf(arena.world).winner).toBe(1);
	});
});
