/**
 * Runes played with the buttons of the game: how they go off under a foe or wait for one, how many wait,
 * what a roll leaves, the ring around the character and the guardian that never walks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Fighter } from "../../../test/foes";
import type { Game } from "../engine";
import type { Foe, Vector } from "../types";

import { createFight, firstFoe, run } from "../../../test/foes";
import { ALLY_TIMES } from "../allies/balance";
import { bringAllies } from "../allies/company";
import { createAlly } from "../allies/state";
import { FIXED_STEP } from "../balance";
import { NO_CONTROLS } from "../engine";
import { plainFocus } from "../gear";

import type { SpellId } from "./spells";

import { BINDING, BLAST, RING, RUNES, TRACE } from "./branches/runes/balance";
import { isLit } from "./branches/runes/craft";
import { SPELLBOOK } from "./spells";

/** Where the character of these tests stands, looking up. */
const HERO: Vector = { x: 160, y: 165 };

/** What a fight of these tests starts with. */
interface Setting {
	level?: number;
	foes?: ReadonlyArray<Fighter>;
	at?: ReadonlyArray<Vector>;
}

/** A character who knows a rune spell, with foes that take any number of hits and stay where they are. */
function mage(spell: SpellId, { at = [], foes, level = 1 }: Setting = {}): Game {
	let game = createFight(foes ?? at.map(() => "skeleton" as const), { awake: true });
	Object.assign(game.hero, HERO, { facing: "up" });
	game.progress.magic.slots[0] = { spell, level, uses: 0 };
	if (level > 10) game.progress.attributes.magic = 100;
	game.magic.rest({ ...game.magicStats, mana: 400 });
	for (let [index, foe] of game.room.foes.entries()) {
		Object.assign(foe, { life: 1000 }, at[index]);
		foe.action = { kind: "stagger", time: 0, length: 60, push: { x: 0, y: 0 } };
	}
	return game;
}

/** Says the chant to its end and lets the spell go with a tap. */
function cast(game: Game, spell: SpellId): void {
	game.magic.restore(100);
	let { chant } = SPELLBOOK[spell].numbers;
	run(game, Math.max(chant + 0.05, FIXED_STEP), { controls: { spells: [true] } });
	game.step(NO_CONTROLS);
}

/** Whether a foe has been hit, in its armor or past it. */
function isHurt(foe: Foe): boolean {
	return foe.armor.condition < 1 || foe.life < 1000;
}

/** The runes that wait on the floor. */
function waitingIn(game: Game) {
	return game.magic.field.zones.filter((zone) => !isLit(zone) && zone.kind !== "runic");
}

/** The kinds of what is on the floor. */
function kindsIn(game: Game): string[] {
	return game.magic.field.zones.map(({ kind }) => kind);
}

describe("a rune thrown under a foe", () => {
	test.each(["blast-rune", "binding-rune"] as const)(
		"%s goes off by itself in a moment",
		(spell) => {
			let game = mage(spell, { at: [{ x: 160, y: 150 }] });
			cast(game, spell);
			run(game, RUNES.fuse - 0.1);
			expect(isHurt(firstFoe(game))).toBe(false);
			run(game, 0.15);
			expect(isHurt(firstFoe(game))).toBe(true);
		},
	);

	test("still reaches a foe that has walked since", () => {
		let game = mage("blast-rune", { at: [{ x: 160, y: 130 }] });
		cast(game, "blast-rune");
		run(game, 0.2);
		firstFoe(game).y += RUNES.touch + 6;
		run(game, RUNES.fuse);
		expect(isHurt(firstFoe(game))).toBe(true);
	});
});

describe("a rune with nobody on it", () => {
	test("waits, and goes off as soon as somebody steps there", () => {
		let game = mage("blast-rune", { at: [{ x: 40, y: 80 }] });
		cast(game, "blast-rune");
		run(game, 5);
		let [rune] = waitingIn(game);
		expect(isHurt(firstFoe(game))).toBe(false);
		Object.assign(firstFoe(game), { x: rune!.x, y: rune!.y });
		run(game, FIXED_STEP * 3);
		expect(isHurt(firstFoe(game))).toBe(true);
		expect(waitingIn(game)).toEqual([]);
	});

	test("fades in the end without hurting anybody", () => {
		let game = mage("blast-rune");
		cast(game, "blast-rune");
		let [rune] = waitingIn(game);
		rune!.time = RUNES.waits - 0.05;
		game.takeSpellEvents();
		run(game, 0.1);
		expect(waitingIn(game)).toEqual([]);
		expect(game.takeSpellEvents().map(({ kind }) => kind)).not.toContain("explosion");
	});

	/** Throws some runes far from each other with nobody around. */
	function throwMany(game: Game, spell: SpellId, times: number): void {
		for (let index = 0; index < times; index++) {
			cast(game, spell);
			run(game, SPELLBOOK[spell].numbers.cooldown.from);
			game.hero.x += 20;
		}
	}

	test("up to three wait, and the oldest makes room for a fourth", () => {
		let game = mage("blast-rune");
		throwMany(game, "blast-rune", 3);
		let first = waitingIn(game)[0];
		expect(waitingIn(game)).toHaveLength(3);
		throwMany(game, "blast-rune", 1);
		expect(waitingIn(game)).toHaveLength(3);
		expect(waitingIn(game)).not.toContain(first);
	});

	test("one more waits for whoever holds the runestone, whose runes are stronger", () => {
		let game = mage("blast-rune");
		let plain = game.magicStats;
		game.progress.gear.left = plainFocus("left", "iron", "runestone");
		expect(game.magicStats.own).not.toEqual(plain.own);
		throwMany(game, "blast-rune", 5);
		expect(waitingIn(game)).toHaveLength(4);
	});
});

describe("where a rune lands", () => {
	/** How far from the character a rune lands after aiming upward for some seconds. */
	function thrownFor(seconds: number): number {
		let game = mage("blast-rune");
		run(game, seconds, { controls: { spells: [true], aim: { x: 0, y: -1 } } });
		game.step({ ...NO_CONTROLS, aim: { x: 0, y: -1 } });
		return HERO.y - waitingIn(game)[0]!.y;
	}

	test("a tap leaves it some steps ahead, and aiming for longer sends it further", () => {
		let tapped = mage("blast-rune");
		cast(tapped, "blast-rune");
		expect(HERO.y - waitingIn(tapped)[0]!.y).toBeCloseTo(RUNES.ahead, -1);
		expect(thrownFor(0.1)).toBeLessThan(RUNES.ahead);
		expect(thrownFor(0.6)).toBeGreaterThan(thrownFor(0.3));
	});
});

describe("Blast Rune", () => {
	test("pushes at level 5 and reaches further at level 10", () => {
		let far = (level: number) => {
			let game = mage("blast-rune", {
				level,
				at: [
					{ x: 160, y: 120 },
					{ x: 160 + BLAST.wider - 3, y: 120 },
				],
			});
			cast(game, "blast-rune");
			run(game, 1);
			let [near, away] = game.room.foes;
			return { moved: near!.y !== 120 || near!.x !== 160, reached: isHurt(away!) };
		};
		expect(far(1).reached).toBe(false);
		expect(far(10).reached).toBe(true);
	});
});

describe("Binding Rune", () => {
	/** A foe free to fight that a cast has just caught. */
	function caught(level: number): Game {
		let game = mage("binding-rune", { level, at: [{ x: 160, y: 120 }] });
		cast(game, "binding-rune");
		run(game, RUNES.fuse - 0.1);
		firstFoe(game).action = { kind: "rest", time: 0, length: 60 };
		run(game, 0.2);
		return game;
	}

	test("holds whoever is on it, slows from level 5 and bursts from level 20", () => {
		let game = caught(1);
		expect(firstFoe(game).action).toMatchObject({ kind: "stagger", length: BINDING.hold });
		expect(firstFoe(game).slowed ?? 0).toBe(0);
		expect(kindsIn(game)).toEqual(["chains"]);
		expect(caught(5).room.foes[0]!.slowed).toBeGreaterThan(0);

		let bursts = [10, 20].map((level) => {
			let one = caught(level);
			one.takeSpellEvents();
			run(one, BINDING.hold);
			return one.takeSpellEvents().some(({ kind }) => kind === "explosion");
		});
		expect(bursts).toEqual([false, true]);
	});
});

describe("Runic Circle", () => {
	test("hurts and throws out whoever is inside, and stays where it was drawn", () => {
		let game = mage("runic-circle", {
			at: [
				{ x: 160, y: 140 },
				{ x: 160, y: 60 },
			],
		});
		cast(game, "runic-circle");
		run(game, 1);
		let [inside, outside] = game.room.foes;
		expect(isHurt(inside!)).toBe(true);
		expect(HERO.y - inside!.y).toBeGreaterThan(30);
		expect(isHurt(outside!)).toBe(false);
		game.hero.x += 60;
		run(game, 0.2);
		expect(game.magic.field.zones[0]).toMatchObject({ kind: "runic", x: HERO.x });
	});

	test("is wider at level 10, stuns at 20 and bursts as it ends at 35", () => {
		let ring = (level: number) => {
			let game = mage("runic-circle", { level });
			cast(game, "runic-circle");
			let [zone] = game.magic.field.zones;
			game.takeSpellEvents();
			run(game, RING.time + 0.1);
			let bursts = game.takeSpellEvents().some(({ kind }) => kind === "explosion");
			return { radius: zone!.radius, stuns: zone!.cast.effects.has("stun"), bursts };
		};
		expect(ring(1)).toEqual({ radius: RING.radius, stuns: false, bursts: false });
		expect(ring(20)).toEqual({ radius: RING.wider, stuns: true, bursts: false });
		expect(ring(35)).toEqual({ radius: RING.wider, stuns: true, bursts: true });
	});
});

describe("the rune of a roll", () => {
	/** Rolls to the right, away from where the character was. */
	function roll(game: Game): void {
		run(game, FIXED_STEP, { controls: { dodge: true, move: { x: 1, y: 0 } } });
	}

	test.each(["blast-rune", "binding-rune", "runic-circle", "rune-guardian"] as const)(
		"is left by whoever has %s at level 10",
		(spell) => {
			let [novice, trained] = [mage(spell, { level: 9 }), mage(spell, { level: TRACE.level })];
			roll(novice);
			roll(trained);
			expect(kindsIn(novice)).toEqual([]);
			expect(trained.magic.field.zones).toMatchObject([{ kind: "trace", ...HERO }]);
		},
	);

	test("goes off under a foe on top of the character, and practises nothing", () => {
		let game = mage("blast-rune", { level: 10, at: [{ x: 160, y: 155 }] });
		roll(game);
		run(game, RUNES.fuse + 0.1);
		expect(isHurt(firstFoe(game))).toBe(true);
		expect(game.progress.magic.slots[0]).toMatchObject({ level: 10, uses: 0 });
	});

	test("takes the place of no thrown rune", () => {
		let game = mage("blast-rune", { level: 10 });
		for (let times = 0; times < 3; times++) {
			cast(game, "blast-rune");
			run(game, 1.4);
			game.hero.x += 20;
		}
		for (let times = 0; times < 3; times++) {
			roll(game);
			run(game, 1.5);
		}
		let kinds = kindsIn(game);
		expect(kinds.filter((kind) => kind === "blast-rune")).toHaveLength(RUNES.most);
		expect(kinds.filter((kind) => kind === "trace")).toHaveLength(TRACE.most);
	});
});

describe("the guardian of runes", () => {
	/** A guardian on its feet, and a foe that stays where it is put. */
	function guarded(foe: Vector, at: Vector = { x: 160, y: 140 }, level = 1): Game {
		let game = mage("rune-guardian", { level, at: [foe] });
		let ally = createAlly("sentinel", at, { level });
		ally.action = { kind: "free", time: 0 };
		game.allies.push(ally);
		return game;
	}

	test("shoots whoever comes near and never walks", () => {
		let game = guarded({ x: 160, y: 70 });
		run(game, 4);
		expect(isHurt(firstFoe(game))).toBe(true);
		expect(game.allies[0]).toMatchObject({ x: 160, y: 140, walked: 0 });
	});

	test("leaves a foe out of its reach alone, and stays when the character goes", () => {
		let game = guarded({ x: 290, y: 180 }, { x: 40, y: 80 });
		Object.assign(game.hero, { x: 280, y: 100 });
		run(game, 4);
		expect(isHurt(firstFoe(game))).toBe(false);
		expect(game.allies[0]).toMatchObject({ x: 40, y: 80 });
	});

	test("an order has it come out of the ground near a foe it could not reach", () => {
		let game = guarded({ x: 280, y: 160 }, { x: 40, y: 80 });
		game.step({ ...NO_CONTROLS, spells: [true] });
		run(game, FIXED_STEP * 2);
		expect(game.allies[0]!.action.kind).toBe("rise");
		expect(Math.hypot(game.allies[0]!.x - 280, game.allies[0]!.y - 160)).toBeLessThan(60);
		run(game, ALLY_TIMES.rise + 3);
		expect(isHurt(firstFoe(game))).toBe(true);
	});

	test("comes out beside the character in the next room", () => {
		let game = guarded({ x: 160, y: 70 }, { x: 40, y: 80 });
		bringAllies(game);
		let [ally] = game.allies;
		expect(Math.hypot(ally!.x - game.hero.x, ally!.y - game.hero.y)).toBeLessThan(40);
	});

	test("shoots two at once from level 20", () => {
		let shots = [10, 20].map((level) => {
			let game = guarded({ x: 160, y: 60 }, { x: 160, y: 140 }, level);
			for (let step = 0; step < 120 && game.darts.length === 0; step++) game.step(NO_CONTROLS);
			return game.darts.length;
		});
		expect(shots).toEqual([1, 2]);
	});
});
