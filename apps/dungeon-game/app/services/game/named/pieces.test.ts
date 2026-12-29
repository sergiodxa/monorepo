/**
 * What the third legendary piece of each kind does, played with the buttons: every one is compared with the same
 * piece without its name, in the moment it is made for and out of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";
import type { Equipment, Foe, UniqueId } from "../types";

import { run } from "../../../test/foes";
import { startGame } from "../../../test/game";
import { pieceNamed, unnamed, wearing } from "../../../test/named";
import {
	AHEAD,
	HERO,
	ally,
	cast,
	fell,
	fight,
	gain,
	guard,
	still,
	tap,
} from "../../../test/named-fights";
import { callAlly } from "../allies/company";
import { hitFoe, strikeAlly } from "../allies/hits";
import { ODIN, UNIQUE } from "../balance";
import { runedFor } from "../favors";
import { mindOf } from "../foes/mind";
import { statsAt } from "../magic/spells";

import { featsOf } from "./feats";

/** A hit of the right hand from below. */
const HIT = { power: 9, direction: { x: 0, y: -1 }, hand: "right" } as const;

/** What a weapon hit with nothing else to it does. */
function strike(game: Game, foe: Foe): void {
	game.strikeFoe(foe, HIT);
}

/** The same fight with the piece and without its name. */
function both<T>(unique: UniqueId, act: (piece: Equipment) => T): [T, T] {
	return [act(pieceNamed(unique)), act(unnamed(unique))];
}

/** The last hit of a chain of the right hand, on a foe that is put back in its place. */
function finish(game: Game, foe: Foe, power = 9): void {
	game.hero.chain = { right: 3, left: 0, time: 9 };
	game.strikeFoe(foe, { ...HIT, power, isLast: true });
}

/** Hits through a whole chain of blows, until something is true. */
function chain(game: Game, foe: Foe, until: () => boolean): void {
	for (let one = 0; one < 9 && !until(); one++) {
		Object.assign(foe, AHEAD);
		Object.assign(game.hero, HERO, { facing: "up", stamina: 60 });
		tap(game, "right", 0.3);
	}
}

describe("the weapons", () => {
	test("the dagger of Medea hits harder whoever is poisoned, burning or slowed", () => {
		expect(gain("medea", strike)).toBeCloseTo(1);
		for (let ailment of ["poisoned", "burning", "slowed"] as const) {
			let sick = (game: Game, boss: Foe) => {
				boss[ailment] = 3;
				strike(game, boss);
			};
			expect(gain("medea", sick), ailment).toBeCloseTo(UNIQUE.medea);
		}
	});

	test("the sword of Spartacus hits harder with each foe awake around, up to some", () => {
		let { each, most, radius } = UNIQUE.spartacus;
		let among = (count: number, far = 30) => {
			let others = Array.from({ length: count - 1 }, () => ({ x: HERO.x + far, y: HERO.y }));
			return gain("spartacus", strike, { others });
		};
		expect(among(1)).toBeCloseTo(1 + each);
		expect(among(3)).toBeCloseTo(1 + each * 3);
		expect(among(9)).toBeCloseTo(1 + each * most);
		expect(among(3, radius + 20)).toBeCloseTo(1 + each);
	});

	test("the last hit of a chain of the sword of Nuada dazzles everyone around", () => {
		let { game, foe, rest } = fight(pieceNamed("nuada"), {
			others: [
				{ x: AHEAD.x + UNIQUE.nuada.radius - 5, y: AHEAD.y },
				{ x: AHEAD.x + UNIQUE.nuada.radius + 15, y: AHEAD.y },
			],
		});
		strike(game, foe);
		expect(mindOf(foe).lost).toBe(0);
		chain(game, foe, () => mindOf(foe).lost > 0);
		expect(mindOf(foe).lost).toBeGreaterThan(0);
		expect(rest.map((one) => mindOf(one).lost > 0)).toEqual([true, false]);
	});

	test("a heavy blow costs nothing for five seconds after Joyeuse brings a foe down, and only one", () => {
		let { foe, game, rest } = fight(pieceNamed("joyeuse"), { others: [{ x: 172, y: 107 }] });
		let spent = () => {
			game.hero.action = { kind: "free" };
			game.hero.stamina = 60;
			run(game, 0.02, { controls: { left: true } });
			let cost = 60 - game.hero.stamina;
			run(game, 0.02);
			return cost;
		};
		rest[0]!.life = 1e6;
		expect(spent()).toBeGreaterThan(0);
		foe.life = 0.01;
		strike(game, foe);
		expect(featsOf(game.hero).eased).toBeCloseTo(UNIQUE.joyeuse);
		expect(spent()).toBe(0);
		expect(spent()).toBeGreaterThan(0);

		featsOf(game.hero).eased = 0.1;
		run(game, 0.3);
		expect(spent()).toBeGreaterThan(0);
	});

	test("every third foe the club of the Dagda fells closes a part of a wound", () => {
		let { game } = fight(pieceNamed("dagda"));
		let [model] = game.room.foes;
		let { every, share } = UNIQUE.dagda;
		let fellOne = (id: number) => {
			let next = { ...structuredClone({ ...model!, mind: undefined }), id, life: 0.01 } as Foe;
			game.room.foes.push(next);
			strike(game, next);
		};
		game.hero.wounds = 2;
		let needed = Math.round(every / share);
		for (let id = 100; id < 99 + needed; id++) fellOne(id);
		expect(game.hero.wounds).toBe(2);
		fellOne(500);
		expect(game.hero.wounds).toBe(1);
	});

	test("the lance of Don Quixote hits harder the longer the run was, up to a limit", () => {
		let { each, every, most } = UNIQUE.quixote;
		let after = (ran: number) =>
			gain("quixote", (game, boss) => {
				featsOf(game.hero).ran = ran;
				strike(game, boss);
			});
		expect(after(every - 1)).toBeCloseTo(1);
		expect(after(every * 2)).toBeCloseTo(1 + each * 2);
		expect(after(every * 50)).toBeCloseTo(1 + each * most);
	});

	test("a run counts until the character stops, and through the blow it ends in", () => {
		let { foe, game } = fight(pieceNamed("quixote"));
		Object.assign(foe, { x: 280, y: 200 });
		run(game, 0.6, { controls: { move: { x: -1, y: 0 }, run: true } });
		let { ran } = featsOf(game.hero);
		expect(ran).toBeGreaterThan(UNIQUE.quixote.every);
		run(game, 0.05, { controls: { move: { x: -1, y: 0 }, run: true, right: true } });
		expect(featsOf(game.hero).ran).toBeGreaterThanOrEqual(ran);
		run(game, 1);
		expect(featsOf(game.hero).ran).toBe(0);
	});

	test("the last hit of a chain of the trident of Triton leaves a puddle that slows", () => {
		let { foe, game, rest } = fight(pieceNamed("triton"), { others: [{ x: 60, y: 60 }] });
		chain(game, foe, () => game.workings.length > 0);
		expect(game.workings.map(({ leaves }) => leaves.kind)).toEqual(["puddle"]);
		let [puddle] = game.workings;
		run(game, 0.1);
		expect(rest[0]!.slowed).toBe(0);
		Object.assign(rest[0]!, { x: puddle!.x, y: puddle!.y });
		run(game, 0.6);
		expect(rest[0]!.slowed).toBeGreaterThan(0);
		run(game, UNIQUE.triton.lasts);
		expect(game.workings).toHaveLength(0);
	});

	test("the second arrow of Robin Hood in a row on the same foe hits twice as hard", () => {
		let last = (order: ReadonlyArray<number>) =>
			gain(
				"robin",
				(game, boss) => {
					let { life } = boss;
					for (let foe of order) {
						let one = foe === 0 ? boss : game.room.foes[foe]!;
						boss.life = life;
						game.hero.combo = { hits: 0, time: 0 };
						game.hero.shots = (game.hero.shots ?? 0) + 1;
						game.strikeFoe(one, { ...HIT, power: 5 });
					}
				},
				{ others: [{ x: 200, y: 107 }] },
			);
		expect(last([0])).toBeCloseTo(1);
		expect(last([0, 0])).toBeCloseTo(UNIQUE.robin);
		expect(last([0, 0, 0])).toBeCloseTo(1);
		expect(last([0, 0, 0, 0])).toBeCloseTo(UNIQUE.robin);
		expect(last([0, 1, 0])).toBeCloseTo(1);
	});

	test("the last stone of a chain of Ayar Cachi opens a crack that hurts whoever is ahead", () => {
		let { length, radius } = UNIQUE.ayar;
		let others = [
			{ x: AHEAD.x, y: AHEAD.y - length + 10 },
			{ x: AHEAD.x + radius + 20, y: AHEAD.y - 20 },
		];
		let hurt = (isLast: boolean) => {
			let { foe, game, rest } = fight(pieceNamed("ayar"), { others });
			game.strikeFoe(foe, { ...HIT, isLast });
			run(game, 0.5);
			return rest.map(({ life }) => life < 500);
		};
		expect(hurt(true)).toEqual([true, false]);
		expect(hurt(false)).toEqual([false, false]);
	});

	test("the disc of the Discobolus flies further and wider the longer the throw is charged", () => {
		let thrown = (piece: Equipment, seconds: number) => {
			let { game } = fight(piece);
			game.room.foes = [];
			run(game, seconds, { controls: { right: true } });
			run(game, 0.4, { until: () => game.arrows.length > 0 });
			let { disc, range } = game.arrows[0]!.shot!;
			return { range, wide: disc!.wide ?? 1 };
		};
		let [long, plain] = both("discobolus", (piece) => thrown(piece, 3));
		expect(long.range / plain.range).toBeCloseTo(1 + UNIQUE.discobolus.range, 1);
		expect(long.wide).toBeCloseTo(1 + UNIQUE.discobolus.wide);
		expect(plain.wide).toBe(1);
		let half = thrown(pieceNamed("discobolus"), 1);
		expect(half.wide).toBeGreaterThan(1);
		expect(half.wide).toBeLessThan(long.wide);
	});

	test("a foe the fists of Enkidu push into another one hurts it", () => {
		let hurt = (piece: Equipment) => {
			let { game, rest } = fight(piece, { others: [{ x: AHEAD.x, y: AHEAD.y - 24 }] });
			strike(game, game.room.foes[0]!);
			run(game, 0.4);
			return 500 - rest[0]!.life;
		};
		let [named, plain] = both("enkidu", hurt);
		expect(plain).toBe(0);
		expect(named).toBeGreaterThan(0);
	});

	test("the last hit of a chain of the scepter of Midas turns a foe to gold, which leaves coins if it falls so", () => {
		let { foe, game } = fight(pieceNamed("midas"));
		let { coins } = game.progress;
		chain(game, foe, () => mindOf(foe).gilded > 0);
		expect(foe.action.kind).toBe("stagger");
		fell(game, foe, () => strike(game, foe));
		expect(game.progress.coins).toBeGreaterThan(coins);
	});

	test("a foe out of its gold leaves none, and a boss never turns", () => {
		let { foe, game } = fight(pieceNamed("midas"));
		let { coins } = game.progress;
		chain(game, foe, () => mindOf(foe).gilded > 0);
		still(foe);
		run(game, UNIQUE.midas.lasts + 0.1);
		still(foe);
		fell(game, foe, () => strike(game, foe));
		expect(game.progress.coins).toBe(coins);

		let boss = fight(pieceNamed("midas"), { species: "talos" });
		finish(boss.game, boss.foe, 1);
		expect(mindOf(boss.foe).gilded).toBe(0);
	});
});

describe("the other hand", () => {
	test("the first swing after a well-timed block with the shield of Arthur hits twice as hard, whoever it reaches", () => {
		let after = (time: "early" | "late", swings: number[]) =>
			gain("arthur", (game, boss) => {
				boss.x = 300;
				guard(game, time);
				game.hero.combo = { hits: 0, time: 0 };
				let before = boss.life;
				for (let swing of swings.slice(0, -1)) game.strikeFoe(boss, { ...HIT, swing });
				boss.life = before;
				boss.action = { kind: "rest", time: 0, length: 9 };
				game.strikeFoe(boss, { ...HIT, swing: swings.at(-1)! });
			});
		expect(after("early", [71])).toBeCloseTo(UNIQUE.arthur.power);
		expect(after("early", [71, 71])).toBeCloseTo(UNIQUE.arthur.power);
		expect(after("early", [71, 72])).toBeCloseTo(1);
		expect(after("late", [71])).toBeCloseTo(1);
	});

	test("the book of the nights pays with stamina for the mana a spell lacks", () => {
		let { mana } = statsAt("fireball", 1);
		let left = (piece: Equipment, stamina: number) => {
			let { game } = fight(piece, { spell: "fireball" });
			game.magic.mana = mana - 4;
			game.hero.stamina = stamina;
			let { affordable } = game.magic.status(0)!;
			run(game, 0.03, { controls: { spells: [true] } });
			run(game, 0.02);
			return { affordable, stamina: game.hero.stamina, went: game.magic.mana < mana - 4 };
		};
		let [named, plain] = both("nights", (piece) => left(piece, 60));
		expect(plain).toMatchObject({ affordable: false, went: false });
		expect(plain.stamina).toBeGreaterThanOrEqual(60);
		expect(named).toMatchObject({ affordable: true, went: true });
		expect(named.stamina).toBeLessThan(60 - 2 * UNIQUE.nights);
		expect(left(pieceNamed("nights"), 4 * UNIQUE.nights - 1).affordable).toBe(false);
	});

	test("the bolts of a spell go through the first foe with the orb of Morgana", () => {
		let hurt = (piece: Equipment) => {
			let others = [24, 48].map((far) => ({ x: AHEAD.x, y: AHEAD.y - far }));
			let { foe, game, rest } = fight(piece, { others: others.slice(0, 1), spell: "spark" });
			cast(game, 1);
			return [foe, ...rest].map(({ life }) => life < 500);
		};
		let [named, plain] = both("morgana", hurt);
		expect(plain[0]).toBe(true);
		expect(named).toEqual([true, true]);
		expect(plain[1]).toBe(false);
	});

	test("an ally comes with a shield for the first blow with the crystal skull", () => {
		let after = (piece: Equipment) => {
			let { game } = fight(piece);
			game.room.foes = [];
			callAlly(game, "warrior", { x: 160, y: 118 }, { isWoven: false, level: 1 });
			let [one] = game.allies;
			run(game, 1.5);
			let blow = { power: 3, direction: { x: 0, y: 1 } };
			strikeAlly(game, one!, blow);
			let first = one!.life;
			run(game, 2);
			strikeAlly(game, one!, { ...blow, power: 9 });
			return [first, one!.life];
		};
		let [named, plain] = both("crystal", after);
		expect(plain[0]).toBeLessThan(1);
		expect(named[0]).toBe(1);
		expect(named[1]).toBeLessThan(1);
	});

	test("one of every few hits of the allies makes a foe dance with the horn of Oberon", () => {
		let { foe, game } = fight(pieceNamed("oberon"));
		let one = ally(game);
		let dances: boolean[] = [];
		for (let hit = 0; hit < UNIQUE.oberon.every; hit++) {
			still(foe);
			hitFoe(game, one, foe, { direction: { x: 0, y: -1 } });
			dances.push(mindOf(foe).dancing > 0);
		}
		expect(dances.indexOf(true)).toBe(UNIQUE.oberon.every - 1);
		expect(foe.action).toMatchObject({ kind: "stagger" });
	});

	test("a rune marks the foe and the closest one with the Rosetta Stone, whoever the god is", () => {
		let marked = (piece: Equipment) => {
			let others = [
				{ x: AHEAD.x + 60, y: AHEAD.y },
				{ x: AHEAD.x - 75, y: AHEAD.y },
			];
			let { foe, game, rest } = fight(piece, { others, spell: "blast-rune" });
			cast(game, 1);
			return [foe, ...rest].map((one) => runedFor(one) > 0);
		};
		let [named, plain] = both("rosetta", marked);
		expect(named).toEqual([true, true, false]);
		expect(plain).toEqual([false, false, false]);
	});

	test("the mark of the Rosetta Stone is read by the next blow", () => {
		let read = (game: Game, boss: Foe) => {
			mindOf(boss).cooldowns.set("runed", ODIN.time);
			strike(game, boss);
		};
		expect(gain("rosetta", read)).toBeGreaterThan(1.3);
	});

	test("mana comes back faster with the iron mask while a foe is fooled", () => {
		let recovery = (piece: Equipment, isFooled: boolean) => {
			let { foe, game } = fight(piece);
			foe.action = { kind: "hunt", time: 0 };
			if (isFooled) mindOf(foe).lost = 5;
			return game.magicStats.recovery;
		};
		let [named, plain] = both("ironmask", (piece) => recovery(piece, true));
		expect(named / plain).toBeCloseTo(UNIQUE.ironmask);
		expect(recovery(pieceNamed("ironmask"), false)).toBeCloseTo(plain);
	});
});

describe("what is worn", () => {
	test("everything costs less stamina under the headdress of Moctezuma, without wounds", () => {
		let { moctezuma } = UNIQUE;
		let cost = (piece: Equipment, wounds: number) => {
			let game = startGame(1);
			let before = game.effects.cost;
			Object.assign(game.progress.gear, wearing(piece));
			game.hero.wounds = wounds;
			return game.effects.cost / before;
		};
		expect(cost(pieceNamed("moctezuma"), 0)).toBeCloseTo(moctezuma);
		expect(cost(pieceNamed("moctezuma"), 1)).toBeCloseTo(1);
		expect(cost(unnamed("moctezuma"), 0)).toBeCloseTo(1);
	});

	test("whoever wounds the character in the mail of Beowulf takes more for some seconds", () => {
		let { lasts, power } = UNIQUE.beowulf;
		let after = (seconds: number, by: (boss: Foe) => number) =>
			gain("beowulf", (game, boss) => {
				let { life } = boss;
				game.hero.safe = 0;
				let hit = { power: 9, direction: { x: 0, y: 1 }, effects: { pierce: 1 } };
				game.strikeHero({
					...hit,
					by: { by: "foe", id: by(boss), species: boss.species },
				} as never);
				expect(game.hero.wounds).toBeGreaterThan(0);
				boss.action = { kind: "rest", time: 0, length: 99 };
				run(game, seconds);
				boss.life = life;
				strike(game, boss);
			});
		expect(after(0, ({ id }) => id)).toBeCloseTo(power);
		expect(after(0, () => 999)).toBeCloseTo(1);
		expect(after(lasts + 0.1, ({ id }) => id)).toBeCloseTo(1);
	});

	test("the second of two rolls in a row costs nothing in the boots of Puss in Boots, and the third does", () => {
		let costs = (piece: Equipment) => {
			let { game } = fight(piece);
			game.room.foes = [];
			return [1, 2, 3].map(() => {
				game.hero.stamina = 60;
				run(game, 0.03, { controls: { dodge: true, move: { x: 1, y: 0 } } });
				let cost = 60 - game.hero.stamina;
				run(game, 1, { until: () => game.hero.action.kind === "free" });
				return cost > 0;
			});
		};
		let [named, plain] = both("puss", costs);
		expect(named).toEqual([true, false, true]);
		expect(plain).toEqual([true, true, true]);
	});

	test("the first potion of each floor stays on the belt with the ring of Aladdin", () => {
		let { game } = fight(pieceNamed("aladdin"));
		let { belt } = game.progress;
		let drinkOne = () => {
			game.hero.wounds = 1;
			game.hero.action = { kind: "drink", time: 0, potion: "potion" };
			run(game, 4, { until: () => game.hero.action.kind === "free" });
			expect(game.hero.wounds).toBe(0);
			return JSON.stringify(belt);
		};
		let full = JSON.stringify(belt);
		expect(drinkOne()).toBe(full);
		expect(game.trip.wished).toEqual([game.floor]);
		expect(drinkOne()).not.toBe(full);
	});

	test("the first spell in each room costs no mana with the necklace of Freya", () => {
		let { game } = fight(pieceNamed("freya"), { spell: "fireball" });
		let spent = () => {
			game.magic.mana = 40;
			run(game, 0.05, { controls: { spells: [true] } });
			run(game, 0.02);
			let isSpent = game.magic.mana < 40;
			run(game, 2.5);
			return isSpent;
		};
		expect([spent(), spent()]).toEqual([false, true]);
		let { room } = game;
		game.rooms[game.current] = { ...room };
		expect(spent()).toBe(false);
	});

	test("the basic spells cost nothing for a while after a great one with the staff of Merlin", () => {
		let { game } = fight(pieceNamed("merlin"), { spell: "fireball" });
		game.progress.magic.slots[1] = { spell: "meteor", level: 1, uses: 0 };
		let price = () => game.magic.status(0)!.mana;
		let whole = price();
		expect(whole).toBeGreaterThan(0);
		game.magic.mana = 200;
		run(game, 1.6, { controls: { spells: [false, true] } });
		run(game, 0.5, { until: () => price() === 0 });
		expect(price()).toBe(0);
		expect(game.magic.status(1)!.mana).toBeGreaterThan(0);
		run(game, UNIQUE.merlin + 0.1);
		expect(price()).toBe(whole);
	});
});
