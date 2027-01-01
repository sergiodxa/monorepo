/**
 * What the shields that give something back do, played with the buttons: each one is compared with the same shield
 * without its name, in the moment it is made for and out of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";
import type { ArrowLook, Equipment, Foe, UniqueId } from "../types";

import { run } from "../../../test/foes";
import { pieceNamed, unnamed } from "../../../test/named";
import { fight, guard, HERO } from "../../../test/named-fights";
import { DRINK_TIME, UNIQUE } from "../balance";
import { markPath } from "../foes/marks";
import { blowOf } from "../last-blow";

/** The same moment with the shield and without its name. */
function both<T>(unique: UniqueId, act: (piece: Equipment) => T): [T, T] {
	return [act(pieceNamed(unique)), act(unnamed(unique))];
}

/** The names of what has happened in a game since the last time. */
function kinds(game: Game): string[] {
	return game.takeEvents().map(({ kind }) => kind);
}

/** A light blow of a foe from the front. */
function blow(game: Game, foe: Foe): void {
	let by = blowOf(game.room, foe);
	game.strikeHero({ power: 0.5, direction: { x: 0, y: 1 }, by });
}

/** Raises the shield for long enough that it only blocks. */
function raise(game: Game): void {
	game.hero.facing = "up";
	run(game, 0.6, { controls: { left: true } });
}

/** Raises the shield and takes a blow of a foe just in time, and lowers it, answering what happened. */
function parry(game: Game, foe: Foe): string[] {
	game.hero.facing = "up";
	run(game, 0.05, { controls: { left: true } });
	blow(game, foe);
	return run(game, 0.05);
}

describe("the Clipeus of Augustus", () => {
	/** The stamina there is right after lowering the shield that stopped some blows. */
	function lowered(piece: Equipment, blows: number): number {
		let { foe, game } = fight(piece);
		raise(game);
		for (let one = 0; one < blows; one++) blow(game, foe);
		game.hero.stamina = 10;
		game.hero.breath = 9;
		run(game, 0.05, { controls: { left: true } });
		expect(game.hero.stamina).toBeCloseTo(10);
		run(game, 0.05);
		return game.hero.stamina - 10;
	}

	test("gives back stamina once lowered for each blow it stopped, up to some", () => {
		let { each, most } = UNIQUE.augustus;
		for (let [blows, count] of [
			[0, 0],
			[1, 1],
			[3, 3],
			[most + 3, most],
		] as const) {
			let [named, plain] = both("augustus", (piece) => lowered(piece, blows));
			expect(named, `${blows}`).toBeCloseTo(each * count);
			expect(plain, `${blows}`).toBeCloseTo(0);
		}
	});

	test("gives nothing when a blow breaks through it, and begins again", () => {
		let { foe, game } = fight(pieceNamed("augustus"));
		raise(game);
		blow(game, foe);
		game.hero.stamina = 0;
		game.strikeHero({ power: 3, direction: { x: 0, y: 1 } });
		expect(game.hero.action.kind).toBe("stagger");
		expect(run(game, 1.5)).not.toContain("repaid");
		game.hero.stamina = 60;
		raise(game);
		blow(game, foe);
		expect(run(game, 0.05)).toContain("repaid");
	});
});

describe("the Moon of the Lake", () => {
	/** The mana gained by stopping a shot of a foe. */
	function stopping(piece: Equipment, look: ArrowLook, time = 0.6): number {
		let { foe, game } = fight(piece);
		game.magic.mana = 5;
		game.hero.facing = "up";
		run(game, time, { controls: { left: true } });
		let before = game.magic.mana;
		game.arrows.push({
			x: HERO.x,
			y: HERO.y - 12,
			velocity: { x: 0, y: 60 },
			power: 0.5,
			returned: false,
			by: blowOf(game.room, foe),
			look,
		});
		run(game, 0.02, { controls: { left: true } });
		return game.magic.mana - before;
	}

	test("gives mana for each spell it stops, just in time or not", () => {
		for (let look of ["fire", "ice", "bolt", "gloom"] as const) {
			let [named, plain] = both("lake", (piece) => stopping(piece, look));
			expect(named - plain, look).toBeCloseTo(UNIQUE.lake);
		}
		let [named, plain] = both("lake", (piece) => stopping(piece, "fire", 0.03));
		expect(named - plain).toBeCloseTo(UNIQUE.lake);
	});

	test("gives none for arrows, venom or blows", () => {
		for (let look of ["arrow", "stone", "venom"] as const) {
			let [named, plain] = both("lake", (piece) => stopping(piece, look));
			expect(named, look).toBeCloseTo(plain);
		}
		let { game } = fight(pieceNamed("lake"));
		guard(game, "late");
		expect(kinds(game)).not.toContain("absorbed");
	});

	test("takes in a spell that lands on the floor, once, and not a stomp", () => {
		let under = (kind: "ice" | "slam") => {
			let { foe, game } = fight(pieceNamed("lake"));
			raise(game);
			let at = { x: HERO.x, y: HERO.y - 6 };
			let mark = { kind, radius: 20, lands: 0.05, lasts: 0.3, power: 0.02, effects: null };
			markPath(foe, mark, at);
			let happened = run(game, 0.5, { controls: { left: true } });
			expect(happened).toContain("blocked");
			return happened.filter((one) => one === "absorbed");
		};
		expect(under("ice")).toHaveLength(1);
		expect(under("slam")).toHaveLength(0);
	});
});

describe("the Buckler of Panacea", () => {
	test("closes a wound in three parts, with the blocks in time of several foes", () => {
		let [named, plain] = both("panacea", (piece) => {
			let { foe, game, rest } = fight(piece, {
				others: [
					{ x: 60, y: 60 },
					{ x: 250, y: 60 },
				],
			});
			game.hero.wounds = 2;
			let happened: string[] = [];
			let left = [foe, ...rest].map((one) => {
				for (let time = 0; time < UNIQUE.panacea.each; time++) happened.push(...parry(game, one));
				return game.hero.wounds;
			});
			return { left, soothed: happened.filter((one) => one === "soothed").length };
		});
		expect(named).toEqual({ left: [2, 2, 1], soothed: 2 });
		expect(plain).toEqual({ left: [2, 2, 2], soothed: 0 });
	});

	test("counts only some blocks of the same foe, none that are late and none without a wound", () => {
		let { foe, game } = fight(pieceNamed("panacea"));
		let happened: string[] = [];
		for (let time = 0; time < 9; time++) happened.push(...parry(game, foe));
		game.hero.wounds = 1;
		for (let time = 0; time < 9; time++) {
			raise(game);
			blow(game, foe);
			game.hero.stamina = 60;
			happened.push(...run(game, 0.05));
		}
		expect(happened).toContain("blocked");
		expect(happened).not.toContain("soothed");
		for (let time = 0; time < 30; time++) happened.push(...parry(game, foe));
		expect(happened.filter((one) => one === "soothed")).toHaveLength(1);
		expect(game.hero.wounds).toBe(1);
	});
});

describe("the Targe of Hebe", () => {
	/** The seconds a potion takes, with the shield up or down. */
	function drinking(piece: Equipment, left: boolean): { seconds: number; isUp: boolean } {
		let { game } = fight(piece);
		game.hero.wounds = 2;
		game.progress.belt.potions = 2;
		raise(game);
		run(game, 0.02, { controls: { left, item: true } });
		let isUp = game.hero.guard !== null;
		let seconds = 0;
		while (game.hero.wounds === 2 && seconds < 5) {
			run(game, 0.05, { controls: { left } });
			seconds += 0.05;
		}
		return { seconds, isUp };
	}

	test("a potion is drunk twice as fast behind it, which stays up", () => {
		let [named, plain] = both("hebe", (piece) => drinking(piece, true));
		expect(named.isUp).toBe(true);
		expect(plain.isUp).toBe(false);
		expect(named.seconds).toBeCloseTo(DRINK_TIME.potion / UNIQUE.hebe, 0.5);
		expect(plain.seconds / named.seconds).toBeCloseTo(UNIQUE.hebe, 0);
	});

	test("changes nothing while it is down", () => {
		let [named, plain] = both("hebe", (piece) => drinking(piece, false));
		expect(named).toEqual(plain);
	});

	test("a blow it stops does not take the potion away", () => {
		let { foe, game } = fight(pieceNamed("hebe"));
		game.hero.wounds = 2;
		game.progress.belt.potions = 2;
		raise(game);
		run(game, 0.2, { controls: { left: true, item: true } });
		expect(game.hero.action.kind).toBe("drink");
		blow(game, foe);
		run(game, 1, { controls: { left: true } });
		expect(game.hero.wounds).toBe(1);
		expect(game.progress.belt.potions).toBe(1);
	});
});
