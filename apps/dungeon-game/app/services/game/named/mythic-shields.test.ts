/**
 * What the six mythic shields do, played with the buttons: each is compared with the same shield without its name,
 * in the moment it is made for and out of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { BlowLook } from "../elements";
import type { Game } from "../engine";
import type { Equipment, UniqueId } from "../types";
import type { HitEffects } from "../weapons/effects";

import { run } from "../../../test/foes";
import { pieceNamed, unnamed } from "../../../test/named";
import { AHEAD, fight, guard, HERO } from "../../../test/named-fights";
import { UNIQUE } from "../balance";
import { mindOf } from "../foes/mind";
import { isStone } from "../foes/stone";

import { featsOf } from "./feats";
import { heldElement } from "./resists";

/** The same fight with the shield and without its name. */
function both<T>(unique: UniqueId, act: (piece: Equipment) => T): [T, T] {
	return [act(pieceNamed(unique)), act(unnamed(unique))];
}

/** A hit from behind the character, where no shield is. */
const BACK = { power: 999, direction: { x: 0, y: -1 } } as const;

/** Holds the shield up. */
const UP = { left: true } as const;

/** Takes a hit with the shield already up, and answers the stamina and the condition it cost. */
function blocked(
	game: Game,
	effects: HitEffects,
	look?: BlowLook,
): { stamina: number; worn: number } {
	run(game, 0.6, { controls: UP });
	game.hero.stamina = 60;
	let condition = game.hero.shield;
	game.strikeHero({
		power: 1,
		direction: { x: 0, y: 1 },
		effects,
		...(look === undefined ? {} : { look }),
	});
	return { stamina: 60 - game.hero.stamina, worn: condition - game.hero.shield };
}

describe("the Ancile", () => {
	test("a well-timed block makes copies that stop a hit each, even from behind", () => {
		let wounds = both("ancile", (piece) => {
			let { game } = fight(piece);
			guard(game, "early");
			return Array.from({ length: UNIQUE.ancile.count + 1 }, () => {
				game.hero.safe = 0;
				game.strikeHero(BACK);
				return game.hero.wounds;
			});
		});
		expect(wounds[0]).toEqual([0, 0, 0, 1]);
		expect(wounds[1][0]).toBe(1);
	});

	test("a late block makes none, another one in time never goes over three, and they fade", () => {
		let { game } = fight(pieceNamed("ancile"));
		guard(game, "late");
		expect(featsOf(game.hero).copies).toBeNull();
		run(game, 0.2);
		guard(game, "early");
		run(game, 0.2);
		guard(game, "early");
		expect(featsOf(game.hero).copies?.left).toBe(UNIQUE.ancile.count);
		run(game, UNIQUE.ancile.lasts + 0.1);
		expect(featsOf(game.hero).copies).toBeNull();
	});

	test("the copies go away with the shield", () => {
		let { game } = fight(pieceNamed("ancile"));
		guard(game, "early");
		expect(featsOf(game.hero).copies).not.toBeNull();
		game.progress.gear.left = null;
		run(game, 0.05);
		expect(featsOf(game.hero).copies).toBeNull();
	});
});

describe("the Mirror of Perseus", () => {
	test("a well-timed block turns to stone the foes ahead and nobody else", () => {
		let stones = both("mirror", (piece) => {
			let { foe, game, rest } = fight(piece, { others: [{ x: HERO.x, y: HERO.y + 30 }] });
			guard(game, "early");
			return [foe, ...rest].map(isStone);
		});
		expect(stones).toEqual([
			[true, false],
			[false, false],
		]);
	});

	test("a late block turns nobody, and stone is flesh again and safe from the next one", () => {
		let { foe, game } = fight(pieceNamed("mirror"));
		guard(game, "late");
		expect(isStone(foe)).toBe(false);
		run(game, 0.2);
		guard(game, "early");
		expect(isStone(foe)).toBe(true);
		run(game, UNIQUE.mirror.time + 0.1);
		expect(isStone(foe)).toBe(false);
		guard(game, "early");
		expect(isStone(foe)).toBe(false);
	});

	test("a boss is of stone for less", () => {
		let { foe, game } = fight(pieceNamed("mirror"), { species: "talos" });
		guard(game, "early");
		expect(mindOf(foe).stone?.left).toBeCloseTo(UNIQUE.mirror.great);
		run(game, UNIQUE.mirror.great + 0.1);
		expect(isStone(foe)).toBe(false);
	});
});

describe("the World of Achilles", () => {
	test("blocking again the last element blocked costs nothing, until another one is blocked", () => {
		let [named, plain] = both("world", (piece) => {
			let { game } = fight(piece);
			return [
				blocked(game, { burn: 2 }),
				blocked(game, { burn: 2 }),
				blocked(game, { slow: 2 }, "ice"),
				blocked(game, { burn: 2 }),
			];
		});
		expect(named[0]!.stamina).toBeGreaterThan(0);
		expect(named[1]).toEqual({ stamina: 0, worn: 0 });
		expect(named[2]!.stamina).toBeGreaterThan(0);
		expect(named[3]!.stamina).toBeGreaterThan(0);
		for (let one of plain) expect(one.stamina).toBeGreaterThan(0);
	});

	test("a plain blow is no element, so it costs the same and leaves the one held", () => {
		let { game } = fight(pieceNamed("world"));
		blocked(game, { burn: 2 });
		expect(blocked(game, {}).stamina).toBeGreaterThan(0);
		expect(heldElement(game)).toBe("fire");
	});

	test("it holds what a shot is made of even when it leaves nothing", () => {
		let { game } = fight(pieceNamed("world"));
		blocked(game, {}, "energy");
		expect(heldElement(game)).toBe("energy");
		expect(blocked(game, {}, "energy")).toEqual({ stamina: 0, worn: 0 });
	});

	test("webs and ropes slow without being ice, so it takes nothing from them nor resists them", () => {
		for (let look of ["web", "snare"] as const) {
			let { game } = fight(pieceNamed("world"));
			blocked(game, { slow: 2 }, look);
			expect(heldElement(game), look).toBeNull();
			blocked(game, { slow: 2 }, "ice");
			expect(heldElement(game), look).toBe("ice");
			expect(blocked(game, { slow: 2 }, look).stamina, look).toBeGreaterThan(0);
			run(game, 0.1);
			game.hero.safe = 0;
			game.strikeHero({ ...BACK, effects: { slow: 2 }, look });
			expect(game.hero.slowed, look).toBeGreaterThan(0);
		}
	});

	test("what the element held leaves does not hold, and the rest does", () => {
		let left = both("world", (piece) => {
			let { game } = fight(piece);
			blocked(game, { burn: 2 });
			run(game, 0.1);
			game.hero.safe = 0;
			game.strikeHero({ ...BACK, effects: { burn: 2, poison: 2 } });
			return [game.hero.burning > 0, game.hero.poisoned > 0];
		});
		expect(left).toEqual([
			[false, true],
			[true, true],
		]);
	});
});

describe("the Prophecy of Aeneas", () => {
	/** How far a foe gets with its blow in a moment, with the buttons given. */
	function prepared(
		piece: Equipment,
		controls: object,
		species: "skeleton" | "talos" = "skeleton",
	) {
		let { foe, game } = fight(piece, { species });
		run(game, 0.3, { controls });
		let [move] = game.room.foes;
		expect(move).toBe(foe);
		foe.action = { kind: "windup", time: 0, aim: { x: 0, y: 1 } };
		run(game, 0.1, { controls });
		return foe.action.kind === "windup" ? foe.action.time : Number.NaN;
	}

	test("foes nearby prepare their blows slower while it is up, and a boss less so", () => {
		let { foes, great } = UNIQUE.prophecy;
		let [named, plain] = both("prophecy", (piece) => prepared(piece, UP));
		expect(named / plain).toBeCloseTo(foes);
		let [down, usual] = both("prophecy", (piece) => prepared(piece, {}));
		expect(down).toBeCloseTo(usual);
		let [boss, free] = both("prophecy", (piece) => prepared(piece, UP, "talos"));
		expect(boss / free).toBeCloseTo(great);
	});

	test("a shot comes slower while it is up", () => {
		let [named, plain] = both("prophecy", (piece) => {
			let { game } = fight(piece);
			run(game, 0.3, { controls: UP });
			game.arrows.push({
				x: HERO.x - 60,
				y: HERO.y - 4,
				velocity: { x: 100, y: 0 },
				power: 1,
				returned: false,
			});
			run(game, 0.2, { controls: UP });
			return game.arrows[0]!.x - (HERO.x - 60);
		});
		expect(named / plain).toBeCloseTo(UNIQUE.prophecy.shots);
	});
});

describe("the Charge of Hercules", () => {
	/** Presses the roll with the shield up or down, and lets it end. */
	function rush(game: Game, controls: object): void {
		game.hero.facing = "up";
		run(game, 0.3, { controls });
		run(game, 0.05, { controls: { ...controls, dodge: true } });
	}

	test("the roll is a lunge at once while it is up, and a roll again once it is down", () => {
		let kinds = both("charge", (piece) => {
			let { game } = fight(piece);
			rush(game, UP);
			let up = game.hero.action.kind;
			run(game, 1);
			rush(game, {});
			return [up, game.hero.action.kind];
		});
		expect(kinds).toEqual([
			["ram", "dodge"],
			["dodge", "dodge"],
		]);
	});

	test("it throws down whoever is ahead, keeps the shield up and costs more than a roll", () => {
		let { foe, game, rest } = fight(pieceNamed("charge"), {
			others: [{ x: HERO.x, y: HERO.y + 30 }],
		});
		rush(game, UP);
		run(game, 0.3, { controls: UP });
		expect(foe.y).toBeLessThan(AHEAD.y);
		expect(foe.action.kind).toBe("stagger");
		expect(foe.life).toBe(500);
		expect(rest[0]!.action.kind).not.toBe("stagger");
		expect(game.hero.y).toBeLessThan(HERO.y - 20);
		expect(game.hero.guard).toBeGreaterThan(UNIQUE.charge.time);
	});

	test("it costs more stamina than a roll", () => {
		let [lunge, roll] = both("charge", (piece) => {
			let { game } = fight(piece);
			rush(game, UP);
			return game.hero.stamina;
		});
		expect(lunge).toBeLessThan(roll);
	});

	test("it stops against a boss, who stays on their feet", () => {
		let { foe, game } = fight(pieceNamed("charge"), { species: "talos" });
		rush(game, UP);
		expect(game.hero.action.kind).toBe("free");
		expect(foe.action.kind).not.toBe("stagger");
	});

	test("without stamina there is no lunge", () => {
		let { game } = fight(pieceNamed("charge"));
		game.hero.stamina = 2;
		run(game, 0.05, { controls: { ...UP, dodge: true } });
		expect(game.hero.action.kind).toBe("free");
	});
});

describe("the Targe of Chiron", () => {
	test("a well-timed block closes a wound once on each floor", () => {
		let wounds = both("chiron", (piece) => {
			let { game } = fight(piece);
			game.hero.wounds = 2;
			guard(game, "late");
			let late = game.hero.wounds;
			run(game, 0.2);
			guard(game, "early");
			let first = game.hero.wounds;
			run(game, 0.2);
			guard(game, "early");
			return [late, first, game.hero.wounds];
		});
		expect(wounds).toEqual([
			[2, 1, 1],
			[2, 2, 2],
		]);
	});
});
