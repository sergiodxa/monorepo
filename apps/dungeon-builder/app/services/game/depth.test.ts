/**
 * More floors, played with the real rules: what going down costs and gives, how people and ánimas take the
 * stairs, and what happens while the way to the new core is not dug.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import { CORRIDOR, Lab } from "~/app/test/simulation";
import { createInspector } from "~/app/test/simulation-inspector";
import { drawOrder, PLAYERS, playGame } from "~/app/test/simulation-players";

import { ANIMA, CORE, DEEPER, SPECIES } from "./balance";
import { floorAt, STEPS_PER_SECOND } from "./types";

/** Milliseconds a long game may take, on a machine that may be busy. */
const PATIENCE = 60_000;

/** A dungeon whose first floor is only its way, with all the éter it can hold. */
function start(seed: string): Lab {
	let lab = new Lab(seed);
	lab.draw(12, [CORRIDOR]);
	lab.inside.world.ether = CORE.capacity;
	lab.takeEvents();
	return lab;
}

/** Digs the straight way of the last floor. */
function join(lab: Lab): void {
	let { arrival, exit } = lab.world.floors.at(-1) ?? {
		arrival: { x: 0, y: 0 },
		exit: { x: 0, y: 0 },
	};
	let [from, to] = [Math.min(arrival.x, exit.x), Math.max(arrival.x, exit.x)];
	for (let x = from + 1; x < to; x++) lab.must({ do: "dig", x, y: arrival.y });
}

/** A dungeon with some floors, all joined. */
function deep(seed: string, floors: number): Lab {
	let lab = start(seed);
	for (let count = 1; count < floors; count++) {
		lab.inside.world.ether = lab.world.capacity;
		lab.must({ do: "deepen" });
		join(lab);
	}
	lab.takeEvents();
	return lab;
}

describe("going down", () => {
	test("turns the core into stairs and moves it to the far side of a floor of rock", () => {
		let lab = start("down");
		let { tiles, floors } = lab.world;
		expect(lab.cost({ do: "deepen" })).toBe(DEEPER.cost);
		lab.must({ do: "deepen" });
		expect(lab.world.ether).toBe(CORE.capacity - DEEPER.cost);
		expect(lab.takeEvents()).toEqual([{ type: "deepened", floor: 1 }]);
		expect(lab.world.tiles).toBe(tiles);
		expect(lab.world.floors).toBe(floors);
		expect(lab.world).toMatchObject({ height: 54, core: { x: 4, y: 42 }, open: true });
		expect(floors[0]).toMatchObject({ exit: { x: 18, y: 12 }, joined: true });
		expect(floors[1]).toEqual({
			top: 30,
			size: 24,
			arrival: { x: 22, y: 42 },
			exit: { x: 4, y: 42 },
			joined: false,
		});
		let dug = tiles.slice(24 * 24).filter((tile) => tile.ground === "floor");
		expect(dug).toHaveLength(2);
	});

	test("waits for the last floor to be joined and for nobody to be at the core", () => {
		let lab = new Lab("wait");
		expect(lab.check({ do: "deepen" })).toBe("not-open");
		lab = start("wait");
		lab.let("mage");
		let [mage] = lab.inside.world.adventurers;
		if (!mage) throw new Error("Nobody came");
		expect(lab.check({ do: "deepen" })).toBeNull();
		lab.until(() => mage.x > 14);
		expect(lab.check({ do: "deepen" })).toBe("core-in-danger");
		lab.until(() => mage.intent === "drain");
		expect(lab.check({ do: "deepen" })).toBe("core-in-danger");
		lab.until(() => lab.world.adventurers.length === 0);
		lab.inside.world.ether = DEEPER.cost - 1;
		expect(lab.check({ do: "deepen" })).toBe("too-dear");
		lab.inside.world.ether = DEEPER.cost;
		lab.must({ do: "deepen" });
		expect(lab.check({ do: "deepen" })).toBe("not-open");
	});

	test("never ends, and each floor can be paid with what the core holds by then", () => {
		let lab = start("endless");
		let before = 0;
		for (let floor = 1; floor <= 12; floor++) {
			let cost = lab.cost({ do: "deepen" });
			expect(cost).toBeGreaterThan(before);
			expect(cost).toBeLessThanOrEqual(lab.world.capacity);
			before = cost;
			lab.inside.world.ether = lab.world.capacity;
			lab.must({ do: "deepen" });
			join(lab);
			expect(lab.world.floors[floor]?.joined).toBe(true);
		}
	});

	test("the rock between floors is out of reach", () => {
		let lab = deep("rock", 2);
		for (let y of [24, 29]) expect(lab.check({ do: "dig", x: 4, y })).toBe("outside");
		expect(lab.check({ do: "dig", x: 4, y: 54 })).toBe("outside");
		expect(floorAt(lab.world, { x: 4, y: 23.9 })).toBe(0);
		expect(floorAt(lab.world, { x: 4, y: 30 })).toBe(1);
	});

	test("stairs hold nothing and cannot be filled", () => {
		let lab = deep("stairs", 2);
		for (let place of [
			{ x: 18, y: 12 },
			{ x: 22, y: 42 },
		]) {
			expect(lab.check({ do: "place", piece: "spikes", ...place })).toBe("occupied");
			expect(lab.check({ do: "place", piece: "chest", ...place })).toBe("occupied");
			expect(lab.check({ do: "summon", species: "goblin", ...place })).toBe("occupied");
			expect(lab.check({ do: "fill", ...place })).toBe("blocks-the-way");
		}
	});

	test("the way of every floor stays open, joined below or not", () => {
		let lab = deep("ways", 2);
		expect(lab.check({ do: "fill", x: 5, y: 12 })).toBe("blocks-the-way");
		expect(lab.check({ do: "fill", x: 10, y: 42 })).toBe("blocks-the-way");
		lab.inside.world.ether = lab.world.capacity;
		lab.must({ do: "deepen" });
		expect(lab.check({ do: "fill", x: 5, y: 12 })).toBe("blocks-the-way");
		expect(lab.check({ do: "place", piece: "nest", x: 10, y: 42 })).toBe("blocks-the-way");
	});
});

describe("what depth gives", () => {
	test("a floor gives more room for éter and a faster spring only once it is joined", () => {
		let lab = start("gives");
		let spring = () => {
			lab.inside.world.ether = 0;
			lab.inside.spring = 1;
			lab.play(120);
			return lab.world.ether;
		};
		let before = spring();
		lab.inside.world.ether = CORE.capacity;
		lab.must({ do: "deepen" });
		expect(lab.world.capacity).toBe(CORE.capacity);
		expect(spring()).toBe(before);
		lab.inside.world.ether = CORE.capacity;
		lab.takeEvents();
		join(lab);
		expect(lab.takeEvents()).toEqual([{ type: "joined", floor: 1 }]);
		expect(lab.world.capacity).toBe(CORE.capacity + DEEPER.capacity);
		expect(spring()).toBeGreaterThan(before);
	});

	test("an ánima is worth more the deeper its owner died", () => {
		let worth = (y: number) => {
			let lab = deep("worth", 3);
			lab.let("warrior");
			let [warrior] = lab.inside.world.adventurers;
			if (!warrior) throw new Error("Nobody came");
			Object.assign(warrior, { x: 10.5, y, toX: 10.5, toY: y });
			lab.doom();
			for (let x of [9, 11]) lab.must({ do: "place", piece: "spikes", x, y: Math.floor(y) });
			lab.next("slain");
			return lab.world.animas[0]?.ether ?? 0;
		};
		let own = ANIMA.base + ANIMA.level;
		expect(worth(12.5)).toBe(own);
		expect(worth(42.5)).toBe(Math.round(own * (1 + DEEPER.anima)));
		expect(worth(72.5)).toBe(Math.round(own * (1 + 2 * DEEPER.anima)));
	});

	test("a deeper core draws higher levels", () => {
		let levels = (floors: number) => {
			let lab = deep("levels", floors);
			lab.inside.threshold = 0.1;
			let total = 0;
			for (let group = 0; group < 30; group++) {
				lab.inside.world.groups = [];
				lab.inside.world.adventurers = [];
				lab.inside.pressure = 1;
				lab.inside.threshold = 0.1;
				lab.play(1 / STEPS_PER_SECOND);
				for (let one of lab.world.adventurers) total += one.level / lab.world.adventurers.length;
			}
			return total / 30;
		};
		expect(levels(4)).toBeGreaterThan(levels(1) + 1);
	});
});

describe("the stairs", () => {
	test("people take them down to the core and back up to get out, without crossing the rock", () => {
		let lab = deep("visit", 2);
		let inspect = createInspector();
		lab.let("warrior", "mage", "thief", "cleric");
		let climbs: string[] = [];
		let drained = 0;
		for (let step = 0; step < 200 * STEPS_PER_SECOND && lab.world.groups.length > 0; step++) {
			lab.step();
			inspect(lab.world);
			for (let event of lab.takeEvents()) {
				if (event.type === "climbed") climbs.push(`${event.figure} ${event.from} ${event.to}`);
				if (event.type === "drained") drained += event.ether;
			}
		}
		expect(lab.world.tally.escaped).toBe(4);
		expect(drained).toBeGreaterThan(20);
		let expected = ["a2", "a3", "a4", "a5"].flatMap((id) => [`${id} 0 1`, `${id} 1 0`]);
		expect(climbs.toSorted()).toEqual(expected.toSorted());
	});

	test("a monster beside them neither sees nor follows those on the other side", () => {
		let lab = deep("guards", 2);
		lab.must({ do: "summon", species: "goblin", x: 21, y: 42 });
		lab.let("warrior");
		let [warrior] = lab.inside.world.adventurers;
		let [goblin] = lab.inside.world.monsters;
		if (!warrior || !goblin) throw new Error("Nobody came");
		Object.assign(warrior, { x: 17.5, y: 12.5, toX: 17.5, toY: 12.5, held: 600 });
		lab.play(8);
		expect(goblin.intent).toBe("guard");
		expect(warrior.intent).not.toBe("fight");
		lab.until(() => goblin.intent === "fight");
		expect(floorAt(lab.world, warrior)).toBe(1);
		warrior.health = 1;
		goblin.cooldown = 10_000;
		lab.until(() => floorAt(lab.world, warrior) === 0);
		lab.play(3);
		expect(floorAt(lab.world, goblin)).toBe(1);
		expect(goblin.intent).not.toBe("fight");
	});

	test("goblins raised by the stairs stay on their floor, and only people there stop the count", () => {
		let lab = deep("brood", 2);
		lab.draw(43, ["                    ...", "                    .N.", "                    ..."]);
		lab.let("warrior");
		let [warrior] = lab.inside.world.adventurers;
		if (!warrior) throw new Error("Nobody came");
		Object.assign(warrior, { x: 18.5, y: 12.5, toX: 18.5, toY: 12.5, held: 100_000 });
		let born = lab.next("born", 50);
		expect(floorAt(lab.world, born.at)).toBe(1);
		lab.play(60);
		expect(lab.world.monsters.every((one) => floorAt(lab.world, one) === 1)).toBe(true);
	});
});

describe("a floor nobody has joined", () => {
	test("groups see that there is no way, and leave", () => {
		let lab = start("sealed");
		lab.must({ do: "deepen" });
		lab.let("warrior", "thief");
		let seconds = lab.until(() => lab.world.groups.length === 0, 90);
		expect(seconds).toBeLessThan(75);
		expect(lab.world.tally).toMatchObject({ escaped: 2, drained: 0 });
	});

	test("ánimas wait at the last stairs, and go on when it is joined", () => {
		let lab = start("souls");
		lab.must({ do: "deepen" });
		lab.must({ do: "place", piece: "spikes", x: 5, y: 12 });
		lab.let("warrior");
		lab.doom();
		lab.next("slain");
		lab.play(60);
		let [anima] = lab.world.animas;
		if (!anima) throw new Error("There is no ánima");
		expect(anima.waiting).toBe(false);
		expect(Math.hypot(anima.x - 18.5, anima.y - 12.5)).toBeLessThan(0.5);
		join(lab);
		expect(lab.next("converted", 30).ether).toBe(anima.ether);
	});

	test("ánimas that waited at the old core go after the new one", () => {
		let lab = start("moved");
		lab.must({ do: "place", piece: "spikes", x: 5, y: 12 });
		lab.let("warrior");
		lab.doom();
		lab.next("slain");
		lab.inside.convert = 10_000;
		lab.until(() => lab.world.animas[0]?.waiting === true);
		lab.inside.convert = 0;
		lab.must({ do: "deepen" });
		lab.play(20);
		expect(lab.world.animas).toHaveLength(1);
		join(lab);
		lab.next("converted", 30);
		expect(lab.world.animas).toHaveLength(0);
	});
});

describe("long games over several floors", { timeout: PATIENCE }, () => {
	test.each([
		["two", "deep-1"],
		["two", "deep-2"],
		["three", "deep-1"],
		["three", "deep-2"],
		["sealed", "deep-1"],
	] as const)("keep the world in order: %s, seed %s", (player, seed) => {
		let outcome = playGame(seed, PLAYERS[player], 18, createInspector());
		expect(outcome.visits.length).toBeGreaterThan(8);
	});

	test.each(["burrow-1", "burrow-2", "burrow-3"])(
		"trap nobody while a player digs, fills and goes down without rest: %s",
		(seed) => {
			let random = createRandom(seed);
			let lab = deep(seed, 2);
			lab.inside.threshold = 0.2;
			let inspect = createInspector();
			let climbed = 0;
			for (let step = 0; step < 8 * 60 * STEPS_PER_SECOND; step++) {
				if (step % 20 === 0) {
					lab.inside.world.ether = Math.max(lab.world.ether, SPECIES.goblin.cost * 2);
					let order = drawOrder(random, lab.world.floors);
					let answer = lab.check(order);
					expect(lab.order(order)).toBe(answer);
				}
				lab.step();
				climbed += lab.takeEvents().filter((event) => event.type === "climbed").length;
				inspect(lab.world);
			}
			expect(climbed).toBeGreaterThan(5);
		},
	);
});
