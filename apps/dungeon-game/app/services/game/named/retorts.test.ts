/**
 * What the shields that strike back do, played with the buttons: each one is compared with the same shield without
 * its name, and none of them wins a fight alone sooner than a weapon does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";
import type { Equipment, Foe, UniqueId, Vector } from "../types";

import { createFight, run } from "../../../test/foes";
import { pieceNamed, unnamed, wearing } from "../../../test/named";
import { AHEAD, fight, HERO, lost } from "../../../test/named-fights";
import { UNIQUE } from "../balance";
import { directionTo, facingOf } from "../combat";

import { featsOf } from "./feats";

/** The same fight with the shield and without its name. */
function both<T>(unique: UniqueId, act: (piece: Equipment) => T): [T, T] {
	return [act(pieceNamed(unique)), act(unnamed(unique))];
}

/** Raises the shield and takes a blow of a foe in front, in time or late, with the button still held. */
function block(game: Game, foe: Foe, time: "early" | "late", strong = false): void {
	game.hero.facing = "up";
	game.hero.stamina = 60;
	run(game, 0.02);
	run(game, time === "early" ? 0.05 : 0.4, { controls: { left: true } });
	let by = { by: "foe", id: foe.id, species: foe.species } as never;
	game.strikeHero({ power: 2, direction: { x: 0, y: 1 }, by, strong });
}

/** Whether each foe has lost some of the life it began with. */
function areHurt(foes: ReadonlyArray<Foe>): boolean[] {
	return foes.map(({ life }) => life < 500);
}

/** What happened while something was done. */
function told(game: Game, act: () => void): string[] {
	let kinds: string[] = [];
	let emit = game.emit.bind(game);
	game.emit = (...event: Parameters<Game["emit"]>) => {
		kinds.push(event[0]);
		emit(...event);
	};
	act();
	game.emit = emit;
	return kinds;
}

describe("Ochain", () => {
	/** A foe that prepares a blow at a place, until it is thrown off it or some time passes. */
	function threat(piece: Equipment, at: Vector, seconds = 0.5) {
		let { foe, game } = fight(piece);
		Object.assign(foe, at);
		let move = "strike";
		let prepare = () => void (foe.action = { kind: "windup", time: 0, move } as Foe["action"]);
		prepare();
		game.hero.facing = "up";
		let events = told(game, () =>
			run(game, seconds, { until: () => foe.action.kind === "stagger" }),
		);
		return { events, foe, game, prepare };
	}
	let behind = { x: HERO.x, y: HERO.y + 22 };

	test("screams at whoever is about to strike from behind, breaks the blow and hurts them", () => {
		let [named, plain] = both("ochain", (piece) => threat(piece, behind));
		expect(named.events).toContain("screamed");
		expect(named.foe.action.kind).toBe("stagger");
		expect(named.foe.life).toBeLessThan(500);
		expect(plain.events).not.toContain("screamed");
		expect(plain.foe.life).toBe(500);
	});

	test("leaves whoever is in front to the character", () => {
		expect(threat(pieceNamed("ochain"), AHEAD).events).not.toContain("screamed");
	});

	test("needs some seconds before it screams again", () => {
		let { foe, game, prepare } = threat(pieceNamed("ochain"), behind);
		let again = () => {
			Object.assign(foe, behind);
			prepare();
			return told(game, () => run(game, 0.35)).includes("screamed");
		};
		expect(again()).toBe(false);
		featsOf(game.hero).rests.set("scream", 0);
		expect(again()).toBe(true);
	});
});

describe("the wheel of Brynhild", () => {
	test("burns whoever is close while it is up, and nobody once it is down", () => {
		let { radius } = UNIQUE.brynhild;
		let burns = (piece: Equipment, left: boolean) => {
			let { foe, game, rest } = fight(piece, { others: [{ x: HERO.x + radius + 20, y: HERO.y }] });
			run(game, 0.5, { controls: { left } });
			return [foe, ...rest].map(({ burning }) => burning > 0);
		};
		expect(burns(pieceNamed("brynhild"), true)).toEqual([true, false]);
		expect(burns(pieceNamed("brynhild"), false)).toEqual([false, false]);
		expect(burns(unnamed("brynhild"), true)).toEqual([false, false]);
	});
});

describe("the hoplon of Leonidas", () => {
	/** Blocks, presses the weapon with the shield still up, and lets a moment pass. */
	function answer(game: Game, foe: Foe, waits = 0.05): void {
		block(game, foe, "late");
		run(game, waits, { controls: { left: true } });
		run(game, 0.05, { controls: { left: true, right: true } });
	}

	test("strikes at once with the shield after a block, and keeps the guard up", () => {
		let after = (piece: Equipment) => {
			let { foe, game } = fight(piece);
			let events = told(game, () => answer(game, foe));
			return { events, guard: game.hero.guard, life: foe.life };
		};
		let [named, plain] = both("leonidas", after);
		expect(named.events).toContain("bashed");
		expect(named.life).toBeLessThan(500);
		expect(named.guard).toBeGreaterThan(0.4);
		expect(plain.events).not.toContain("bashed");
		expect(plain.life).toBe(500);
	});

	test("hits harder than a plain blow, and only once for each block", () => {
		let bash = lost(pieceNamed("leonidas"), (game, boss) => answer(game, boss));
		let blow = lost(unnamed("leonidas"), (game, boss) =>
			game.strikeFoe(boss, { power: 1, direction: { x: 0, y: -1 }, hand: "right" }),
		);
		expect(bash).toBeGreaterThan(blow);
		let { foe, game } = fight(pieceNamed("leonidas"));
		answer(game, foe);
		run(game, 0.05, { controls: { left: true } });
		let again = told(game, () => run(game, 0.05, { controls: { left: true, right: true } }));
		expect(again).not.toContain("bashed");
	});

	test("is lost when it waits too long", () => {
		let { foe, game } = fight(pieceNamed("leonidas"));
		let events = told(game, () => answer(game, foe, UNIQUE.leonidas.time + 0.1));
		expect(events).not.toContain("bashed");
	});
});

describe("the weight of Atlas", () => {
	test("keeps the force of the blows it stops, up to a limit, and lets it go with one blocked in time", () => {
		let { foe, game, rest } = fight(pieceNamed("atlas"), { others: [{ x: 210, y: 125 }] });
		block(game, foe, "early");
		run(game, 0.4);
		expect(areHurt(rest)).toEqual([false]);
		block(game, foe, "late");
		expect(featsOf(game.hero).stored).toBe(1);
		block(game, foe, "late", true);
		expect(featsOf(game.hero).stored).toBe(1 + UNIQUE.atlas.strong);
		for (let one = 0; one < 9; one++) block(game, foe, "late");
		expect(featsOf(game.hero).stored).toBe(UNIQUE.atlas.most);
		block(game, foe, "early");
		run(game, 0.4);
		expect(featsOf(game.hero).stored).toBe(0);
		expect(areHurt([foe, ...rest])).toEqual([true, true]);
	});

	test("lets go more the more it kept", () => {
		let after = (blocks: number) =>
			lost(pieceNamed("atlas"), (game, boss) => {
				for (let one = 0; one < blocks; one++) block(game, boss, "late");
				block(game, boss, "early");
				run(game, 0.3);
			});
		expect(after(0)).toBe(0);
		expect(after(4)).toBeGreaterThan(after(1) * 2);
	});
});

describe("the wings of Stymphalus", () => {
	test("shoot feathers ahead with each block, in time or not", () => {
		let others = [
			{ x: HERO.x, y: HERO.y - 70 },
			{ x: HERO.x + 50, y: HERO.y },
		];
		for (let time of ["early", "late"] as const) {
			let after = (piece: Equipment) => {
				let { foe, game, rest } = fight(piece, { others });
				block(game, foe, time);
				run(game, 0.5);
				return areHurt(rest);
			};
			let [named, plain] = both("stymphalus", after);
			expect(named, time).toEqual([true, false]);
			expect(plain, time).toEqual([false, false]);
		}
	});
});

describe("the pelta of Hippolyta", () => {
	let others = [
		{ x: 190, y: 110 },
		{ x: 130, y: 110 },
		{ x: 200, y: 140 },
	];

	test("goes for three foes and comes back after a block in time, with the guard up meanwhile", () => {
		let { foe, game, rest } = fight(pieceNamed("hippolyta"), { others });
		block(game, foe, "early");
		expect(featsOf(game.hero).flown).not.toBeNull();
		run(game, 0.15, { controls: { left: true } });
		expect(featsOf(game.hero).flown).not.toBeNull();
		let before = game.hero.wounds;
		game.strikeHero({ power: 2, direction: { x: 0, y: 1 } });
		expect(game.hero.wounds).toBe(before);
		run(game, 2, { controls: { left: true }, until: () => featsOf(game.hero).flown === null });
		expect(featsOf(game.hero).flown).toBeNull();
		let struck = areHurt([foe, ...rest]).filter(Boolean);
		expect(struck).toHaveLength(UNIQUE.hippolyta.foes);
	});

	test("stays on the arm after a late block, and without its name", () => {
		for (let [piece, time] of [
			[pieceNamed("hippolyta"), "late"],
			[unnamed("hippolyta"), "early"],
		] as const) {
			let { foe, game, rest } = fight(piece, { others });
			block(game, foe, time);
			run(game, 1);
			expect(areHurt(rest)).toEqual([false, false, false]);
		}
	});
});

describe("the scales of the Hydra", () => {
	test("poison whoever strikes them from up close, longer each time and up to a limit", () => {
		let { foe, game } = fight(pieceNamed("hydra"));
		let { each, from, most } = UNIQUE.hydra;
		let poisoned = () => {
			foe.poisoned = 0;
			Object.assign(foe, AHEAD);
			block(game, foe, "late");
			return foe.poisoned;
		};
		expect(poisoned()).toBeCloseTo(from);
		expect(poisoned()).toBeCloseTo(from + each);
		for (let one = 0; one < 9; one++) poisoned();
		expect(poisoned()).toBeCloseTo(most);
	});

	test("leave whoever shoots from afar alone, and poison nobody without their name", () => {
		let { foe, game } = fight(pieceNamed("hydra"));
		Object.assign(foe, { x: 160, y: 60 });
		block(game, foe, "late");
		expect(foe.poisoned).toBe(0);
		let plain = fight(unnamed("hydra"));
		block(plain.game, plain.foe, "late");
		expect(plain.foe.poisoned).toBe(0);
	});
});

describe("a shield that strikes back", () => {
	/** Seconds until a fight against three foes is won, or the longest it is watched. */
	function winning(
		unique: UniqueId,
		plays: "behind the shield" | "with the weapon",
		floor: number,
	): number {
		let at = [
			{ x: 160, y: 70 },
			{ x: 120, y: 80 },
			{ x: 200, y: 80 },
		];
		let fighters = at.map((place) => ({ species: "skeleton" as const, at: place }));
		let game = createFight(fighters, { at: HERO, awake: true, floor });
		Object.assign(game.progress.gear, wearing(pieceNamed(unique)));
		let time = 0;
		for (; time < 40 && game.room.foes.length > 0; time += 0.1) {
			game.hero.wounds = 0;
			let [near] = game.room.foes
				.slice()
				.sort(
					(one, other) =>
						Math.hypot(one.x - game.hero.x, one.y - game.hero.y) -
						Math.hypot(other.x - game.hero.x, other.y - game.hero.y),
				);
			let way = directionTo(game.hero, near!);
			let isFar = Math.hypot(near!.x - game.hero.x, near!.y - game.hero.y) > 24;
			if (game.hero.action.kind === "free") game.hero.facing = facingOf(way);
			if (plays === "behind the shield") run(game, 0.1, { controls: { left: true } });
			else {
				run(game, 0.05, { controls: isFar ? { move: way } : { right: true } });
				run(game, 0.05, isFar ? { controls: { move: way } } : {});
			}
		}
		return time;
	}

	test.each([
		"ochain",
		"brynhild",
		"leonidas",
		"atlas",
		"stymphalus",
		"hippolyta",
		"hydra",
	] as const)("wins later with nobody fighting: %s", (unique) => {
		for (let floor of [1, 30]) {
			let alone = winning(unique, "behind the shield", floor);
			let fought = winning(unique, "with the weapon", floor);
			expect(alone, `floor ${floor}`).toBeGreaterThan(fought * 1.5);
		}
	});
});
