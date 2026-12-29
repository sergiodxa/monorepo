/**
 * What each king below the caves does that no other one does, played through the steps of the game: the order of
 * the wasp queen, the leaps, the waves, the shout, the way out of the imp king and the cold of the wight king.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";
import type { Foe, FoeSpecies } from "../types";

import { createFight, firstFoe, run } from "../../../test/foes";
import { flies } from "../foes/flight";
import { mindOf } from "../foes/mind";
import { begin } from "../foes/perform";
import { moveOf } from "../foes/state";

import type { KingSpecies } from "./kinds";

import { CHILL, CUT } from "./balance";
import { kingsIn } from "./kings";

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

test("each one rules a stratum below the caves", () => {
	let kings = (["forest", "ruins", "forge", "frozen"] as const).map((id) => {
		return kingsIn({ id, rules: [id], style: id }).filter((name) => name !== "slime-king");
	});
	expect(kings).toEqual([
		["wasp-queen", "toad-king"],
		["triton-king"],
		["orc-king", "imp-king"],
		["wight-king"],
	]);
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
