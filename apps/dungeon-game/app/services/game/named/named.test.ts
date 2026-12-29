/**
 * What each piece with a name does, played with the buttons: every one is compared with the same piece without
 * its name, in the moment it is made for and, where it matters, out of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { AllyKind } from "../allies/kinds/index";
import type { SpellEffect, SpellId } from "../magic/spells";
import type { Controls, Equipment, Foe, FoeSpecies, Hand, UniqueId, Vector } from "../types";

import { createFight, run } from "../../../test/foes";
import { pieceNamed, unnamed, wearing } from "../../../test/named";
import { callAlly } from "../allies/company";
import { hitFoe, strikeAlly } from "../allies/hits";
import { ALLY_KINDS } from "../allies/kinds/index";
import { createAlly } from "../allies/state";
import { UNIQUE } from "../balance";
import { Game } from "../engine";
import { mindOf } from "../foes/mind";
import { isAwake, isLost, turningPointOf } from "../foes/state";
import { plainWeapon } from "../gear";
import { UNIQUE_PIECES } from "../items";
import { bestow } from "../magic/boons";
import { SPELLBOOK } from "../magic/spells";
import { UNIQUES } from "../types";
import { noiseOf } from "../weapons/noise";

import { NAMED } from "./powers";

/** Where the character and the foe in front of it stand in every fight of this file. */
const HERO = { x: 160, y: 125 };
const AHEAD = { x: 160, y: 107 };

/** What a fight of this file has besides the piece. */
interface Setting {
	species?: FoeSpecies;
	/** Where other foes like the first one stand. */
	others?: ReadonlyArray<Vector>;
	spell?: SpellId;
	level?: number;
}

/** Leaves a foe standing where it is, with no armor and more life than any test takes. */
function still(foe: Foe): void {
	foe.shield = null;
	foe.armor = { protection: 0, condition: 0 };
	foe.life = 500;
	foe.action = { kind: "rest", time: 0, length: 99 };
}

/** A character with a piece in use in front of a foe that stands still. */
function fight(
	piece: Equipment,
	{ level = 1, others = [], species = "skeleton", spell }: Setting = {},
): { foe: Foe; game: Game; rest: Foe[] } {
	let fighters = [AHEAD, ...others].map((at) => ({ species, at }));
	let game = createFight(fighters, { at: HERO, awake: true });
	Object.assign(game.progress.gear, wearing(piece));
	if (spell !== undefined) game.progress.magic.slots[0] = { spell, level, uses: 0 };
	for (let foe of game.room.foes) still(foe);
	game.hero.stamina = 60;
	let [foe, ...rest] = game.room.foes;
	return { foe: foe!, game, rest };
}

/** Presses an attack once, and lets it end. */
function tap(game: Game, hand: Hand = "right", seconds = 0.4): void {
	run(game, 0.05, { controls: { [hand]: true } });
	run(game, seconds);
}

/** Casts the spell of the first button, and lets it land. */
function cast(game: Game, seconds = 0.6): void {
	game.magic.mana = 40;
	let [slot] = game.progress.magic.slots;
	run(game, SPELLBOOK[slot!.spell].numbers.chant + 0.05, { controls: { spells: [true] } });
	run(game, seconds);
}

/** The power that reaches a foe from what is done in a fight, told by a boss, whose bar loses it in proportion. */
function lost(
	piece: Equipment,
	act: (game: Game, boss: Foe) => void,
	setting: Setting = {},
): number {
	let { foe, game } = fight(piece, { ...setting, species: "talos" });
	mindOf(foe).phase = mindOf(foe).second;
	mindOf(foe).toughness = 90;
	mindOf(foe).protection = 0;
	foe.life = turningPointOf(foe) - 0.01;
	let before = foe.life;
	act(game, foe);
	return before - foe.life;
}

/** How many times harder a piece hits than the same one without its name. */
function gain(unique: UniqueId, act: (game: Game, boss: Foe) => void, setting?: Setting): number {
	return lost(pieceNamed(unique), act, setting) / lost(unnamed(unique), act, setting);
}

/** Rolls through an attack and lands at the foot of the foe. */
function evade(game: Game): void {
	run(game, 0.05, { controls: { dodge: true, move: { x: 1, y: 0 } } });
	game.strikeHero({ power: 5, direction: { x: 0, y: 1 } });
	run(game, 1, { until: () => game.hero.action.kind === "free" });
	Object.assign(game.hero, HERO, { facing: "up" });
}

/** Holds the shield or the weapon up, and takes a hit from the front. */
function guard(
	game: Game,
	time: "early" | "late",
	controls: Partial<Controls> = { left: true },
): void {
	game.hero.facing = "up";
	run(game, time === "early" ? 0.05 : 0.6, { controls });
	game.strikeHero({ power: 2, direction: { x: 0, y: 1 } });
}

/** Takes a hit that nothing stops. */
function wounded(game: Game): void {
	game.hero.safe = 0;
	game.strikeHero({ power: 999, direction: { x: 0, y: 1 } });
}

/** Brings a foe down with one more hit of the weapon, or with a spell. */
function fell(game: Game, foe: Foe, act: (game: Game) => void = tap): void {
	foe.life = 0.01;
	act(game);
	expect(foe.life).toBeLessThanOrEqual(0);
}

/** Sets an ally beside the foe, ready to hit it. */
function ally(game: Game, kind: AllyKind = "warrior") {
	let one = createAlly(kind, { x: 160, y: 118 }, { level: 1 });
	one.action = { kind: "free", time: 0 };
	game.allies.push(one);
	return one;
}

test("every piece with a name does something of its own", () => {
	for (let unique of UNIQUES) {
		if (unique !== "gleipnir") expect(Object.keys(NAMED[unique]), unique).not.toHaveLength(0);
	}
});

test("each kind of equipment has one mythic piece and two legendary ones that luck finds", () => {
	let kinds = new Map<string, { legendary: number; mythic: number }>();
	for (let { isTrophy = false, rarity, ...piece } of Object.values(UNIQUE_PIECES)) {
		if (isTrophy) continue;
		let { type, ...rest } = piece;
		let kind = [type, ...Object.values(rest)].join(" ");
		let counts = kinds.get(kind) ?? { legendary: 0, mythic: 0 };
		counts[rarity]++;
		kinds.set(kind, counts);
	}
	expect(kinds.size).toBe(25);
	for (let [kind, counts] of kinds) expect(counts, kind).toEqual({ legendary: 2, mythic: 1 });
});

describe("on a hit", () => {
	test("the harpe wounds deeper whoever has not seen the character, or is stunned", () => {
		let bite = (unique: "harpe" | null, change: (foe: Foe) => void) => {
			let piece = unique === null ? unnamed("harpe") : pieceNamed(unique);
			let { foe, game } = fight(piece);
			change(foe);
			game.strikeFoe(foe, { power: 5, direction: { x: 0, y: -1 }, hand: "right" });
			return 500 - foe.life;
		};
		let sleeps = (foe: Foe) => void (foe.action = { kind: "idle", time: 0 });
		let reels = (foe: Foe) =>
			void (foe.action = { kind: "stagger", time: 0, length: 9, push: { x: 0, y: 0 } });
		expect(bite("harpe", sleeps) - bite(null, sleeps)).toBeCloseTo(UNIQUE.harpe.unaware);
		expect(bite("harpe", reels) - bite(null, reels)).toBeCloseTo(UNIQUE.harpe.open);
		expect(bite("harpe", () => {})).toBeCloseTo(bite(null, () => {}));
	});

	test("the last hit of a chain of the sword of Muramasa reaches who the blade does not", () => {
		let after = (hits: number) => {
			let { game, rest } = fight(pieceNamed("muramasa"), { others: [{ x: 178, y: 90 }] });
			for (let one = 0; one < hits; one++) tap(game, "right", 0.25);
			return 500 - rest[0]!.life;
		};
		expect(after(1)).toBe(0);
		expect(after(4)).toBeGreaterThan(0);
	});

	test("the sword of Damocles hits harder with a wound", () => {
		expect(gain("damocles", (game) => tap(game))).toBeCloseTo(1);
		let hurt = (game: Game) => {
			game.hero.wounds = 1;
			tap(game);
		};
		expect(gain("damocles", hurt)).toBeCloseTo(UNIQUE.damocles);
	});

	test("Fragarach hits harder after the other hand", () => {
		let second = (first: Hand) => (game: Game, boss: Foe) => {
			game.progress.gear.left = plainWeapon("other", "iron", "short-sword");
			tap(game, first, 0.3);
			boss.life = turningPointOf(boss) - 0.01;
			tap(game);
		};
		let after = (piece: Equipment, first: Hand) => {
			let taken = 0;
			lost(piece, (game, boss) => {
				second(first)(game, boss);
				taken = turningPointOf(boss) - 0.01 - boss.life;
			});
			return taken;
		};
		let [named, plain] = [pieceNamed("fragarach"), unnamed("fragarach")];
		expect(after(named, "left") / after(plain, "left")).toBeCloseTo(UNIQUE.fragarach);
		expect(after(named, "right") / after(plain, "right")).toBeCloseTo(1);
	});

	test("Excalibur hits harder without a wound, and lights further", () => {
		expect(gain("excalibur", (game) => tap(game))).toBeCloseTo(UNIQUE.excalibur.power);
		let hurt = (game: Game) => {
			game.hero.wounds = 1;
			tap(game);
		};
		expect(gain("excalibur", hurt)).toBeCloseTo(1);
		let light = (piece: Equipment) => fight(piece).game.effects.light;
		expect(light(pieceNamed("excalibur"))).toBeCloseTo(
			light(unnamed("excalibur")) * UNIQUE.excalibur.light,
		);
	});

	test("Durandal goes through armor that stops another sword, and never wears", () => {
		let hit = (piece: Equipment) => {
			let { foe, game } = fight(piece);
			let power = 0;
			foe.armor = { protection: 100, condition: 1 };
			game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 } });
			power = 100;
			foe.life = 500;
			foe.armor = { protection: power, condition: 1 };
			game.strikeFoe(foe, { power: 60, direction: { x: 0, y: -1 }, hand: "right" });
			let right = game.progress.gear.right!;
			return { condition: right.condition, taken: 500 - foe.life };
		};
		expect(hit(unnamed("durandal")).taken).toBe(0);
		expect(hit(unnamed("durandal")).condition).toBeLessThan(1);
		expect(hit(pieceNamed("durandal")).taken).toBeGreaterThan(0);
		expect(hit(pieceNamed("durandal")).condition).toBe(1);
	});

	test("the last hit of a chain of the sword of Surt sets on fire, and it hits harder whoever burns", () => {
		let { foe, game } = fight(pieceNamed("surt"));
		tap(game, "right", 0.6);
		expect(foe.burning).toBe(0);
		for (let one = 0; one < 6 && foe.burning === 0; one++) tap(game, "right", 0.15);
		expect(foe.burning).toBeGreaterThan(0);
		let burning = (game: Game, boss: Foe) => {
			boss.burning = 0.4;
			game.strikeFoe(boss, { power: 9, direction: { x: 0, y: -1 }, hand: "right" });
		};
		expect(gain("surt", burning)).toBeCloseTo(UNIQUE.surt.power);
	});

	test("Ascalon hits bosses and strong foes harder, and no other", () => {
		expect(gain("ascalon", (game) => tap(game, "right", 0.6))).toBeCloseTo(UNIQUE.ascalon);
	});

	test("the club of Hercules hits harder whoever is stunned", () => {
		let reels = (game: Game, boss: Foe) => {
			boss.action = { kind: "stagger", time: 0, length: 9, push: { x: 0, y: 0 } };
			tap(game, "right", 0.6);
		};
		expect(gain("hercules", reels)).toBeCloseTo(UNIQUE.hercules);
		expect(gain("hercules", (game) => tap(game, "right", 0.6))).toBeCloseTo(1);
	});

	test("the last hit of a chain of the trident is a wave that slows and pushes everyone it reaches", () => {
		let { foe, game, rest } = fight(pieceNamed("trident"), { others: [{ x: 172, y: 107 }] });
		tap(game, "right", 0.3);
		expect(foe.slowed).toBe(0);
		for (let one = 0; one < 4 && foe.slowed === 0; one++) {
			Object.assign(foe, AHEAD);
			Object.assign(rest[0]!, { x: 172, y: 107 });
			tap(game, "right", 0.3);
		}
		expect(foe.slowed).toBeGreaterThan(0);
		expect(rest[0]!.slowed).toBeGreaterThan(0);
	});

	test("the wave of the trident hits harder than the rest of its chain", () => {
		let strike = (step: number) => (game: Game, boss: Foe) => {
			game.hero.chain = { right: step, left: 0, time: 9 };
			run(game, 0.05, { controls: { right: true } });
			game.strikeFoe(boss, { power: 9, direction: { x: 0, y: -1 }, hand: "right" });
		};
		expect(gain("trident", strike(0))).toBeCloseTo(1);
		expect(gain("trident", strike(2))).toBeCloseTo(UNIQUE.trident.power);
	});

	test("the Trident of Amphitrite hits harder each foe a thrust reaches after the first", () => {
		let strike = (reached: number) => (game: Game, boss: Foe) =>
			game.strikeFoe(boss, { power: 9, direction: { x: 0, y: -1 }, hand: "right", reached });
		let { each, most } = UNIQUE.amphitrite;
		expect(gain("amphitrite", strike(1))).toBeCloseTo(1);
		expect(gain("amphitrite", strike(2))).toBeCloseTo(1 + each);
		expect(gain("amphitrite", strike(3))).toBeCloseTo(1 + each * most);
		expect(gain("amphitrite", strike(9))).toBeCloseTo(1 + each * most);
	});

	test("the first hit a foe takes from the trident of the Retiarius holds it, and the next ones do not", () => {
		let { foe, game } = fight(pieceNamed("retiarius"));
		tap(game);
		expect(foe.action).toMatchObject({ kind: "stagger" });
		run(game, UNIQUE.retiarius - 0.8);
		expect(foe.action.kind).toBe("stagger");
		run(game, 1.2);
		still(foe);
		Object.assign(foe, AHEAD);
		tap(game, "right", UNIQUE.retiarius - 0.8);
		expect(foe.action.kind).not.toBe("stagger");
	});

	test("Gáe Bulg hits harder a foe with half of its life or less", () => {
		let strike = (share: number) => (game: Game, boss: Foe) => {
			let start = boss.life;
			let life = turningPointOf(boss) * share;
			boss.life = life;
			game.strikeFoe(boss, { power: 9, direction: { x: 0, y: -1 }, hand: "right" });
			boss.life += start - life;
		};
		expect(gain("gaebulg", strike(1.5))).toBeCloseTo(1);
		expect(gain("gaebulg", strike(1))).toBeCloseTo(UNIQUE.gaebulg);
	});

	test("the Tathlum cuts short a foe about to attack, holds it and hurts the ones beside it", () => {
		let results = [
			{ isAttacking: true, isFull: true },
			{ isAttacking: true, isFull: false },
			{ isAttacking: false, isFull: true },
		].map(({ isAttacking, isFull }) => {
			let beside = { x: AHEAD.x + 16, y: AHEAD.y };
			let { foe, game, rest } = fight(pieceNamed("tathlum"), { others: [beside] });
			if (isAttacking) foe.action = { kind: "windup", time: 0, aim: { x: 0, y: 1 } };
			let before = rest[0]!.life;
			let hit = { power: 3, direction: { x: 0, y: -1 }, hand: "right", isFull } as const;
			game.strikeFoe(foe, hit);
			let isHeld = foe.action.kind === "stagger" && foe.action.length >= UNIQUE.tathlum.stun;
			return [isHeld, rest[0]!.life < before];
		});
		expect(results).toEqual([
			[true, true],
			[false, false],
			[false, false],
		]);
	});

	test("the last stone of the sling of Illapa slows everyone around the foe, and no other one does", () => {
		let slowed = [false, true].map((isLast) => {
			let { radius } = UNIQUE.waraka;
			let others = [radius - 5, radius + 5].map((far) => ({ x: AHEAD.x + far, y: AHEAD.y }));
			let { foe, game, rest } = fight(pieceNamed("waraka"), { others });
			game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 }, hand: "right", isLast });
			return [foe, ...rest].map((one) => one.slowed > 0);
		});
		expect(slowed).toEqual([
			[false, false, false],
			[true, true, false],
		]);
	});

	test("the Balearic sling hits harder the farther the foe is, up to a limit", () => {
		let { each, every, most } = UNIQUE.balearic;
		let strike = (far: number) => (game: Game, boss: Foe) => {
			Object.assign(game.hero, { x: boss.x, y: boss.y + far });
			game.strikeFoe(boss, { power: 9, direction: { x: 0, y: -1 }, hand: "right" });
		};
		expect(gain("balearic", strike(every - 1))).toBeCloseTo(1);
		expect(gain("balearic", strike(every * 3 + 1))).toBeCloseTo(1 + each * 3);
		expect(gain("balearic", strike(every * 9))).toBeCloseTo(1 + each * most);
	});

	test("the spear of Lugh hits harder a foe about to attack", () => {
		let [strike, threatened] = [false, true].map((isAttacking) => (game: Game, boss: Foe) => {
			if (isAttacking) boss.action = { kind: "windup", time: 0, aim: { x: 0, y: 1 } };
			game.strikeFoe(boss, { power: 9, direction: { x: 0, y: -1 }, hand: "right" });
		});
		expect(gain("lugh", threatened!)).toBeCloseTo(UNIQUE.lugh);
		expect(gain("lugh", strike!)).toBeCloseTo(1);
	});

	test("the bow of Artemis hits harder with the first arrow", () => {
		let shots: number[] = [];
		let shoot = (game: Game, boss: Foe) => {
			for (let one = 0; one < 2; one++) {
				let before = boss.life;
				game.hero.combo = { hits: 0, time: 0 };
				game.strikeFoe(boss, { power: 9, direction: { x: 0, y: -1 }, hand: "right" });
				shots.push(before - boss.life);
			}
		};
		lost(pieceNamed("artemis"), shoot);
		expect(shots[0]! / shots[1]!).toBeCloseTo(UNIQUE.artemis);
	});

	test("the bow of Hou Yi looses two more arrows with one of every few shots, and the bow of Odysseus goes through everyone", () => {
		let shoot = (piece: Equipment, before = 1) => {
			let { game } = fight(piece);
			game.room.foes = [];
			game.hero.shots = UNIQUE.houyi.every - before;
			run(game, 0.9, { controls: { right: true } });
			run(game, 0.3, { until: () => game.arrows.length > 0 });
			return game.arrows;
		};
		expect(shoot(unnamed("houyi"))).toHaveLength(1);
		expect(shoot(pieceNamed("houyi"))).toHaveLength(1 + UNIQUE.houyi.arrows);
		expect(shoot(pieceNamed("houyi"), 2)).toHaveLength(1);
		expect(shoot(pieceNamed("odysseus"))[0]!.shot!.through).toBe(Infinity);
	});

	test("each hit in a row of the cestus of Eryx is stronger, up to a limit", () => {
		let after = (hits: number) => (game: Game, boss: Foe) => {
			game.hero.combo = { hits, time: 9 };
			game.strikeFoe(boss, { power: 5, direction: { x: 0, y: -1 }, hand: "right" });
		};
		let { each, most } = UNIQUE.eryx;
		expect(gain("eryx", after(3))).toBeGreaterThan(1 + each * 2);
		expect(gain("eryx", after(40))).toBeCloseTo(1 + each * most);
	});

	test("the last hit of a chain of the claw of Grendel gives stamina", () => {
		let left = (piece: Equipment) => {
			let { game } = fight(piece);
			for (let one = 0; one < 6; one++) tap(game, "right", 0.15);
			return game.hero.stamina;
		};
		expect(left(pieceNamed("grendel"))).toBeGreaterThan(left(unnamed("grendel")));
	});

	test("the staff of Wukong reaches a foe another one does not", () => {
		let hit = (piece: Equipment) => {
			let { foe, game } = fight(piece);
			foe.y = 88;
			tap(game, "right", 0.6);
			return 500 - foe.life;
		};
		expect(hit(unnamed("wukong"))).toBe(0);
		expect(hit(pieceNamed("wukong"))).toBeGreaterThan(0);
	});

	test("Draupnir doubles every eighth hit in a row, and it explodes", () => {
		let after = (hits: number) => (game: Game) => {
			game.hero.combo = { hits, time: 9 };
			tap(game);
		};
		let { every, power } = UNIQUE.draupnir;
		expect(gain("draupnir", after(every - 1))).toBeCloseTo(power);
		expect(gain("draupnir", after(every))).toBeCloseTo(1);
	});

	test("the sandals of Theseus make hits harder after rolling through an attack", () => {
		let answer = (game: Game) => {
			evade(game);
			tap(game);
		};
		expect(gain("theseus", answer)).toBeCloseTo(UNIQUE.theseus);
		expect(gain("theseus", (game) => tap(game))).toBeCloseTo(1);
	});

	test("the ring of Andvari makes hits harder and their stamina dearer", () => {
		expect(gain("andvari", (game) => tap(game))).toBeCloseTo(UNIQUE.andvari.power);
		let cost = (piece: Equipment) => new Game(1, fight(piece).game.progress).effects.cost;
		expect(cost(pieceNamed("andvari"))).toBeCloseTo(cost(unnamed("andvari")) * UNIQUE.andvari.cost);
	});
});

describe("on a kill", () => {
	let aside = [{ x: 200, y: 107 }];

	test("Carnwennan has the others lose sight of the character", () => {
		let { foe, game, rest } = fight(pieceNamed("carnwennan"), { others: aside });
		fell(game, foe);
		expect(isLost(rest[0]!)).toBe(true);
	});

	test("Tizona freezes the others", () => {
		let { foe, game, rest } = fight(pieceNamed("tizona"), { others: aside });
		run(game, 0.05, { controls: { right: true } });
		foe.life = 0.01;
		run(game, 1, { until: () => foe.life <= 0 });
		run(game, 0.05);
		expect(rest[0]!.action.kind).toBe("stagger");
	});

	test("the hammer of Hephaestus mends what is in use", () => {
		let { foe, game } = fight(pieceNamed("hephaestus"));
		let body = game.progress.gear.body!;
		body.condition = 0.5;
		fell(game, foe, (one) => tap(one, "right", 0.8));
		expect(body.condition).toBeCloseTo(0.5 + UNIQUE.hephaestus);
	});

	test("the staff of Asclepius treats one wound on each floor, with a kill of a spell", () => {
		let { foe, game, rest } = fight(pieceNamed("asclepius"), { others: aside, spell: "fireball" });
		game.hero.wounds = 2;
		fell(game, foe, cast);
		expect(game.hero.wounds).toBe(1);
		run(game, 1);
		Object.assign(rest[0]!, AHEAD);
		fell(game, rest[0]!, cast);
		expect(game.hero.wounds).toBe(1);
	});

	test("the philosopher's stone gives mana with a kill of a spell", () => {
		let left = (piece: Equipment) => {
			let { foe, game } = fight(piece, { spell: "fireball" });
			fell(game, foe, cast);
			return game.magic.mana;
		};
		let gained = left(pieceNamed("philosopher")) - left(unnamed("philosopher"));
		expect(gained).toBeCloseTo(UNIQUE.philosopher);
	});

	test("who falls to a spell with the Book of the Dead bursts on the others", () => {
		let taken = (piece: Equipment) => {
			let { foe, game, rest } = fight(piece, { others: [{ x: 185, y: 90 }], spell: "spark" });
			fell(game, foe, cast);
			return 500 - rest[0]!.life;
		};
		expect(taken(pieceNamed("dead"))).toBeGreaterThan(taken(unnamed("dead")));
	});
});

describe("on the defense", () => {
	test("the shield of Ajax pushes back everyone around with a block", () => {
		let { foe, game } = fight(pieceNamed("ajax"));
		guard(game, "late");
		run(game, 0.2);
		expect(foe.y).toBeLessThan(AHEAD.y);
	});

	test("the magatama gives mana with a block, and more with one just in time", () => {
		let gained = (time: "early" | "late") => {
			let { game } = fight(pieceNamed("magatama"));
			game.magic.mana = 0;
			let before = 0;
			game.hero.facing = "up";
			run(game, time === "early" ? 0.05 : 0.6, { controls: { left: true } });
			before = game.magic.mana;
			game.strikeHero({ power: 2, direction: { x: 0, y: 1 } });
			return game.magic.mana - before;
		};
		expect(gained("late")).toBeCloseTo(UNIQUE.magatama.block);
		expect(gained("early")).toBeCloseTo(UNIQUE.magatama.parry);
	});

	test("the gloves of Melankomas give stamina back when rolling through an attack", () => {
		let left = (piece: Equipment) => {
			let { game } = fight(piece);
			run(game, 0.05, { controls: { dodge: true, move: { x: 1, y: 0 } } });
			game.strikeHero({ power: 5, direction: { x: 0, y: 1 } });
			return game.hero.stamina;
		};
		expect(left(pieceNamed("melankomas")) - left(unnamed("melankomas"))).toBeCloseTo(
			UNIQUE.melankomas,
		);
	});

	test("the armor of Achilles gives stamina and seconds without harm after a wound", () => {
		let { game } = fight(pieceNamed("achilles"));
		game.hero.stamina = 5;
		wounded(game);
		expect(game.hero.wounds).toBe(1);
		expect(game.hero.stamina).toBe(game.effects.stamina);
		run(game, UNIQUE.achilles - 0.5);
		game.strikeHero({ power: 999, direction: { x: 0, y: 1 } });
		expect(game.hero.wounds).toBe(1);
	});

	test("the hide of Nemea keeps the character on their feet when the armor stops a hit", () => {
		let after = (piece: Equipment) => {
			let { game } = fight(piece);
			run(game, 0.05, { controls: { right: true } });
			game.strikeHero({ power: 0.5, direction: { x: 0, y: 1 } });
			return game.hero.action.kind;
		};
		expect(after(unnamed("nemea"))).not.toBe("swing");
		expect(after(pieceNamed("nemea"))).toBe("swing");
	});

	test("the ring of Gyges hides whoever is wounded", () => {
		let { foe, game } = fight(pieceNamed("gyges"));
		wounded(game);
		expect(isLost(foe)).toBe(true);
	});

	test("the eye of Horus stops one wound, and needs its time for another", () => {
		let { game } = fight(pieceNamed("horus"));
		game.room.foes = [];
		wounded(game);
		expect(game.hero.wounds).toBe(0);
		wounded(game);
		expect(game.hero.wounds).toBe(1);
		run(game, UNIQUE.horus + 1);
		wounded(game);
		expect(game.hero.wounds).toBe(1);
	});

	test("the scarab cuts short what ails the character", () => {
		let ailed = (piece: Equipment) => {
			let { game } = fight(piece);
			game.hero.safe = 0;
			game.strikeHero({ power: 999, direction: { x: 0, y: 1 }, effects: { slow: 4 } });
			return game.hero.slowed;
		};
		expect(ailed(pieceNamed("scarab"))).toBeCloseTo(ailed(unnamed("scarab")) * UNIQUE.scarab);
	});

	test("the helm of Fafnir freezes whoever sees the character for the first time", () => {
		let { foe, game } = fight(pieceNamed("fafnir"));
		foe.action = { kind: "idle", time: 0 };
		game.alert(foe);
		run(game, 0.05);
		expect(foe.action.kind).toBe("stagger");
		run(game, UNIQUE.fafnir + 0.2);
		expect(isAwake(foe)).toBe(true);
		expect(foe.action.kind).not.toBe("stagger");
	});
});

describe("on what the character is", () => {
	test("the pieces that change it all the time do so while they are in use", () => {
		let of = (piece: Equipment) => fight(piece).game;
		let share = (unique: UniqueId, look: (game: Game) => number) =>
			look(of(pieceNamed(unique))) / look(of(unnamed(unique)));
		expect(share("ra", ({ effects }) => effects.light)).toBeCloseTo(UNIQUE.ra.light);
		expect(share("fleece", ({ magicStats }) => magicStats.recovery)).toBeCloseTo(UNIQUE.fleece);
		expect(share("leagues", ({ effects }) => effects.speed)).toBeCloseTo(UNIQUE.leagues);
		expect(share("leagues", ({ effects }) => effects.runCost)).toBe(0);
		expect(share("gridr", ({ magicStats }) => magicStats.chant)).toBeCloseTo(UNIQUE.gridr);
		expect(share("talaria", ({ effects }) => effects.rollCost)).toBe(0);
		expect(share("svalinn", ({ effects }) => effects.guardCost)).toBe(0);
		expect(of(pieceNamed("mimir")).magicStats.echo).toBeCloseTo(UNIQUE.mimir);
		expect(share("tarnhelm", noiseOf)).toBeCloseTo(UNIQUE.tarnhelm);
	});
});

describe("on a spell", () => {
	test("the ones made for some spells make them stronger", () => {
		expect(gain("circe", (game) => cast(game), { spell: "fireball" })).toBeCloseTo(UNIQUE.circe);
		expect(gain("wukong", (game) => cast(game), { spell: "rock" })).toBeCloseTo(
			UNIQUE.wukong.power,
		);
		expect(gain("pearl", (game) => cast(game), { spell: "fireball" })).toBeCloseTo(1);
	});

	test("the dragon's pearl slows with ice, and the apple of discord hides the character", () => {
		let pearl = fight(pieceNamed("pearl"), { spell: "gust" });
		cast(pearl.game, 0.4);
		expect(pearl.foe.slowed).toBeGreaterThan(0);
		let apple = fight(pieceNamed("eris"), { spell: "fireball" });
		cast(apple.game, 0.4);
		expect(isLost(apple.foe)).toBe(true);
	});

	test("the book of the Sibyl hits harder where the foe is weak", () => {
		let weak = (game: Game) => cast(game, 1);
		let hit = (species: FoeSpecies, unique: "sibyl" | null) => {
			let piece = unique === null ? unnamed("sibyl") : pieceNamed(unique);
			let { foe, game } = fight(piece, { species, spell: "fireball" });
			foe.armor = { protection: 400, condition: 1 };
			weak(game);
			return 1 - foe.armor.condition;
		};
		expect(hit("wolf", "sibyl")).toBeGreaterThan(hit("wolf", null) * 1.1);
		expect(hit("skeleton", "sibyl")).toBeCloseTo(hit("skeleton", null));
	});

	test("Ayamur leaps to another foe from one nobody has hit yet", () => {
		let taken = (piece: Equipment, isHit = false) => {
			let { foe, game, rest } = fight(piece, {
				others: [{ x: 205, y: 107 }],
				spell: "fireball",
			});
			if (isHit) game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 } });
			cast(game);
			return 500 - rest[0]!.life;
		};
		expect(taken(unnamed("ayamur"))).toBe(0);
		expect(taken(pieceNamed("ayamur"))).toBeGreaterThan(0);
		expect(taken(pieceNamed("ayamur"), true)).toBe(0);
	});

	test("the book of Thoth gives back the mana of one in every few spells", () => {
		let { game } = fight(pieceNamed("thoth"), { spell: "fireball" });
		let spent: boolean[] = [];
		for (let one = 0; one < UNIQUE.thoth; one++) {
			game.magic.mana = 40;
			run(game, 0.05, { controls: { spells: [true] } });
			run(game, 0.02);
			spent.push(game.magic.mana < 40);
			run(game, 2);
		}
		expect(spent.indexOf(false)).toBe(UNIQUE.thoth - 1);
	});
});

describe("on an ally", () => {
	test("their hits give mana with the crook of Osiris, and burn with the skull of Baba Yaga", () => {
		let { game } = fight(pieceNamed("osiris"));
		ally(game);
		game.magic.mana = 0;
		let plain = fight(unnamed("osiris")).game;
		ally(plain);
		plain.magic.mana = 0;
		for (let one of [game, plain]) run(one, 3);
		expect(game.magic.mana).toBeGreaterThan(plain.magic.mana);

		let { foe, game: burning } = fight(pieceNamed("yaga"));
		ally(burning);
		run(burning, 4, { until: () => foe.burning > 0 });
		expect(foe.burning).toBeGreaterThan(0);

		let late = fight(pieceNamed("yaga"));
		late.game.strikeFoe(late.foe, { power: 1, direction: { x: 0, y: -1 } });
		ally(late.game);
		run(late.game, 4, { until: () => late.foe.burning > 0 });
		expect(late.foe.burning).toBe(0);
	});

	test("one that falls freezes the foes around it with the head of Orpheus", () => {
		let { foe, game } = fight(pieceNamed("orpheus"));
		let one = ally(game);
		strikeAlly(game, one, { power: 1e6, direction: { x: 0, y: 1 } });
		run(game, 0.05);
		expect(foe.action.kind).toBe("stagger");
	});
});

describe("the objects of a branch of magic", () => {
	test("Gjallarhorn freezes everyone who has noticed the character as an ally is called", () => {
		let called = (piece: Equipment) => {
			let { foe, game, rest } = fight(piece, {
				others: [
					{ x: 60, y: 60 },
					{ x: 260, y: 60 },
				],
			});
			rest[1]!.action = { kind: "idle", time: 0 };
			callAlly(game, "warrior", { x: 160, y: 118 }, { isWoven: false, level: 1 });
			return [foe, ...rest].map(({ action }) => action.kind);
		};
		expect(called(pieceNamed("gjallarhorn"))).toEqual(["stagger", "stagger", "idle"]);
		expect(called(unnamed("gjallarhorn"))).toEqual(["rest", "rest", "idle"]);
	});

	test("Gjallarhorn sounds as well when the button of a spell calls an animal", () => {
		let { foe, game } = fight(pieceNamed("gjallarhorn"), { spell: "wolf" });
		run(game, 0.05, { controls: { spells: [true] } });
		run(game, 1, { until: () => game.allies.length > 0 });
		expect(game.allies.map(({ kind }) => kind)).toEqual(["wolf"]);
		expect(foe.action.kind).toBe("stagger");
	});

	test("the horn of Amalthea gives life to the allies with each foe a spell takes down", () => {
		let left = (piece: Equipment, life: number) => {
			let { foe, game } = fight(piece, { spell: "fireball" });
			let one = createAlly("mage", { x: 60, y: 200 }, { level: 1, life });
			game.allies.push(one);
			fell(game, foe, cast);
			return one.life;
		};
		expect(left(pieceNamed("amalthea"), 0.5)).toBeCloseTo(0.5 + UNIQUE.amalthea);
		expect(left(pieceNamed("amalthea"), 0.95)).toBe(1);
		expect(left(unnamed("amalthea"), 0.5)).toBeCloseTo(0.5);
	});

	test("Olifant makes the allies hit harder while the character has a wound", () => {
		let blow = (wounds: number) => (game: Game, boss: Foe) => {
			game.hero.wounds = wounds;
			hitFoe(game, ally(game), boss, { direction: { x: 0, y: -1 } });
		};
		expect(gain("olifant", blow(1))).toBeCloseTo(UNIQUE.olifant);
		expect(gain("olifant", blow(0))).toBeCloseTo(1);
	});

	test("the three horns work with the allies of every branch", () => {
		for (let kind of ALLY_KINDS) {
			let { foe, game } = fight(pieceNamed("gjallarhorn"));
			game.lastBeaten = "wolf";
			callAlly(game, kind, { x: 160, y: 118 }, { isWoven: false, level: 1 });
			expect(foe.action.kind, kind).toBe("stagger");

			let kill = fight(pieceNamed("amalthea"), { spell: "fireball" });
			let hurt = createAlly(kind, { x: 60, y: 200 }, { level: 1, life: 0.5, species: "wolf" });
			hurt.action = { kind: "free", time: 0 };
			kill.game.allies.push(hurt);
			fell(kill.game, kill.foe, cast);
			expect(hurt.life, kind).toBeGreaterThanOrEqual(0.5 + UNIQUE.amalthea - 1e-6);

			let blow = (game: Game, boss: Foe) => {
				game.hero.wounds = 1;
				hitFoe(game, ally(game, kind), boss, { direction: { x: 0, y: -1 } });
			};
			expect(gain("olifant", blow), kind).toBeCloseTo(UNIQUE.olifant);
		}
	});

	test("the runes of Sigrdrífa are for the first hit after a spell, on everyone it reaches", () => {
		let hits = (count: number) => (game: Game, boss: Foe) => {
			cast(game);
			let before = boss.life;
			let last = before;
			for (let one = 0; one < count; one++) {
				last = boss.life;
				tap(game, "right", 0.6);
			}
			boss.life = turningPointOf(boss) - 0.01 - (last - boss.life);
		};
		let setting = { spell: "fireball" } as const;
		expect(gain("sigrdrifa", hits(1), setting)).toBeCloseTo(UNIQUE.sigrdrifa.power);
		expect(gain("sigrdrifa", hits(2), setting)).toBeCloseTo(1);

		let given = (piece: Equipment) => {
			let { game } = fight(piece, { others: [{ x: 168, y: 107 }], spell: "fireball" });
			cast(game);
			game.magic.mana = 0;
			tap(game, "right", 0.2);
			return game.magic.mana;
		};
		let mana = given(pieceNamed("sigrdrifa")) - given(unnamed("sigrdrifa"));
		expect(mana).toBeCloseTo(UNIQUE.sigrdrifa.mana * 2);
	});

	test("the stone of Rök makes a spell stronger with each hit in a row", () => {
		let after = (hits: number) => (game: Game) => {
			game.hero.combo = { hits, time: 9 };
			cast(game);
		};
		let { each, most } = UNIQUE.rok;
		let setting = { spell: "fireball" } as const;
		expect(gain("rok", after(0), setting)).toBeCloseTo(1);
		expect(gain("rok", after(4), setting)).toBeCloseTo(1 + each * 4);
		expect(gain("rok", after(50), setting)).toBeCloseTo(1 + each * most);
	});

	test("the stone of Jelling joins the weapon and the spells", () => {
		let last = (first: (game: Game) => void, second: (game: Game) => void) => {
			return (game: Game, boss: Foe) => {
				first(game);
				let before = boss.life;
				second(game);
				boss.life = turningPointOf(boss) - 0.01 - (before - boss.life);
			};
		};
		let hit = (game: Game) => tap(game, "right", 1.5);
		let throws = (game: Game) => cast(game, 1.5);
		let setting = { spell: "fireball" } as const;
		expect(gain("jelling", last(hit, throws), setting)).toBeCloseTo(UNIQUE.jelling);
		expect(gain("jelling", last(throws, hit), setting)).toBeCloseTo(UNIQUE.jelling);
		expect(gain("jelling", last(hit, hit), setting)).toBeCloseTo(1);
		expect(gain("jelling", last(throws, throws), setting)).toBeCloseTo(1);
	});

	test("the stone of Jelling joins a rune and an enchanted weapon, and each keeps its own strength", () => {
		let enchant = ({ hero }: Game) =>
			bestow(hero, {
				spell: "enchanted-edge",
				effects: new Set<SpellEffect>(),
				length: 30,
				uses: Infinity,
				power: 1.5,
			});
		/** What the last of two hits takes, with the weapon enchanted between them or not. */
		let last = (isRuneLast: boolean, isLit: boolean) => (game: Game, boss: Foe) => {
			let acts = [(one: Game) => cast(one, 1.5), (one: Game) => tap(one, "right", 1.5)];
			let [first, second] = isRuneLast ? acts.reverse() : acts;
			first!(game);
			if (isLit) enchant(game);
			let before = boss.life;
			second!(game);
			expect(boss.life).toBeLessThan(before);
			boss.life = turningPointOf(boss) - 0.01 - (before - boss.life);
		};
		let setting = { spell: "blast-rune" } as const;
		for (let isRuneLast of [false, true]) {
			expect(gain("jelling", last(isRuneLast, true), setting)).toBeCloseTo(UNIQUE.jelling);
		}
		let jelling = pieceNamed("jelling");
		let lit = (isRuneLast: boolean) =>
			lost(jelling, last(isRuneLast, true), setting) /
			lost(jelling, last(isRuneLast, false), setting);
		expect(lit(false)).toBeGreaterThan(1.3);
		expect(lit(true)).toBeCloseTo(1);
	});

	test("the mask of Dionysus hides who rolls through an attack, and lifts their next spells", () => {
		let { foe, game } = fight(pieceNamed("dionysus"));
		evade(game);
		expect(isLost(foe)).toBe(true);
		let setting = { spell: "fireball" } as const;
		let rolled = (one: Game) => {
			evade(one);
			cast(one);
		};
		expect(gain("dionysus", rolled, setting)).toBeCloseTo(UNIQUE.dionysus.power);
		expect(gain("dionysus", (one) => cast(one), setting)).toBeCloseTo(1);
	});

	test("the scale of Fafnir freezes the foes around whoever rolls through an attack", () => {
		let { foe, game } = fight(pieceNamed("scale"));
		evade(game);
		expect(foe.action.kind).toBe("stagger");
		let plain = fight(unnamed("scale"));
		evade(plain.game);
		expect(plain.foe.action.kind).not.toBe("stagger");
	});

	test("the hammer of Etna bursts into fire with the last hit of its chain, and with no other", () => {
		let around = (hits: number) => {
			let { foe, game, rest } = fight(pieceNamed("etna"), { others: [{ x: 178, y: 90 }] });
			for (let one = 0; one < hits; one++) tap(game, "right", 0.45);
			return { burns: foe.burning > 0, reached: 500 - rest[0]!.life };
		};
		expect(around(1)).toEqual({ burns: false, reached: 0 });
		expect(around(4).reached).toBeGreaterThan(0);
		expect(around(4).burns).toBe(true);
	});

	test("the hide of Leviathan pushes everyone around whoever is wounded", () => {
		let gone = (piece: Equipment) => {
			let { foe, game } = fight(piece);
			wounded(game);
			run(game, 0.3);
			return Math.hypot(foe.x - AHEAD.x, foe.y - AHEAD.y);
		};
		expect(gone(pieceNamed("hide"))).toBeGreaterThan(gone(unnamed("hide")) + 5);
	});

	test("the skin of Lindorm keeps whoever rolls through an attack from harm for a moment", () => {
		let wounds = (piece: Equipment, seconds: number) => {
			let { game } = fight(piece);
			evade(game);
			run(game, seconds);
			game.strikeHero({ power: 999, direction: { x: 0, y: 1 } });
			return game.hero.wounds;
		};
		expect(wounds(pieceNamed("slough"), 0.4)).toBe(0);
		expect(wounds(unnamed("slough"), 0.4)).toBe(1);
		expect(wounds(pieceNamed("slough"), UNIQUE.slough + 0.5)).toBe(1);
	});

	test("the root of Nidhogg makes spells harder on whoever has half of their life left", () => {
		let left = (share: number) => (game: Game, boss: Foe) => {
			boss.life = mindOf(boss).whole * share;
			cast(game);
		};
		expect(gain("root", (game) => cast(game), { spell: "fireball" })).toBeCloseTo(UNIQUE.root);
		let { foe, game } = fight(pieceNamed("root"), { spell: "fireball" });
		left(1)(game, foe);
		expect(foe.life).toBeLessThan(mindOf(foe).whole);
	});

	test("the golden apple of Ladon gives stamina and mana with each foe that falls", () => {
		let after = (piece: Equipment) => {
			let { foe, game } = fight(piece);
			game.magic.mana = 1;
			game.hero.stamina = 30;
			fell(game, foe);
			return { mana: game.magic.mana, stamina: game.hero.stamina };
		};
		let [apple, plain] = [after(pieceNamed("apple")), after(unnamed("apple"))];
		expect(apple.mana - plain.mana).toBeCloseTo(UNIQUE.apple.mana);
		expect(apple.stamina - plain.stamina).toBeCloseTo(UNIQUE.apple.stamina);
	});

	test("the mask of Agamemnon is for whoever does not see the character", () => {
		let hidden = (game: Game, boss: Foe) => {
			mindOf(boss).lost = 9;
			cast(game);
		};
		let setting = { spell: "fireball" } as const;
		expect(gain("agamemnon", hidden, setting)).toBeCloseTo(UNIQUE.agamemnon);
		expect(gain("agamemnon", (game) => cast(game), setting)).toBeCloseTo(1);
	});

	test("the mask of Tutankhamun freezes the foes around whoever is wounded", () => {
		let { foe, game, rest } = fight(pieceNamed("tutankhamun"), { others: [{ x: 40, y: 40 }] });
		wounded(game);
		expect([foe, ...rest].map(({ action }) => action.kind)).toEqual(["stagger", "rest"]);
	});
});
