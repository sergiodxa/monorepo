/**
 * Plays the rules through commands and ticks: gathering, building, training, fighting, and what only some
 * packs have. Each case puts what it needs on bare ground.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { FUTURE } from "~/app/services/packs/future";
import { MEDIEVAL } from "~/app/services/packs/medieval";
import { Arena } from "~/app/test/arena";

import { ATTACK } from "./extensions/attack";
import { HEALTH, lifeOf } from "./extensions/health";
import { populationOf } from "./extensions/population";
import { PRODUCE } from "./extensions/produce";
import { SHIELD } from "./extensions/shield";
import { isStanding } from "./extensions/structure";
import { ONE } from "./math";

/** The first thing of a type a side has. */
function find(arena: Arena, type: string, owner = 1) {
	return [...arena.world.entities.values()].find((one) => one.type === type && one.owner === owner);
}

describe("economy", () => {
	test("a worker gathers, brings it to the store and goes back", () => {
		let arena = new Arena(MEDIEVAL, ["britons"]);
		let center = find(arena, "town-center")!;
		let tree = arena.building("tree", 0, center.x / ONE + 4, center.y / ONE);
		let villager = find(arena, "villager")!;
		let before = arena.world.players[1]!.stock["wood"]!;
		arena.match.give(1, { kind: "target", units: [villager.id], target: tree.id });
		arena.until(() => arena.world.players[1]!.stock["wood"]! >= before + 20);
		expect(arena.world.players[1]!.stock["wood"]).toBe(before + 20);
	});

	test("a farm never ends, and takes one worker", () => {
		let arena = new Arena(MEDIEVAL, ["franks"]);
		let center = find(arena, "town-center")!;
		let farm = arena.building("farm", 1, center.x / ONE + 3, center.y / ONE);
		let units = [...arena.world.entities.values()].filter(({ type }) => type === "villager");
		let ids = units.slice(0, 2).map(({ id }) => id);
		arena.match.give(1, { kind: "target", units: ids, target: farm.id });
		let before = arena.world.players[1]!.stock["food"]!;
		arena.wait(60);
		expect(arena.world.players[1]!.stock["food"]).toBeGreaterThan(before + 20);
		expect(arena.world.entities.has(farm.id)).toBe(true);
		let working = units.filter(({ order }) => order !== null && order.kind !== "move");
		expect(working).toHaveLength(1);
	});
});

describe("building and training", () => {
	test("a house is paid at once, takes its time and gives room", () => {
		let arena = new Arena(MEDIEVAL, ["britons"]);
		let center = find(arena, "town-center")!;
		let villager = find(arena, "villager")!;
		let left = Math.floor(center.x / ONE) + 5;
		let top = Math.floor(center.y / ONE);
		arena.match.give(1, { kind: "build", units: [villager.id], type: "house", left, top });
		arena.match.step();
		let house = find(arena, "house")!;
		expect(arena.world.players[1]!.stock["wood"]).toBe(210);
		expect(isStanding(house)).toBe(false);
		expect(populationOf(arena.world, 1).room).toBe(10);
		arena.until(() => isStanding(house));
		expect(populationOf(arena.world, 1).room).toBe(20);
		expect(lifeOf(arena.world, house)).toBe(HEALTH.configOf(arena.world, house)!.max);
	});

	test("nothing is built over something else, nor without its requirements", () => {
		let arena = new Arena(MEDIEVAL, ["britons"]);
		let center = find(arena, "town-center")!;
		let villager = find(arena, "villager")!;
		let spot = { left: Math.floor(center.x / ONE), top: Math.floor(center.y / ONE) };
		arena.world.takeHappenings();
		arena.match.give(1, { kind: "build", units: [villager.id], type: "house", ...spot });
		arena.match.give(1, { kind: "build", units: [villager.id], type: "castle", ...spot });
		arena.match.step();
		let refused = arena.world.takeHappenings().filter(({ kind }) => kind === "refused");
		expect(refused.map(({ detail, subject }) => [subject, detail])).toEqual([
			["place", undefined],
			["needs", "castle-age"],
		]);
	});

	test("a building trains, sends units to its rally point and gives the price back", () => {
		let arena = new Arena(MEDIEVAL, ["britons"]);
		let center = find(arena, "town-center")!;
		let stock = arena.world.players[1]!.stock;
		let before = arena.world.entities.size;
		arena.match.give(1, { kind: "produce", building: center.id, id: "villager" });
		arena.match.give(1, { kind: "produce", building: center.id, id: "villager" });
		arena.match.give(1, { kind: "cancel", building: center.id, index: 1 });
		arena.match.step();
		expect(stock["food"]).toBe(150);
		arena.until(() => arena.world.entities.size > before);
		expect(PRODUCE.stateOf(center)!.queue).toHaveLength(0);
	});

	test("a technology changes the units that already exist", () => {
		let arena = new Arena(MEDIEVAL, ["britons"]);
		let center = find(arena, "town-center")!;
		let villager = find(arena, "villager")!;
		arena.match.give(1, { kind: "produce", building: center.id, id: "loom" });
		arena.until(() => arena.world.players[1]!.technologies.includes("loom"));
		expect(HEALTH.configOf(arena.world, villager)!.max).toBe(45);
	});
});

describe("factions", () => {
	test("each one changes its own units and leaves the others alone", () => {
		let { world } = new Arena(MEDIEVAL, ["britons", "franks", "mongols"]);
		let knights = [1, 2, 3].map((side) => world.players[side]!.types.get("knight")!);
		let lives = knights.map(({ capabilities }) => (capabilities["health"] as { max: number }).max);
		expect(lives).toEqual([105, 126, 105]);
		expect(world.pack.allows("mongols", "monk")).toBe(false);
		expect(world.pack.allows("franks", "longbowman")).toBe(false);
	});
});

describe("fighting", () => {
	test("a spearman beats a scout, by its bonus against cavalry", () => {
		let arena = new Arena(MEDIEVAL, ["britons", "franks"]);
		let spearman = arena.unit("spearman", 1, 24, 24);
		let scout = arena.unit("scout", 2, 26, 24);
		arena.until(() => !arena.world.entities.has(scout.id));
		expect(arena.world.entities.has(spearman.id)).toBe(true);
	});

	test("what flies is hit only by who can shoot up", () => {
		let arena = new Arena(FUTURE, ["league", "order"]);
		let tank = arena.unit("tank", 1, 24, 24);
		let trooper = arena.unit("trooper", 1, 30, 24);
		let plane = arena.unit("interceptor", 2, 25, 24);
		arena.wait(1);
		arena.match.give(1, { kind: "target", units: [tank.id, trooper.id], target: plane.id });
		arena.match.step();
		expect(tank.order?.kind).not.toBe("attack");
		expect(trooper.order?.kind).toBe("attack");
	});

	test("a shield takes the blows first and comes back in peace", () => {
		let arena = new Arena(FUTURE, ["order", "league"]);
		let adept = arena.unit("adept", 1, 24, 24);
		let trooper = arena.unit("trooper", 2, 26, 24);
		arena.until(() => SHIELD.stateOf(adept)!.spent > 0);
		expect(lifeOf(arena.world, adept)).toBe(HEALTH.configOf(arena.world, adept)!.max);
		arena.until(() => !arena.world.entities.has(trooper.id));
		arena.until(() => SHIELD.stateOf(adept)!.spent === 0);
	});

	test("a monk brings an enemy over, and heals its own", () => {
		let arena = new Arena(MEDIEVAL, ["britons", "franks"]);
		let monk = arena.unit("monk", 1, 24, 24);
		let knight = arena.unit("villager", 2, 27, 24);
		arena.match.give(1, { kind: "target", units: [monk.id], target: knight.id });
		arena.until(() => knight.owner === 1);
		HEALTH.stateOf(knight)!.wounds = 10;
		arena.until(() => HEALTH.stateOf(knight)!.wounds === 0);
	});

	test("a side without buildings nor builders is out, and the last one wins", () => {
		let arena = new Arena(MEDIEVAL, ["britons", "franks"]);
		let units = [...arena.world.entities.values()].filter(({ owner }) => owner === 2);
		arena.match.give(2, { kind: "remove", units: units.map(({ id }) => id) });
		arena.wait(2);
		expect(arena.world.shared["conquest"]).toEqual({ winner: 1 });
	});
});

describe("energy", () => {
	test("a turret shoots only near a reactor", () => {
		let arena = new Arena(FUTURE, ["league", "order"]);
		let turret = arena.building("turret", 1, 24, 24);
		let trooper = arena.unit("trooper", 2, 27, 24);
		arena.match.give(2, { kind: "stop", units: [trooper.id] });
		arena.wait(3);
		expect(ATTACK.stateOf(turret)!.struckAt).toBeLessThan(0);
		arena.building("reactor", 1, 21, 24);
		arena.until(() => ATTACK.stateOf(turret)!.struckAt > 0, 10);
	});
});
