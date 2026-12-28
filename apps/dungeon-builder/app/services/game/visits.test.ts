/**
 * What a group does inside: who goes first, what traps do to each class, treasure, the core, fear, death and
 * coming back, each played with the real rules.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { CORRIDOR, Lab } from "~/app/test/simulation";

import { ANIMA, ARRIVAL, SPIKES, STICKY } from "./balance";

/** A plan with one trap in the third tile of the way. */
function trapped(letter: "^" | "~"): string[] {
	return [`...${letter}${CORRIDOR.slice(4)}`];
}

describe("arrivals", () => {
	test("nobody comes while the way is closed, and the first group comes soon after it opens", () => {
		let lab = new Lab("come");
		expect(lab.play(200).some((event) => event.type === "entered")).toBe(false);
		for (let x = 1; x < 18; x++) lab.must({ do: "dig", x, y: 12 });
		let seconds = lab.until(() => lab.world.groups.length > 0);
		expect(seconds).toBeGreaterThanOrEqual(ARRIVAL.firstLeast - 1);
		expect(seconds).toBeLessThanOrEqual(ARRIVAL.firstMost + 1);
	});

	test("bait brings more groups, at moments that differ from one dungeon to another", () => {
		let count = (seed: string, plan: string[]) => {
			let lab = new Lab(seed);
			lab.draw(12, plan);
			lab.inside.threshold = 0.2;
			let times: number[] = [];
			for (let second = 0; second < 600; second++) {
				if (lab.play(1).some((event) => event.type === "entered")) times.push(second);
			}
			return times;
		};
		let seeds = ["a", "b", "c", "d"];
		let bare = seeds.map((seed) => count(seed, [CORRIDOR]));
		let rich = seeds.map((seed) => count(seed, [CORRIDOR, "    C  C  C  C"]));
		expect(rich.flat().length).toBeGreaterThan(bare.flat().length);
		expect(new Set(rich.map((times) => times.join())).size).toBe(seeds.length);
	});
});

describe("traps", () => {
	test("spikes wound the first one, and those behind walk past", () => {
		let lab = new Lab("spikes");
		lab.draw(12, trapped("^"));
		lab.let("warrior", "warrior", "cleric");
		let events = lab.play(12);
		let sprung = events.filter((event) => event.type === "sprung");
		expect(sprung).toHaveLength(1);
		expect(sprung[0]).toMatchObject({ piece: "spikes", victim: "a2" });
		expect(events).toContainEqual(
			expect.objectContaining({ type: "struck", target: "a2", by: null, damage: SPIKES.damage }),
		);
	});

	test("a trap is ready again after a while", () => {
		let lab = new Lab("rearm");
		lab.draw(12, trapped("^"));
		lab.let("warrior");
		lab.next("sprung");
		expect(lab.tile(3, 12).piece?.rearm).toBeGreaterThan(0);
		let seconds = lab.until(() => lab.tile(3, 12).piece?.rearm === 0);
		expect(seconds).toBeCloseTo(SPIKES.rearm, 0);
	});

	test("the sticky floor holds without hurting, and a warrior longest", () => {
		let hold = (id: "warrior" | "cleric") => {
			let lab = new Lab("sticky");
			lab.draw(12, trapped("~"));
			lab.let(id);
			lab.next("sprung");
			let [visitor] = lab.world.adventurers;
			let { x, health, maxHealth } = visitor ?? {};
			let seconds = lab.until(() => visitor?.held === 0);
			expect(visitor?.x).toBeCloseTo(x ?? 0, 1);
			expect(visitor?.health).toBe(health);
			expect(health).toBe(maxHealth);
			return seconds;
		};
		expect(hold("cleric")).toBeCloseTo(STICKY.hold, 1);
		expect(hold("warrior")).toBeCloseTo(STICKY.hold * STICKY.warrior, 1);
	});

	test("a thief stops to disarm what is ahead while the others wait", () => {
		let lab = new Lab("disarm");
		lab.draw(12, trapped("^"));
		lab.let("warrior", "thief");
		lab.until(() =>
			lab.world.adventurers.some((one) => one.intent === "disarm" && one.pose === "work"),
		);
		let warrior = lab.world.adventurers.find((one) => one.class === "warrior");
		expect(warrior?.x).toBeLessThan(3);
		let events = lab.play(10);
		expect(events).toContainEqual(
			expect.objectContaining({ type: "disarmed", piece: "spikes", by: "a3" }),
		);
		expect(events.some((event) => event.type === "sprung")).toBe(false);
		expect(warrior?.x).toBeGreaterThan(4);
	});

	test("monsters walk over them", () => {
		let lab = new Lab("own");
		lab.draw(12, [`....^${CORRIDOR.slice(5)}`]);
		lab.must({ do: "summon", species: "goblin", x: 7, y: 12 });
		let [goblin] = lab.inside.world.monsters;
		if (!goblin) throw new Error("There is no goblin");
		goblin.post = 12 * lab.world.width + 2;
		lab.until(() => goblin.x < 3);
		expect(goblin.health).toBe(goblin.maxHealth);
		expect(lab.takeEvents().some((event) => event.type === "sprung")).toBe(false);
	});
});

describe("a group inside", () => {
	test("the warrior opens the way and the mage closes it", () => {
		let lab = new Lab("line");
		lab.draw(12, [CORRIDOR]);
		lab.let("mage", "cleric", "warrior");
		lab.play(8);
		let order = lab.world.adventurers.toSorted((a, b) => b.x - a.x).map((one) => one.class);
		expect(order).toEqual(["warrior", "cleric", "mage"]);
		expect(lab.world.adventurers.every((one) => one.direction === "x+")).toBe(true);
	});

	test("takes the gold of a chest and gets out with it", () => {
		let lab = new Lab("gold");
		lab.draw(12, [CORRIDOR, "    ...", "    .C."]);
		lab.let("thief");
		expect(lab.next("stole")).toMatchObject({ gold: 50, by: "a2", from: "chest" });
		expect(lab.tile(5, 14).piece?.gold).toBe(0);
		let ended = lab.next("ended");
		expect(ended).toMatchObject({ escaped: 1, killed: 0, gold: 50 });
		expect(lab.world.tally).toMatchObject({ escaped: 1, stolen: 50, drained: ended.drained });
		expect(lab.world.adventurers).toHaveLength(0);
	});

	test("belongings picked up are told apart from the gold of a chest", () => {
		let lab = new Lab("floor");
		lab.draw(12, [CORRIDOR]);
		lab.inside.world.belongings.push({ id: "b900", kind: "gear", worth: 11, x: 5.5, y: 12.5 });
		lab.let("warrior");
		expect(lab.next("stole")).toMatchObject({ gold: 11, from: "floor" });
		expect(lab.world.belongings).toHaveLength(0);
	});

	test("everybody goes to help a companion who fights far ahead", () => {
		let lab = new Lab("help");
		lab.draw(12, [CORRIDOR]);
		lab.must({ do: "summon", species: "troll", x: 12, y: 12 });
		lab.let("warrior", "warrior", "thief");
		let [, , thief] = lab.inside.world.adventurers;
		if (!thief) throw new Error("Nobody came");
		Object.assign(thief, { x: 11.5, y: 12.5, toX: 11.5, toY: 12.5 });
		for (let one of [...lab.inside.world.monsters, thief]) one.maxHealth = one.health = 100_000;
		lab.play(15);
		let warriors = lab.world.adventurers.filter((one) => one.class === "warrior");
		expect(warriors.map((one) => one.intent)).toEqual(["fight", "fight"]);
		expect(warriors.every((one) => one.x > 9)).toBe(true);
	});

	test("a larger room is noticed from farther", () => {
		let finds = (plan: string[]) => {
			let lab = new Lab("scent");
			lab.draw(12, plan);
			lab.let("warrior");
			return lab.play(110).some((event) => event.type === "stole");
		};
		let way = ["     .", "     .", "     .", "     ."];
		expect(finds([CORRIDOR, ...way, "     C"])).toBe(false);
		expect(finds([CORRIDOR, ...way, "     C....", "     .....", "     ....."])).toBe(true);
	});

	test("drains part of the core, grows stronger and leaves", () => {
		let lab = new Lab("drain");
		lab.draw(12, [CORRIDOR]);
		let before = lab.world.ether;
		lab.let("mage");
		expect(lab.next("leveled")).toMatchObject({ figure: "a2", level: 2 });
		let [mage] = lab.world.adventurers;
		expect(mage?.drained).toBeGreaterThan(10);
		expect(lab.world.ether).toBeLessThan(before);
		expect(lab.world.ether).toBeGreaterThan(0);
		expect(lab.next("ended")).toMatchObject({ escaped: 1, drained: mage?.drained });
	});

	test("runs when it is badly hurt, and a rookie before a veteran", () => {
		let wounds = (level: number) => {
			let lab = new Lab("fear");
			lab.draw(12, [CORRIDOR]);
			lab.let({ class: "warrior", level });
			let [warrior] = lab.inside.world.adventurers;
			if (!warrior) throw new Error("Nobody came");
			for (let blow = 0; blow < 300 && lab.world.groups[0]?.courage !== 0; blow++) {
				warrior.health -= warrior.maxHealth / 100;
				lab.play(0.3);
			}
			expect(lab.world.groups[0]?.fleeing).toBe(true);
			expect(warrior.health).toBeGreaterThan(0);
			lab.play(0.2);
			expect(warrior.intent).toBe("flee");
			return warrior.health / warrior.maxHealth;
		};
		expect(wounds(1)).toBeGreaterThan(wounds(8));
	});

	test("whoever got out can come back as a rival, with their name and level", () => {
		let lab = new Lab("rival");
		lab.draw(12, [CORRIDOR]);
		lab.let({ class: "mage", name: "Zelda" });
		lab.next("ended");
		lab.inside.threshold = 0;
		for (let visit = 0; visit < 40; visit++) {
			lab.inside.rivals = lab.inside.rivals.filter((one) => one.name === "Zelda");
			let entered = lab.next("entered", 400);
			lab.inside.threshold = 0;
			if (!entered.rivals.includes("Zelda")) continue;
			let zelda = lab.world.adventurers.find((one) => one.name === "Zelda");
			expect(zelda).toMatchObject({ class: "mage", escapes: 1, level: 2 });
			return;
		}
		throw new Error("Zelda never came back");
	});

	test("nobody stays forever, even if nothing hurts them", () => {
		let lab = new Lab("long");
		lab.draw(12, [
			CORRIDOR,
			"    ..........",
			"    ..........",
			"    ..........",
			"    ..........",
		]);
		lab.let("warrior", "cleric");
		for (let visitor of lab.inside.world.adventurers) visitor.maxHealth = visitor.health = 100_000;
		lab.inside.world.ether = 0;
		expect(lab.until(() => lab.world.groups.length === 0, 180)).toBeLessThan(170);
	});
});

describe("the dead", () => {
	test("the ánima walks to the core, waits, and becomes éter; a farther death takes longer", () => {
		let travel = (x: number) => {
			let lab = new Lab("soul");
			lab.draw(12, [`${CORRIDOR.slice(0, x)}^${CORRIDOR.slice(x + 1)}`]);
			lab.let("warrior");
			lab.doom();
			let before = lab.world.ether;
			expect(lab.next("slain").adventurer.name).toBe("Guest 1");
			let [anima] = lab.world.animas;
			expect(anima?.waiting).toBe(false);
			let seconds = lab.until(() => anima?.waiting === true);
			let converted = lab.next("converted", 6);
			expect(converted.ether).toBe(anima?.ether);
			expect(lab.world.ether).toBeGreaterThanOrEqual(before + converted.ether);
			expect(lab.world.animas).toHaveLength(0);
			return seconds;
		};
		expect(travel(2)).toBeGreaterThan(travel(10) + 5);
	});

	test("the core turns a few at a time", () => {
		let lab = new Lab("queue");
		lab.draw(12, [CORRIDOR]);
		for (let index = 1; index <= 3; index++) {
			lab.inside.world.animas.push({
				id: `s90${index}`,
				name: "x",
				class: "thief",
				ether: 10,
				waiting: true,
				x: 18.5,
				y: 12.5,
			});
		}
		let count = (seconds: number) =>
			lab.play(seconds).filter((event) => event.type === "converted").length;
		expect(count(1)).toBe(1);
		expect(lab.world.animas).toHaveLength(2);
		expect(count(5)).toBe(1);
		expect(count(5)).toBe(1);
	});

	test("killing somebody who drained the core returns it and more", () => {
		let lab = new Lab("return");
		lab.draw(12, [CORRIDOR]);
		lab.let("warrior");
		lab.next("leveled");
		let [warrior] = lab.inside.world.adventurers;
		if (!warrior) throw new Error("Nobody came");
		lab.doom();
		lab.must({ do: "place", piece: "spikes", x: 12, y: 12 });
		lab.next("slain");
		let clean = ANIMA.base + ANIMA.level * warrior.level;
		expect(lab.world.animas[0]?.ether).toBeGreaterThan(clean + warrior.drained);
	});

	test("a cleric brings a companion back before the ánima arrives", () => {
		let lab = new Lab("revive");
		lab.draw(12, trapped("^"));
		lab.let("warrior", "cleric");
		let [warrior, cleric] = lab.inside.world.adventurers;
		if (!warrior || !cleric) throw new Error("Nobody came");
		lab.doom();
		warrior.gold = 9;
		cleric.mend = 1200;
		lab.next("slain");
		expect(lab.world.tally.killed).toBe(1);
		expect(lab.next("revived")).toMatchObject({ adventurer: "a2", by: "a3" });
		expect(lab.world.tally.killed).toBe(0);
		expect(lab.world.animas).toHaveLength(0);
		expect(lab.world.belongings).toHaveLength(0);
		expect(lab.world.adventurers.find((one) => one.id === "a2")).toMatchObject({ gold: 9 });
		expect(lab.world.groups[0]?.members.toSorted()).toEqual(["a2", "a3"]);
	});
});

describe("the core", () => {
	test("the spring gives a little, and never past what the core holds", () => {
		let lab = new Lab("spring");
		let before = lab.world.ether;
		lab.play(35);
		expect(lab.world.ether).toBe(before + 10);
		lab.inside.world.ether = lab.world.capacity;
		lab.play(10);
		expect(lab.world.ether).toBe(lab.world.capacity);
	});

	test("an emptied core is not the end: orders wait, monsters weaken, and the spring brings it back", () => {
		let lab = new Lab("empty");
		lab.draw(12, [CORRIDOR]);
		lab.inside.world.ether = 0;
		lab.let({ class: "warrior", level: 6 });
		lab.next("emptied");
		expect(lab.inside.starved).toBe(true);
		expect(lab.order({ do: "dig", x: 9, y: 11 })).toBe("too-dear");
		lab.next("ended");
		lab.play(60);
		expect(lab.inside.starved).toBe(false);
		expect(lab.order({ do: "dig", x: 9, y: 11 })).toBeNull();
	});
});

describe("the last of a group at the core", () => {
	test("somebody who waits behind the others comes to drink too", () => {
		let lab = new Lab("last");
		lab.draw(12, [CORRIDOR]);
		lab.let("warrior", "cleric", "mage");
		lab.until(() => lab.world.adventurers.some((one) => one.intent === "drain"));
		let mage = lab.inside.world.adventurers.find((one) => one.class === "mage");
		if (!mage) throw new Error("There is no mage");
		Object.assign(mage, { x: 14.5, y: 12.5, toX: 14.5, toY: 12.5, pose: "stand" });
		lab.play(1);
		expect(mage.intent).toBe("drain");
	});
});
