/**
 * The orders of the player: digging, the way that never closes, pieces, summons, belongings and their price.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { CORRIDOR, Lab } from "~/app/test/simulation";

import type { Order } from "./types";

import { CHEST, CORE, PIECE_COST, SPECIES } from "./balance";

/** Digs the corridor to the core by orders alone. */
function openWay(lab: Lab): void {
	for (let x = 1; x < lab.world.core.x; x++) lab.must({ do: "dig", x, y: 12 });
}

describe("digging", () => {
	test("spreads from what is dug, and costs éter", () => {
		let lab = new Lab("dig");
		expect(lab.order({ do: "dig", x: 5, y: 5 })).toBe("not-joined");
		expect(lab.order({ do: "dig", x: 0, y: 12 })).toBe("not-rock");
		expect(lab.order({ do: "dig", x: 24, y: 12 })).toBe("outside");
		expect(lab.order({ do: "dig", x: 1.5, y: 12 })).toBe("outside");
		expect(lab.order({ do: "dig", x: 1, y: 12 })).toBeNull();
		expect(lab.order({ do: "dig", x: 17, y: 12 })).toBeNull();
		expect(lab.world.ether).toBe(CORE.start - 2);
	});

	test("opens the dungeon once the way to the core is dug", () => {
		let lab = new Lab("open");
		openWay(lab);
		expect(lab.world.open).toBe(true);
		expect(lab.takeEvents()).toEqual([{ type: "opened" }]);
	});

	test("the open way never closes, but a second one can be filled", () => {
		let lab = new Lab("close");
		openWay(lab);
		let fill: Order = { do: "fill", x: 5, y: 12 };
		expect(lab.order(fill)).toBe("blocks-the-way");
		expect(lab.order({ do: "place", piece: "chest", x: 5, y: 12 })).toBe("blocks-the-way");
		expect(lab.order({ do: "place", piece: "nest", x: 5, y: 12 })).toBe("blocks-the-way");
		for (let x of [4, 5, 6]) lab.must({ do: "dig", x, y: 13 });
		expect(lab.order(fill)).toBeNull();
		expect(lab.tile(5, 12).ground).toBe("rock");
		expect(lab.order({ do: "fill", x: 5, y: 13 })).toBe("blocks-the-way");
	});

	test("cannot shut anybody in", () => {
		let lab = new Lab("shut");
		lab.draw(12, [CORRIDOR, "     .", "     .", "     g"]);
		expect(lab.order({ do: "fill", x: 5, y: 13 })).toBe("blocks-the-way");
	});
});

describe("pieces", () => {
	test("take a free dug tile and are paid for", () => {
		let lab = new Lab("place");
		openWay(lab);
		let before = lab.world.ether;
		expect(lab.order({ do: "place", piece: "spikes", x: 3, y: 12 })).toBeNull();
		expect(lab.world.ether).toBe(before - PIECE_COST.spikes);
		expect(lab.order({ do: "place", piece: "sticky", x: 3, y: 12 })).toBe("occupied");
		expect(lab.order({ do: "place", piece: "sticky", x: 3, y: 11 })).toBe("not-floor");
		expect(lab.order({ do: "place", piece: "sticky", x: 18, y: 12 })).toBe("occupied");
		expect(lab.order({ do: "fill", x: 3, y: 12 })).toBe("occupied");
	});

	test("give back part of their éter, and an emptied chest gives less", () => {
		let lab = new Lab("remove");
		lab.draw(12, [CORRIDOR, "   C ^"]);
		expect(lab.cost({ do: "remove", x: 5, y: 13 })).toBe(-4);
		expect(lab.cost({ do: "remove", x: 3, y: 13 })).toBe(-7);
		let chest = lab.tile(3, 13).piece;
		if (chest) chest.gold = 0;
		expect(lab.cost({ do: "remove", x: 3, y: 13 })).toBe(0);
		let before = lab.world.ether;
		expect(lab.order({ do: "remove", x: 5, y: 13 })).toBeNull();
		expect(lab.world.ether).toBe(before + 4);
		expect(lab.order({ do: "remove", x: 5, y: 13 })).toBe("nothing-there");
	});

	test("a chest and a nest measure the room around them, and a corridor is no room", () => {
		let lab = new Lab("space");
		lab.draw(12, [CORRIDOR, "  .   ...", "  C   .N.", "      ..."]);
		expect(lab.tile(2, 14).piece).toMatchObject({ gold: CHEST.gold, space: 1 });
		expect(lab.tile(7, 14).piece?.space).toBeGreaterThanOrEqual(8);
		let before = lab.tile(7, 14).piece?.space ?? 0;
		lab.must({ do: "dig", x: 9, y: 14 });
		lab.must({ do: "dig", x: 9, y: 13 });
		expect(lab.tile(7, 14).piece?.space).toBeGreaterThan(before);
	});

	test("rooms joined by the corridor are measured apart", () => {
		let lab = new Lab("apart");
		lab.draw(10, [
			"  ...",
			"  .C.",
			CORRIDOR,
			"       ....",
			"       .N..",
			"       ....",
			"       ....",
		]);
		expect(lab.tile(3, 11).piece?.space).toBeLessThanOrEqual(10);
		expect(lab.tile(8, 14).piece?.space).toBeLessThanOrEqual(20);
	});

	test("two nests in one room share it", () => {
		let lab = new Lab("shared");
		lab.draw(16, ["......", ".N..N.", "......", "......"]);
		let sizes = [1, 4].map((x) => lab.tile(x, 17).piece?.space ?? 0);
		expect(sizes).toEqual([11, 11]);
	});
});

describe("paying", () => {
	test("an order that cannot be paid changes nothing", () => {
		let lab = new Lab("dear");
		openWay(lab);
		lab.inside.world.ether = SPECIES.troll.cost - 1;
		let troll: Order = { do: "summon", species: "troll", x: 9, y: 12 };
		expect(lab.check(troll)).toBe("too-dear");
		expect(lab.order(troll)).toBe("too-dear");
		expect(lab.world.monsters).toHaveLength(0);
		lab.inside.world.ether = SPECIES.troll.cost;
		expect(lab.order(troll)).toBeNull();
		expect(lab.world.ether).toBe(0);
		expect(lab.order({ do: "dig", x: 9, y: 13 })).toBe("too-dear");
	});

	test("a check answers what the order would, and changes nothing", () => {
		let lab = new Lab("check");
		lab.draw(12, [CORRIDOR, "  C^g."]);
		lab.takeEvents();
		let kinds: Array<(x: number, y: number) => Order> = [
			(x, y) => ({ do: "dig", x, y }),
			(x, y) => ({ do: "fill", x, y }),
			(x, y) => ({ do: "place", piece: "nest", x, y }),
			(x, y) => ({ do: "remove", x, y }),
			(x, y) => ({ do: "summon", species: "goblin", x, y }),
		];
		for (let y of [11, 12, 13, 14]) {
			for (let x = 0; x < 8; x++) {
				for (let kind of kinds) {
					let before = JSON.stringify(lab.world);
					let answer = lab.check(kind(x, y));
					expect(JSON.stringify(lab.world)).toBe(before);
					expect(lab.order(kind(x, y))).toBe(answer);
				}
			}
		}
	});

	test("the world is one live object", () => {
		let lab = new Lab("live");
		let { world } = lab;
		openWay(lab);
		lab.play(1);
		expect(lab.world).toBe(world);
		expect(world.step).toBe(60);
	});
});

describe("belongings", () => {
	/** A dungeon where somebody has just died on the way. */
	function withBelongings(plan: string[]): Lab {
		let lab = new Lab("left");
		lab.draw(12, plan);
		lab.let("warrior");
		let [visitor] = lab.inside.world.adventurers;
		if (visitor) visitor.gold = 17;
		lab.doom();
		lab.next("slain");
		return lab;
	}

	test("the dead leave their gear and their gold, which can go to a chest", () => {
		let lab = withBelongings([`..^${CORRIDOR.slice(3)}`, "       ", "       "]);
		expect(lab.world.belongings.map((left) => left.kind)).toEqual(["gear", "gold"]);
		let gold = lab.world.belongings.find((left) => left.kind === "gold");
		expect(gold?.worth).toBe(17);
		let store: Order = { do: "store", belongings: gold?.id ?? "" };
		expect(lab.order(store)).toBe("no-chest");
		lab.must({ do: "dig", x: 5, y: 13 });
		lab.must({ do: "place", piece: "chest", x: 5, y: 13 });
		expect(lab.order(store)).toBeNull();
		expect(lab.tile(5, 13).piece?.gold).toBe(CHEST.gold + 17);
		expect(lab.order(store)).toBe("nothing-there");
	});

	test("are carried to the nearest chest", () => {
		let lab = withBelongings([`..^${CORRIDOR.slice(3)}`, "    C       C"]);
		lab.must({ do: "store", belongings: lab.world.belongings[0]?.id ?? "" });
		expect(lab.tile(4, 13).piece?.gold).toBeGreaterThan(CHEST.gold);
		expect(lab.tile(12, 13).piece?.gold).toBe(CHEST.gold);
	});

	test("melt into a little éter", () => {
		let lab = withBelongings([`..^${CORRIDOR.slice(3)}`]);
		let [left] = lab.world.belongings;
		let melt: Order = { do: "melt", belongings: left?.id ?? "" };
		let before = lab.world.ether;
		let gives = -lab.cost(melt);
		expect(gives).toBeGreaterThan(0);
		expect(gives).toBeLessThan(left?.worth ?? 0);
		lab.must(melt);
		expect(lab.world.ether).toBe(before + gives);
	});
});
