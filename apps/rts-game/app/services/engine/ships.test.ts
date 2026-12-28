/**
 * Plays ships and the units with rules of their own: moving and fishing on water, going aboard and getting
 * off, trading, blowing up, setting up a machine, becoming a better soldier, and protecting a king.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { MEDIEVAL } from "~/app/services/packs/medieval";
import { Arena, packOf } from "~/app/test/arena";

import { ATTACK } from "./extensions/attack";
import { CARRY } from "./extensions/carry";
import { CONQUEST } from "./extensions/conquest";
import { populationOf } from "./extensions/population";
import { lookOf } from "./extensions/structure";
import { Match } from "./match";
import { ONE, tileOf } from "./math";

/** The kind of ground of the medieval game that ships cross. */
const WATER = Object.keys(MEDIEVAL.terrains).indexOf("water");

/** Gives a side enough of everything, and what it learned. */
function enrich(arena: Arena, technologies: string[] = [], player = 1): void {
	let side = arena.world.players[player]!;
	side.stock = { food: 5000, wood: 5000, gold: 5000, stone: 5000 };
	side.technologies.push(...technologies);
	arena.world.refreshTypes(side);
}

/** Floods a strip of the map from side to side, which cuts it in two. */
function flood(arena: Arena, top: number, height: number): void {
	let { grid } = arena.world;
	let strip = { left: 0, top, width: grid.width, height };
	for (let tile of grid.tilesOf(strip)) grid.terrain[tile] = WATER;
	grid.mark(0, strip, 0);
}

/** What a side has of a type. */
function all(arena: Arena, type: string, owner = 1) {
	return [...arena.world.entities.values()].filter((one) => {
		return one.type === type && one.owner === owner;
	});
}

describe("ships", () => {
	test("a dock puts its ships on the water, and they stay on it", () => {
		let arena = new Arena(MEDIEVAL, ["britons"]);
		enrich(arena, ["feudal-age"]);
		flood(arena, 20, 6);
		let dock = arena.building("dock", 1, 10, 18);
		arena.match.give(1, { kind: "produce", building: dock.id, id: "galley" });
		arena.until(() => all(arena, "galley").length === 1);
		let [ship] = all(arena, "galley");
		arena.match.give(1, { kind: "move", units: [ship!.id], x: 30 * ONE, y: 34 * ONE });
		arena.match.step();
		arena.until(() => {
			let y = tileOf(ship!.y);
			expect(y >= 20 && y < 26).toBe(true);
			return ship!.order === null;
		});
		expect([tileOf(ship!.x), tileOf(ship!.y)]).toEqual([30, 25]);
	});

	test("a fishing ship brings its catch to a dock, not to a store it cannot get to", () => {
		let arena = new Arena(MEDIEVAL, ["britons"]);
		flood(arena, 20, 6);
		arena.building("dock", 1, 10, 18);
		arena.building("mill", 1, 21, 27);
		let fish = arena.building("fish", 0, 20, 24);
		let ship = arena.unit("fishing-ship", 1, 16, 23);
		let before = arena.world.players[1]!.stock["food"]!;
		arena.match.give(1, { kind: "target", units: [ship.id], target: fish.id });
		arena.until(() => arena.world.players[1]!.stock["food"]! >= before + 30, 90);
	});
});

describe("going aboard", () => {
	test("a ship takes soldiers across, who count while they are aboard", () => {
		let arena = new Arena(MEDIEVAL, ["britons"]);
		flood(arena, 20, 6);
		let ship = arena.unit("transport-ship", 1, 20, 22);
		let men = [14, 15, 16].map((x) => arena.unit("swordsman", 1, x, 29));
		let units = men.map(({ id }) => id);
		let { used } = populationOf(arena.world, 1);
		arena.match.give(1, { kind: "target", units, target: ship.id });
		arena.until(() => CARRY.stateOf(ship)!.held.length === 3);
		expect(units.some((id) => arena.world.entities.has(id))).toBe(false);
		expect(populationOf(arena.world, 1).used).toBe(used);
		let copy = Match.restore(arena.world.pack, arena.match.snapshot());
		expect(copy.hash()).toBe(arena.match.hash());
		arena.match.give(1, { kind: "unload", units: [ship.id], x: 24 * ONE, y: 12 * ONE });
		arena.until(() => units.every((id) => arena.world.entities.has(id)));
		expect(men.every(({ y }) => tileOf(y) < 20)).toBe(true);
	});

	test("those aboard go down with their ship", () => {
		let arena = new Arena(MEDIEVAL, ["britons"]);
		flood(arena, 20, 6);
		let ship = arena.unit("transport-ship", 1, 20, 24);
		let man = arena.unit("swordsman", 1, 20, 26);
		let { used } = populationOf(arena.world, 1);
		arena.match.give(1, { kind: "target", units: [man.id], target: ship.id });
		arena.until(() => CARRY.stateOf(ship)!.held.length === 1);
		arena.world.remove(ship);
		expect(arena.world.entities.has(man.id)).toBe(false);
		expect(populationOf(arena.world, 1).used).toBe(used - 2);
	});

	test("a siege tower leaves its men on the other side of a wall", () => {
		let arena = new Arena(MEDIEVAL, ["britons", "franks"]);
		for (let x = 0; x < 48; x++) arena.building("wall", 2, x, 20);
		let tower = arena.unit("siege-tower", 1, 20, 24);
		let man = arena.unit("swordsman", 1, 22, 24);
		arena.match.give(1, { kind: "target", units: [man.id], target: tower.id });
		arena.until(() => CARRY.stateOf(tower)!.held.length === 1);
		arena.match.give(1, { kind: "unload", units: [tower.id], x: 20 * ONE, y: 16 * ONE });
		arena.until(() => arena.world.entities.has(man.id));
		expect(tileOf(man.y)).toBeLessThan(20);
		expect(tileOf(tower.y)).toBeGreaterThan(20);
	});
});

test("a cart brings four times as much from twice as far", () => {
	let gains = [10, 20].map((far) => {
		let arena = new Arena(MEDIEVAL, ["britons"]);
		arena.building("market", 1, 14, 20);
		let partner = arena.building("market", 1, 14 + far, 20);
		let cart = arena.unit("trade-cart", 1, 14, 25);
		let { stock } = arena.world.players[1]!;
		let before = stock["gold"]!;
		arena.match.give(1, { kind: "target", units: [cart.id], target: partner.id });
		arena.until(() => stock["gold"]! > before, 90);
		return stock["gold"]! - before;
	});
	expect(gains).toEqual([4, 16]);
});

test("a petard goes off with its blow and opens a wall", () => {
	let arena = new Arena(MEDIEVAL, ["britons", "franks"]);
	let palisade = arena.building("palisade", 2, 24, 20);
	let own = arena.building("palisade", 1, 24, 22);
	let petard = arena.unit("petard", 1, 22, 21);
	arena.wait(1);
	arena.match.give(1, { kind: "target", units: [petard.id], target: palisade.id });
	arena.until(() => !arena.world.entities.has(palisade.id));
	expect(arena.world.entities.has(petard.id)).toBe(false);
	expect(arena.world.entities.has(own.id)).toBe(true);
});

test("a trebuchet is set up before it shoots and packed before it moves", () => {
	let arena = new Arena(MEDIEVAL, ["britons", "franks"]);
	let house = arena.building("house", 2, 24, 12);
	arena.unit("scout", 1, 24, 16);
	let trebuchet = arena.unit("trebuchet", 1, 24, 22);
	expect(lookOf(arena.world, trebuchet)).toBe("trebuchet-packed");
	arena.wait(1);
	arena.match.give(1, { kind: "target", units: [trebuchet.id], target: house.id });
	arena.wait(3);
	expect(ATTACK.stateOf(trebuchet)!.struckAt).toBeLessThan(0);
	arena.until(() => ATTACK.stateOf(trebuchet)!.struckAt > 0, 20);
	expect(lookOf(arena.world, trebuchet)).toBe("trebuchet");
	let { x, y } = trebuchet;
	arena.match.give(1, { kind: "move", units: [trebuchet.id], x, y: y + 6 * ONE });
	arena.wait(3);
	expect(trebuchet.y).toBe(y);
	arena.until(() => trebuchet.y > y + 4 * ONE);
});

test("a technology turns the soldiers a side has into better ones, and the ones being trained", () => {
	let arena = new Arena(MEDIEVAL, ["britons"]);
	enrich(arena, ["feudal-age"]);
	let [one, other] = [arena.building("barracks", 1, 20, 20), arena.building("barracks", 1, 26, 20)];
	let man = arena.unit("militia", 1, 20, 26);
	arena.match.give(1, { kind: "produce", building: one.id, id: "swordsman" });
	arena.match.step();
	expect(arena.world.players[1]!.stock["food"]).toBe(5000);
	arena.match.give(1, { kind: "produce", building: one.id, id: "swordsmen" });
	arena.wait(20);
	arena.match.give(1, { kind: "produce", building: other.id, id: "militia" });
	arena.wait(14);
	expect(man.type).toBe("swordsman");
	expect(all(arena, "militia")).toHaveLength(0);
	expect(all(arena, "swordsman")).toHaveLength(2);
});

test("a side falls with its king when that is how they play", () => {
	let match = Match.create(packOf(MEDIEVAL), {
		seed: "kings",
		size: 48,
		mode: "regicide",
		players: ["britons", "franks"].map((faction) => ({ faction, computer: null })),
	});
	let kings = [...match.world.entities.values()].filter(({ type }) => type === "king");
	expect(kings.map(({ owner }) => owner)).toEqual([1, 2]);
	match.give(1, { kind: "remove", units: [kings[0]!.id] });
	for (let tick = 0; tick < 21; tick++) match.step();
	expect(CONQUEST.sharedOf(match.world).winner).toBe(2);
});

test.each(["lake", "island"])("%s has a sea for ships, and a way on foot", (map) => {
	for (let size of [56, 72, 96]) {
		let match = Match.create(packOf(MEDIEVAL), {
			seed: `sea-${size}`,
			size,
			map,
			players: ["britons", "franks", "mongols", "britons"].map((faction) => {
				return { faction, computer: null };
			}),
		});
		let { entities, grid } = match.world;
		let at = map === "lake" ? size / 2 : 0;
		expect(grid.sizeAt({ layer: "water", side: 0 }, at, at)).toBeGreaterThan(size * 4);
		let centers = [...entities.values()].filter(({ type }) => type === "villager");
		let regions = centers.map(({ x, y }) => {
			return grid.regionAt({ layer: "ground", side: 0 }, tileOf(x), tileOf(y));
		});
		expect(new Set(regions).size).toBe(1);
		let shoals = [...entities.values()].filter(({ type }) => type === "fish");
		expect(shoals.length).toBeGreaterThan(3);
	}
});

test("a computer with a market sells what it has too much of once its gold runs out", () => {
	let match = Match.create(packOf(MEDIEVAL), {
		seed: "poor",
		size: 48,
		players: ["britons", "franks"].map((faction) => ({ faction, computer: "normal" as const })),
	});
	let side = match.world.players[1]!;
	side.stock = { food: 2000, wood: 100, gold: 0, stone: 100 };
	match.world.create("market", 1, 24 * ONE, 24 * ONE);
	for (let tick = 0; tick < 200; tick++) match.step();
	expect(side.stock["gold"]).toBeGreaterThan(100);
});
