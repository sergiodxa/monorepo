/**
 * What a tool would do before it does it, played against the rules of the game themselves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { PIECE_COST, SPECIES } from "~/app/services/game/balance";
import { Simulation } from "~/app/services/game/simulation";

import {
	CATEGORIES,
	categoryOf,
	FAVORITE_KEYS,
	FIXED,
	lineOf,
	optionsOf,
	orderOf,
	planOf,
	ROW_KEYS,
} from "./tools";

describe("lineOf", () => {
	test("goes along the longer side first, a tile at a time", () => {
		expect(lineOf({ x: 1, y: 1 }, { x: 3, y: 2 })).toEqual([
			{ x: 1, y: 1 },
			{ x: 2, y: 1 },
			{ x: 3, y: 1 },
			{ x: 3, y: 2 },
		]);
	});

	test("is one tile when it does not move", () => {
		expect(lineOf({ x: 4, y: 4 }, { x: 4, y: 4 })).toEqual([{ x: 4, y: 4 }]);
	});
});

describe("planOf", () => {
	test("digs the whole way from the entrance to the core", () => {
		let simulation = new Simulation("plan");
		let { core, entrance } = simulation.world;
		let plan = planOf(simulation, "dig", lineOf(entrance, core));
		expect(plan.refusal).toBeNull();
		let fresh = plan.tiles.filter(({ isDone }) => !isDone);
		expect(plan.cost).toBe(fresh.length * simulation.cost({ do: "dig", x: 1, y: entrance.y }));
		for (let { x, y } of fresh) expect(simulation.order({ do: "dig", x, y })).toBeNull();
		expect(simulation.world.open).toBe(true);
	});

	test("digs toward an open tile when the line begins in the rock", () => {
		let simulation = new Simulation("plan");
		let { x, y } = simulation.world.entrance;
		let plan = planOf(simulation, "dig", lineOf({ x: x + 5, y }, { x, y }));
		expect(plan.refusal).toBeNull();
		expect(plan.tiles[0]).toMatchObject({ x, y, isDone: true });
	});

	test("refuses rock that touches nothing open", () => {
		let simulation = new Simulation("plan");
		let plan = planOf(simulation, "dig", lineOf({ x: 8, y: 2 }, { x: 9, y: 2 }));
		expect(plan.refusal).toBe("not-joined");
	});

	test("runs out of éter along the line", () => {
		let rules = { world: { ether: 2 }, check: () => null, cost: () => 1 };
		let plan = planOf(rules, "dig", lineOf({ x: 0, y: 0 }, { x: 3, y: 0 }));
		expect(plan.tiles.map(({ refusal }) => refusal)).toEqual([null, null, "too-dear", "too-dear"]);
		expect(plan.cost).toBe(2);
	});

	test("says why a single tile is refused", () => {
		let simulation = new Simulation("plan");
		expect(planOf(simulation, "dig", [simulation.world.entrance]).refusal).toBe("not-rock");
		expect(planOf(simulation, "chest", [{ x: 5, y: 5 }]).refusal).toBe("not-floor");
	});
});

describe("the bar", () => {
	test("has a key for each button, apart from the ones that move the view or follow a group", () => {
		let keys = [...Object.values(FIXED), ...Object.values(ROW_KEYS), ...FAVORITE_KEYS];
		expect(new Set(keys).size).toBe(keys.length);
		for (let key of "WASDB") expect(keys).not.toContain(key);
	});

	test("offers everything of the catalogs, each in one row, the cheapest first", () => {
		expect(optionsOf("traps")).toEqual(["sticky", "spikes"]);
		expect(optionsOf("rooms")).toEqual(["chest", "nest"]);
		expect(optionsOf("monsters")).toEqual(["goblin", "skeleton", "troll"]);
		let all = CATEGORIES.flatMap(optionsOf);
		let catalog = [...Object.keys(PIECE_COST), ...Object.keys(SPECIES)];
		expect(all.toSorted()).toEqual(catalog.toSorted());
	});

	test("knows the row of what is in the hand", () => {
		expect(categoryOf("dig")).toBeNull();
		expect(categoryOf("spikes")).toBe("traps");
		expect(categoryOf("nest")).toBe("rooms");
		expect(categoryOf("troll")).toBe("monsters");
	});

	test("gives an order for each tool", () => {
		let at = { x: 1, y: 2 };
		expect(orderOf("remove", at)).toEqual({ do: "remove", ...at });
		expect(orderOf("troll", at)).toEqual({ do: "summon", species: "troll", ...at });
		expect(orderOf("sticky", at)).toEqual({ do: "place", piece: "sticky", ...at });
	});
});
