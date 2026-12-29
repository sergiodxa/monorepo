/**
 * What each king below the caves does that no other one does, played through the steps of the game: the orders,
 * the leaps, the waves, the shout, the way out of the imp king, the cold, the screech, the coil and the club.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";
import type { Foe, FoeSpecies } from "../types";
import type { StratumId, StyleId } from "../world/types";

import { createFight, firstFoe, run } from "../../../test/foes";
import { flies } from "../foes/flight";
import { isHolding } from "../foes/grip";
import { mindOf } from "../foes/mind";
import { begin } from "../foes/perform";
import { hasShield, moveOf } from "../foes/state";

import type { KingSpecies } from "./kinds";

import { CHILL, CUT, EMBRACE } from "./balance";
import { kingOf, kingsIn } from "./kings";

/** A fight with a king and some of its own, in one of its phases. */
function facing(
	species: KingSpecies,
	{ phase = 0, with: others = [] }: { phase?: number; with?: FoeSpecies[] } = {},
): { game: Game; king: Foe } {
	let fighters = [species, ...others].map((one, index) => ({
		species: one,
		at: { x: 160 - index * 26, y: index === 0 ? 70 : 60 },
	}));
	let game = createFight(fighters, { awake: true, floor: 20 });
	let king = firstFoe(game);
	mindOf(king).phase = phase;
	return { game, king };
}

/** Has a foe begin one of its attacks now. */
function use(game: Game, foe: Foe, move: string): void {
	begin(game, foe, moveOf(game, foe, move));
}

/** Lets time pass with the character whole, and answers what happened. */
function wait(game: Game, seconds: number, until: () => boolean = () => false): string[] {
	let events: string[] = [];
	for (let passed = 0; passed < seconds && !until(); passed += 0.05) {
		game.hero.wounds = 0;
		events.push(...run(game, 0.05));
	}
	return events;
}

/** Whether something reached the character among what a stretch of a fight told, through the armor or not. */
function isReached(kinds: ReadonlyArray<string>): boolean {
	return ["blocked", "stopped", "wounded", "broken"].some((kind) => kinds.includes(kind));
}

/** Every king but the one of the slimes that can rule a style. */
function rulersOf(id: StratumId, style: StyleId): string[] {
	return kingsIn({ id, rules: [id], style }).filter((name) => name !== "slime-king");
}

test("each one rules a stratum below the caves or one of its styles", () => {
	expect(rulersOf("forest", "forest")).toEqual(["toad-king"]);
	expect(rulersOf("forest", "garden")).toEqual(["wasp-queen", "toad-king"]);
	expect(rulersOf("forest", "aerie")).toEqual(["toad-king", "harpy-queen"]);
	expect(rulersOf("ruins", "ruins")).toEqual(["triton-king"]);
	expect(rulersOf("ruins", "serpents")).toEqual(["triton-king", "lamia-queen"]);
	expect(rulersOf("ruins", "swamp")).toEqual(["triton-king", "lizardman-king"]);
	expect(rulersOf("forge", "fortress")).toEqual(["orc-king"]);
	expect(rulersOf("forge", "gate")).toEqual(["imp-king"]);
	expect(rulersOf("frozen", "castle")).toEqual(["wight-king"]);
	expect(rulersOf("frozen", "mountain")).toEqual(["oni-king"]);
});

test("a style with no king of its own is open to the ones of its stratum", () => {
	for (let style of ["forge", "rivers", "bronze"] as const) {
		expect(rulersOf("forge", style)).toEqual(["orc-king", "imp-king"]);
	}
	for (let style of ["frozen", "crypt", "lair"] as const) {
		expect(rulersOf("frozen", style)).toEqual(["wight-king", "oni-king"]);
	}
	for (let style of ["mine", "labyrinth"] as const) {
		expect(rulersOf("caves", style)).toEqual(["goblin-king", "lich", "rat-king"]);
	}
});

describe("the wasp queen", () => {
	/** Whether a wasp is on its way down. */
	let swoops = ({ action }: Foe) => "move" in action && action.move === "swoop";

	test("flies, and sends every wasp at the same time", () => {
		let { game, king } = facing("wasp-queen", { with: ["wasp", "wasp", "wasp"] });
		expect(flies("wasp-queen")).toBe(true);
		let wasps = game.room.foes.slice(1);
		for (let wasp of wasps) wasp.action = { kind: "rest", time: 0, length: 9 };
		use(game, king, "swarm-dive");
		wait(game, 2, () => wasps.some(swoops));
		expect(wasps.every(swoops)).toBe(true);
		expect(game.room.foes).toHaveLength(4);
	});

	test("sends nobody when a hit cuts her order", () => {
		let { game, king } = facing("wasp-queen", { with: ["wasp", "wasp"] });
		let wasps = game.room.foes.slice(1);
		for (let wasp of wasps) wasp.action = { kind: "rest", time: 0, length: 9 };
		use(game, king, "swarm-dive");
		wait(game, 0.4);
		game.strikeFoe(king, { power: 0.01, direction: { x: 0, y: -1 } });
		expect(run(game, 0.02)).toContain("call-cut");
		expect(king.action).toMatchObject({ kind: "rest", length: CUT.open });
		wait(game, 1.2);
		expect(wasps.some(swoops)).toBe(false);
	});

	test("is the only one who can have a wasp swoop", () => {
		let game = createFight(
			[60, 160, 260].map((x) => ({ species: "wasp" as const, at: { x, y: 70 } })),
			{ awake: true },
		);
		let hasSwooped = false;
		wait(game, 20, () => (hasSwooped ||= game.room.foes.some(swoops)));
		expect(hasSwooped).toBe(false);
	});
});

describe("the toad king", () => {
	test("leaps out of sight and lands on its mark", () => {
		let { game, king } = facing("toad-king");
		use(game, king, "royal-leap");
		wait(game, 2, () => mindOf(king).hidden);
		expect(mindOf(king).hidden).toBe(true);
		let [mark] = mindOf(king).marks;
		wait(game, 3, () => !mindOf(king).hidden);
		expect(Math.hypot(king.x - mark!.x, king.y - mark!.y)).toBeLessThan(2);
	});

	test("leaps again past half of its life, until it is out of breath", () => {
		let leapsOf = (phase: number): number => {
			let { game, king } = facing("toad-king", { phase });
			use(game, king, "royal-leap");
			let events = wait(game, 12, () => king.action.kind === "rest");
			return events.filter((kind) => kind === "hid").length;
		};
		expect(leapsOf(0)).toBe(1);
		expect(leapsOf(1)).toBeGreaterThan(1);
	});

	test("brings the character to its mouth with its tongue", () => {
		let { game, king } = facing("toad-king");
		Object.assign(game.hero, { x: 160, y: 160 });
		let before = game.hero.y - king.y;
		use(game, king, "king-tongue");
		wait(game, 1.6);
		expect(game.hero.y - king.y).toBeLessThan(before - 20);
	});
});

describe("the triton king", () => {
	test("has only its tail until the trident is back in its hand", () => {
		let { game, king } = facing("triton-king");
		mindOf(king).cooldowns.set("conch", 99);
		use(game, king, "trident");
		wait(game, 2, () => (game.room.throws ?? []).length > 0);
		expect(game.room.throws).toHaveLength(1);
		let used = new Set<string>();
		wait(game, 6, () => {
			if (king.action.kind === "windup") used.add(king.action.move ?? "");
			return (game.room.throws ?? []).length === 0;
		});
		expect(used).not.toContain("trident");
		expect(game.room.throws).toHaveLength(0);
	});

	test("pushes the character away with its wave", () => {
		let { game, king } = facing("triton-king");
		Object.assign(game.hero, { x: 160, y: 120 });
		use(game, king, "tide-wave");
		wait(game, 2);
		expect(game.hero.y).toBeGreaterThan(130);
	});
});

test("the shout of the orc king past half of its life makes its orcs furious", () => {
	let rousedBy = (phase: number): number => {
		let { game, king } = facing("orc-king", { phase, with: ["orc"] });
		use(game, king, "war-shout");
		wait(game, 3, () => king.action.kind === "rest");
		return mindOf(game.room.foes[1]!).roused;
	};
	expect(rousedBy(0)).toBeGreaterThan(0);
	expect(rousedBy(1)).toBeGreaterThan(rousedBy(0));
});

test("the orc king comes for the character, and the goblin king waits behind its own", () => {
	let nearestOf = (species: KingSpecies): number => {
		let { game, king } = facing(species);
		let nearest = Infinity;
		wait(game, 8, () => {
			nearest = Math.min(nearest, Math.hypot(king.x - game.hero.x, king.y - game.hero.y));
			return false;
		});
		return nearest;
	};
	expect(nearestOf("orc-king")).toBeLessThan(45);
	expect(nearestOf("goblin-king")).toBeGreaterThan(45);
});

test("the imp king vanishes from whoever is near and comes out far from them, unhurt and harmless", () => {
	let places = new Set<string>();
	for (let turn = 0; turn < 3; turn++) {
		let { game, king } = facing("imp-king");
		mindOf(king).attacks = turn;
		Object.assign(game.hero, { x: 160, y: 100 });
		use(game, king, "vanish");
		let events = wait(game, 1, () => mindOf(king).hidden);
		events.push(...wait(game, 2, () => !mindOf(king).hidden));
		expect(events).toEqual(expect.arrayContaining(["hid", "emerged"]));
		expect(events).not.toContain("wounded");
		expect(Math.hypot(king.x - game.hero.x, king.y - game.hero.y)).toBeGreaterThan(80);
		places.add(`${king.x},${king.y}`);
	}
	expect(places.size).toBeGreaterThan(1);
});

test("the cold of the wight king slows whoever stands in it, and soon lets go of who leaves", () => {
	let { game, king } = facing("wight-king");
	king.action = { kind: "rest", time: 0, length: 99 };
	Object.assign(game.hero, { x: king.x, y: king.y + CHILL.reach + 12 });
	run(game, 0.2);
	expect(game.hero.slowed).toBe(0);
	Object.assign(game.hero, { x: king.x, y: king.y + CHILL.reach - 12 });
	run(game, 0.2);
	expect(game.hero.slowed).toBeGreaterThan(0);
	Object.assign(game.hero, { x: king.x, y: king.y + CHILL.reach + 12 });
	run(game, CHILL.slow + 0.1);
	expect(game.hero.slowed).toBe(0);
});

describe("the harpy queen", () => {
	test("throws the character with her screech and dives right after it", () => {
		let { game, king } = facing("harpy-queen");
		expect(flies("harpy-queen")).toBe(true);
		Object.assign(game.hero, { x: king.x, y: king.y + 30 });
		use(game, king, "screech");
		wait(game, 1.2);
		expect(game.hero.y - king.y).toBeGreaterThan(55);
		wait(game, 1, () => king.action.kind === "charge");
		expect(king.action).toMatchObject({ kind: "charge", move: "royal-talons" });
	});
});

describe("the lamia queen", () => {
	/** A fight in which she has just closed her coil. */
	function held(): { game: Game; king: Foe } {
		let { game, king } = facing("lamia-queen");
		Object.assign(game.hero, { x: king.x, y: king.y + 40 });
		use(game, king, "queen-coil");
		wait(game, 2, () => isHolding(king));
		expect(isHolding(king)).toBe(true);
		return { game, king };
	}

	test("holds and squeezes whoever she catches, and rests once it is over", () => {
		let { game, king } = held();
		expect(isReached(wait(game, EMBRACE.squeezes + 0.2))).toBe(true);
		wait(game, EMBRACE.holds, () => !isHolding(king));
		expect(isHolding(king)).toBe(false);
		expect(king.action.kind).toBe("rest");
	});

	test("opens her coil with any hit", () => {
		let { game, king } = held();
		game.strikeFoe(king, { power: 0.01, direction: { x: 0, y: -1 } });
		run(game, 0.05);
		expect(isHolding(king)).toBe(false);
	});
});

describe("the lizardman king", () => {
	/** Whether a lizardman is on its way at the order. */
	let advances = ({ action }: Foe) => "move" in action && action.move === "lizardman-advance";

	/** A fight in which it gives the order to its own, who were resting. */
	function ordered(): { game: Game; king: Foe; others: Foe[] } {
		let { game, king } = facing("lizardman-king", { with: ["lizardman", "lizardman"] });
		let others = game.room.foes.slice(1);
		for (let one of others) {
			one.action = { kind: "rest", time: 0, length: 9 };
			mindOf(one).cooldowns.set("lizardman-tail", 99);
		}
		use(game, king, "advance");
		return { game, king, others };
	}

	test("fights behind a shield, and has all of its own advance together", () => {
		let { game, king, others } = ordered();
		expect(hasShield(king)).toBe(true);
		wait(game, 2, () => others.some(advances));
		expect(others.every(advances)).toBe(true);
	});

	test("has nobody advance when a hit cuts the order", () => {
		let { game, king, others } = ordered();
		wait(game, 0.4);
		game.strikeFoe(king, { power: 0.01, direction: { x: 0, y: -1 } });
		expect(run(game, 0.02)).toContain("call-cut");
		wait(game, 1.2);
		expect(others.some(advances)).toBe(false);
	});
});

test("the oni king breaks the floor toward the character, wider with each step", () => {
	let { game, king } = facing("oni-king");
	Object.assign(game.hero, { x: king.x, y: 160 });
	use(game, king, "floor-break");
	wait(game, 1, () => mindOf(king).marks.length > 0);
	let radii = mindOf(king).marks.map(({ radius }) => radius);
	expect(radii.length).toBeGreaterThan(3);
	expect(radii.at(-1)).toBeGreaterThan(radii[0]!);
	expect(mindOf(king).marks.at(-1)!.y).toBeGreaterThan(king.y + 60);
});

test("the triton king brings fishmen, and the orc king orcs with crossbows", () => {
	expect(kingOf("triton-king")!.court).toContain("fishman");
	expect(kingOf("orc-king")!.court).toContain("orc-crossbow");
});
