/**
 * Plays magic step by step in an empty room: casting, chanting and aiming, every spell at its first level
 * and at its last effect, Kagutsuchi's fire, and trained basic spells against new advanced ones.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Foe, FoeSpecies, GodId, Room, Vector } from "../types";

import { calledBy } from "../allies/kinds/index";
import { FIXED_STEP, FOE_ARMOR_LOSS, KAGUTSUCHI } from "../balance";
import { resolveHit } from "../combat";
import { createFoe } from "../floor";

import type { Blow, SpellEvent, SpellWorld } from "./field";
import type { MagicInput } from "./magic";
import type { MagicStats } from "./progress";
import type { SpellId } from "./spells";

import { Aim } from "./aim";
import { BURN, MANA, SLOWED, SPELL_PUSH } from "./balance";
import { WALL } from "./branches/fire/balance";
import { CHAIN } from "./branches/lightning/balance";
import { endsOf } from "./branches/portals/craft";
import { Magic } from "./magic";
import { learnSpell, magicStatsOf, noMagic } from "./progress";
import { lastLevelOf, SPELLBOOK, SPELLS, statsAt } from "./spells";

/** Facing up, the way every foe of these tests stands from the character. */
const UP: Vector = { x: 0, y: -1 };

/** An empty room of one screen, with a pillar where a test asks for it. */
function emptyRoom(pillar?: { column: number; row: number }): Room {
	let tiles = Array.from({ length: 12 }, (_, row) =>
		Array.from({ length: 20 }, (_, column) => {
			let edge = row < 2 || row > 10 || column === 0 || column === 19;
			if (edge) return "#";
			return pillar?.column === column && pillar.row === row ? "o" : ".";
		}).join(""),
	);
	return {
		id: 0,
		at: { x: 0, y: 0 },
		tiles,
		doors: {},
		depth: 0,
		foes: [],
		fixtures: [],
		crystals: [],
		visited: true,
	};
}

/** What an arena starts with. */
interface ArenaOptions {
	level?: number;
	foes?: Foe[];
	god?: GodId | null;
	stats?: MagicStats;
	pillar?: { column: number; row: number };
}

/** The spells that stay on the character, which nobody feels until a blow lands. */
const CARRIED: ReadonlyArray<SpellId> = [
	"enchanted-edge",
	"floating-shield",
	"hard-skin",
	"frenzy",
];

/** The spells that act at once over a place and leave nothing there. */
const BURSTS: ReadonlyArray<SpellId> = ["battle-cry", "terror", "barrier", "medusa-gaze"];

/** The spells that do their work themselves; the ones that call an ally are tried with a whole game. */
const THROWN = SPELLS.filter(
	(spell) => calledBy(spell) === null && spell !== "invisibility" && !CARRIED.includes(spell),
);

/** The seconds a fight holds the button of a spell that goes on with it. */
const HOLDS = 2.5;

/** Those that show where they will land before they leave; one that goes on with its button leaves as it is pressed. */
const AIMED = THROWN.filter((spell) => SPELLBOOK[spell].held === undefined);

/**
 * A character at the bottom of a room with one spell. Foes stand still, and resolve hits by the game's
 * own order: shield, armor, life.
 */
/** The magic of a character without training, with a bar that pays the spell once whatever its level. */
function beginner(spell: SpellId, level: number): MagicStats {
	return { ...magicStatsOf(0), mana: Math.max(MANA.full, statsAt(spell, level).mana) };
}

class Arena implements SpellWorld {
	readonly given: Array<Parameters<SpellWorld["bestow"]>[0]> = [];
	readonly room: Room;
	readonly hero = { x: 160, y: 150 };
	readonly travelers: Vector[] = [];
	readonly magic: Magic;
	readonly aim = new Aim();
	readonly stats: MagicStats;
	events: SpellEvent[] = [];
	blows: { foe: number; blow: Blow; time: number }[] = [];
	earned = 0;
	stamina = 0;
	readonly threads = 0;
	readonly returns = 0;
	time = 0;
	#god: GodId | null;

	constructor(spell: SpellId, options: ArenaOptions = {}) {
		let { foes = [], god = null, level = 1, pillar, stats = beginner(spell, level) } = options;
		let progress = noMagic();
		learnSpell(progress, spell);
		progress.slots[0]!.level = level;
		this.room = emptyRoom(pillar);
		this.room.foes = foes;
		this.stats = stats;
		this.magic = new Magic(progress, stats);
		this.#god = god;
	}

	strike(foe: Foe, blow: Blow): boolean {
		this.blows.push({ foe: foe.id, blow, time: this.time });
		let guard =
			foe.shield === null ? null : { facing: foe.facing, time: Infinity, condition: foe.shield };
		let outcome = resolveHit(
			{ dodging: false, guard, stamina: foe.stamina, cost: 1, armor: foe.armor },
			blow.hit,
		);
		if (outcome.result === "blocked") return false;
		foe.burning = Math.max(foe.burning, blow.hit.effects?.burn ?? 0);
		if (outcome.result === "stopped") {
			foe.armor.condition = Math.max(0, outcome.armor - FOE_ARMOR_LOSS);
		} else this.#wound(foe, blow.bite);
		return true;
	}

	place(at: Vector): void {
		Object.assign(this.hero, at);
	}

	/** Always the lowest, so any chance of an echo is met. */
	random(): number {
		return 0;
	}

	/** Whoever is called can come. */
	canCall(): boolean {
		return true;
	}

	refresh(stamina: number): void {
		this.stamina += stamina;
	}

	/** Treats as many wounds as asked, as if the character had them all. */
	mend(most: number): number {
		return most;
	}

	call(): void {}

	veil(): void {}

	bestow(boon: Parameters<SpellWorld["bestow"]>[0]): void {
		this.given.push(boon);
	}

	learn(amount: number): void {
		this.earned += amount;
	}

	emit(event: SpellEvent): void {
		this.events.push(event);
	}

	/** Runs some seconds with the same input. */
	run(seconds: number, { stick, ...input }: Partial<MagicInput> = {}): void {
		for (let time = 0; time < seconds - 1e-9; time += FIXED_STEP) {
			this.time += FIXED_STEP;
			this.aim.step(stick ?? undefined, FIXED_STEP);
			this.magic.step(
				this,
				{
					spells: [false, false, false],
					move: { x: 0, y: 0 },
					front: UP,
					free: true,
					...input,
					stick: this.aim.stick,
				},
				{ god: this.#god, seconds: FIXED_STEP, stats: this.stats },
			);
			let { foes } = this.room;
			for (let foe of foes) {
				if (foe.burning <= 0) continue;
				foe.burning = Math.max(0, foe.burning - FIXED_STEP);
				let worn = foe.armor.condition - KAGUTSUCHI.armor * FIXED_STEP;
				foe.armor.condition = Math.max(0, worn);
				this.#wound(foe, KAGUTSUCHI.life * FIXED_STEP);
			}
		}
	}

	/** Holds the button through the chant, or taps it, or keeps it for as long as it is told, and lets go. */
	cast(input: Partial<MagicInput> = {}, seconds?: number): void {
		let [slot] = this.magic.progress.slots;
		this.run(seconds ?? SPELLBOOK[slot!.spell].numbers.chant + FIXED_STEP * 2, {
			spells: [true, false, false],
			...input,
		});
		this.run(FIXED_STEP, { ...input, spells: [false, false, false] });
	}

	/** The kinds of what has happened. */
	get kinds(): SpellEvent["kind"][] {
		return this.events.map(({ kind }) => kind);
	}

	/** The foes struck, each one once, in order. */
	get struck(): number[] {
		return [...new Set(this.blows.map(({ foe }) => foe))];
	}

	/** Takes life from a foe, and the foe from the room at zero. */
	#wound(foe: Foe, bite: number): void {
		foe.life -= bite;
		if (foe.life <= 1e-6) this.room.foes = this.room.foes.filter((other) => other !== foe);
	}
}

/** A foe that takes any number of hits, so a test counts them all. */
function dummy(id: number, x: number, y: number, species: FoeSpecies = "skeleton"): Foe {
	let foe = createFoe(id, species, { x, y });
	foe.life = 1000;
	return foe;
}

/** Casts a spell once at a level and lets it finish. */
function castOnce(spell: SpellId, level: number, foes: Foe[]): Arena {
	let arena = new Arena(spell, { level, foes });
	arena.cast();
	arena.run(16);
	return arena;
}

describe("casting", () => {
	test("spends mana, waits for the cooldown, and mana returns after a pause", () => {
		let arena = new Arena("fireball");
		let { cooldown, mana } = statsAt("fireball", 1);
		arena.cast();

		expect(arena.magic.mana).toBeCloseTo(MANA.full - mana);
		expect(arena.magic.status(0)!.cooling).toBeGreaterThan(0.9);
		expect(arena.magic.speed).not.toBeNull();
		arena.run(0.4);
		arena.cast();
		expect(arena.kinds.filter((kind) => kind === "cast")).toHaveLength(1);
		expect(arena.kinds).toContain("cooling");
		arena.run(cooldown);
		expect(arena.magic.status(0)!.cooling).toBe(0);
		expect(arena.magic.speed).toBeNull();
		expect(arena.magic.mana).toBeGreaterThan(MANA.full - mana);
		arena.run(30);
		expect(arena.magic.mana).toBe(MANA.full);
	});

	test("leaves once when its button is let go, and a free slot does nothing", () => {
		let arena = new Arena("spark");
		arena.run(3, { spells: [true, true, false] });
		expect(arena.kinds).toEqual([]);
		arena.run(0.5);

		expect(arena.kinds.filter((kind) => kind === "cast")).toHaveLength(1);
	});

	test("without enough mana it says so and spends nothing", () => {
		let arena = new Arena("fireball");
		arena.magic.mana = 3;
		arena.cast();

		expect(arena.kinds).toEqual(["no-mana"]);
		expect(arena.magic.mana).toBeCloseTo(3, 0);
	});

	test("a press just before another action ends is remembered, and an old one is not", () => {
		let soon = new Arena("spark");
		soon.run(FIXED_STEP, { spells: [true, false, false], free: false });
		soon.run(0.1, { free: false });
		soon.run(0.1);
		let late = new Arena("spark");
		late.run(FIXED_STEP, { spells: [true, false, false], free: false });
		late.run(0.4, { free: false });
		late.run(0.1);

		expect(soon.kinds).toContain("cast");
		expect(late.kinds).not.toContain("cast");
	});

	test("a night's rest fills the mana, and leaving a room takes its spells away", () => {
		let arena = new Arena("wall-of-flames");
		arena.cast();
		expect(arena.magic.field.zones).toHaveLength(1);
		arena.magic.leave();
		expect(arena.magic.field.zones).toHaveLength(0);
		expect(arena.magic.mana).toBeLessThan(MANA.full);
		arena.magic.rest(arena.stats);
		expect(arena.magic.mana).toBe(MANA.full);
		expect(arena.magic.status(0)!.cooling).toBe(0);
	});
});

describe("skills", () => {
	test("an echo casts a spell again for free, a moment later", () => {
		let stats = { ...magicStatsOf(0), echo: 0.25 };
		let arena = new Arena("shard", { foes: [dummy(1, 160, 90)], stats });
		arena.cast();
		arena.run(0.9);

		expect(arena.blows).toHaveLength(2);
		expect(arena.kinds.filter((kind) => kind === "echo")).toHaveLength(1);
		expect(MANA.full - arena.magic.mana).toBeCloseTo(statsAt("shard", 1).mana);
	});

	test("a shorter chant leaves sooner", () => {
		let arena = new Arena("storm", { stats: { ...magicStatsOf(0), chant: 0.5 } });
		arena.run(SPELLBOOK.storm.numbers.chant * 0.6, { spells: [true, false, false] });
		arena.run(FIXED_STEP);

		expect(arena.kinds).toContain("cast");
	});
});

describe("a bigger bar", () => {
	test.each(SPELLS)("changes neither the price, the wait nor the power of %s", (spell) => {
		let price = statsAt(spell, 10).mana;
		let [small, big] = [price, price * 4].map((mana) => {
			let stats = { ...magicStatsOf(0), mana };
			let arena = new Arena(spell, { level: 10, foes: [dummy(1, 160, 110)], stats });
			let { mana: asked } = arena.magic.status(0)!;
			arena.cast();
			let { cooling } = arena.magic.status(0)!;
			arena.run(3);
			return { asked, cooling, powers: arena.blows.map(({ blow }) => blow.hit.power) };
		});
		expect(small!.asked).toBe(price);
		expect(big).toEqual(small);
	});
});

describe("chanting", () => {
	let chanted = SPELLS.filter((spell) => SPELLBOOK[spell].numbers.chant > 0);

	test("only the superior and the ancestral spells need it", () => {
		expect(chanted).toEqual(
			SPELLS.filter((spell) => ["superior", "ancestral"].includes(SPELLBOOK[spell].rank)),
		);
	});

	test.each(chanted)("%s waits whole until its button is let go, which costs mana", (spell) => {
		let arena = new Arena(spell);
		arena.run(SPELLBOOK[spell].numbers.chant * 0.8, { spells: [true, false, false] });

		expect(arena.kinds).toEqual(["chanting"]);
		expect(arena.magic.chant).toMatchObject({ slot: 0, spell });
		expect(arena.magic.mana).toBe(MANA.full);
		arena.run(SPELLBOOK[spell].numbers.chant * 0.6, { spells: [true, false, false] });
		expect(arena.kinds).toEqual(["chanting"]);
		arena.run(FIXED_STEP);
		expect(arena.kinds).toContain("cast");
		expect(arena.magic.mana).toBeLessThan(MANA.full);
	});

	test("letting go early ends the chant before it leaves, toward where it was aimed", () => {
		let arena = new Arena("meteor");
		let right = { x: 1, y: 0 };
		arena.run(0.5, { spells: [true, false, false], move: right });
		arena.run(0.5, { move: UP });
		expect(arena.kinds).toEqual(["chanting"]);
		arena.run(0.5);

		expect(arena.kinds).toEqual(["chanting", "cast"]);
		expect(arena.magic.direction).toEqual(right);
	});

	test.each([
		["a finger back on its button", { spells: [false, false, false], cancel: true }],
		["a hit", { spells: [true, false, false], free: false }],
	])("%s cancels it for free", (_, input) => {
		let arena = new Arena("meteor");
		arena.run(1, { spells: [true, false, false] });
		arena.run(FIXED_STEP, input);
		arena.run(1, { spells: [true, false, false] });

		expect(arena.kinds.slice(0, 2)).toEqual(["chanting", "cancelled"]);
		expect(arena.kinds).not.toContain("cast");
		expect(arena.magic.mana).toBe(MANA.full);
	});
});

describe("aiming", () => {
	test("follows the front, with a pull toward the nearest foe close to it", () => {
		let near = new Arena("shard", { foes: [dummy(1, 185, 90)] });
		near.cast();
		near.run(1);
		let aside = new Arena("shard", { foes: [dummy(1, 240, 145)] });
		aside.cast();
		aside.run(1);

		expect(near.struck).toEqual([1]);
		expect(aside.struck).toEqual([]);
		expect(aside.magic.direction).toEqual(UP);
	});

	test("reaches a foe halfway between two sides, and prefers the one in front", () => {
		let { x, y } = new Arena("shard").hero;
		let halfway = new Arena("shard", { foes: [dummy(1, x + 40, y - 40)] });
		halfway.cast();
		halfway.run(1);
		let both = new Arena("shard", { foes: [dummy(1, x + 38, y - 40), dummy(2, x, y - 62)] });
		both.cast();
		both.run(1);

		expect(halfway.struck).toEqual([1]);
		expect(both.struck).toEqual([2]);
	});

	test("the right stick decides, and still does a moment after it is let go", () => {
		let foes = [dummy(1, 160, 90), dummy(2, 240, 150)];
		let arena = new Arena("shard", { foes });
		arena.run(0.1, { stick: { x: 1, y: 0 } });
		arena.run(0.3, { stick: { x: 0, y: 0 } });
		arena.cast();
		arena.run(3);
		expect(arena.struck).toEqual([2]);
		arena.cast();
		arena.run(1);
		expect(arena.struck).toEqual([2, 1]);
	});

	test("a diagonal stays when its two keys come up one after the other", () => {
		let half = Math.SQRT1_2;
		let arena = new Arena("shard");
		let spells = [true, false, false];
		arena.run(0.4, { spells, move: { x: half, y: -half } });
		arena.run(0.04, { spells, move: UP });
		arena.run(0.3, { spells });
		arena.run(FIXED_STEP);
		expect(arena.magic.direction.x).toBeCloseTo(half);

		let turned = new Arena("shard");
		turned.run(0.4, { spells, move: { x: half, y: -half } });
		turned.run(0.3, { spells, move: UP });
		turned.run(FIXED_STEP);
		expect(turned.magic.direction).toEqual(UP);
	});

	test("the eight ways of the keys reach a foe anywhere, and choose the one turned toward", () => {
		for (let degrees = 0; degrees < 360; degrees += 15) {
			let angle = (degrees * Math.PI) / 180;
			let [x, y] = [160, 90];
			let foe = dummy(1, x + Math.cos(angle) * 40, y + Math.sin(angle) * 40);
			let near = (Math.round(degrees / 45) * Math.PI) / 4;
			let arena = new Arena("shard", { foes: [foe] });
			Object.assign(arena.hero, { x, y });
			arena.run(0.3, {
				spells: [true, false, false],
				move: { x: Math.cos(near), y: Math.sin(near) },
			});

			expect(arena.magic.aimed!.foes, `${degrees} degrees`).toEqual([foe]);
		}
	});

	test.each(AIMED)("%s lands where the aim showed", (spell) => {
		let foes = [dummy(1, 200, 110), dummy(2, 215, 120)];
		let arena = new Arena(spell, { foes, level: lastLevelOf(spell) });
		let { chant } = SPELLBOOK[spell].numbers;
		arena.run(chant + 0.3, { spells: [true, false, false], move: { x: 1, y: -1 } });
		let { circles, direction, wall } = arena.magic.aimed!;
		arena.run(FIXED_STEP);
		let { falls, zones } = arena.magic.field;

		expect(arena.magic.direction).toEqual(direction);
		let landed = [
			...falls,
			...zones.filter(({ kind }) => !["wall", "eclipse", "gale"].includes(kind)),
		];
		let places = landed
			.flatMap((one) => ("kind" in one && one.kind === "doors" ? endsOf(one) : [one]))
			.map(({ x, y }) => [x, y]);
		if (spell === "healing") {
			expect(arena.events.at(-1)).toMatchObject({ kind: "mended", ...arena.hero });
			expect(arena.events).toContainEqual({ kind: "explosion", spell, ...circles[0] });
		} else if (spell === "blink") {
			expect(circles).toMatchObject([arena.hero]);
		} else if (BURSTS.includes(spell)) {
			expect(arena.events).toContainEqual({ kind: "explosion", spell, ...circles[0] });
		} else if (circles.length > 0) {
			let shown = circles.map(({ x, y }) => [x, y]).slice(0, places.length);
			expect(places.slice(0, shown.length)).toEqual(shown);
			expect(places).not.toEqual([]);
		}
		if (wall !== null && spell !== "tidal-wave") expect(zones[0]).toMatchObject(wall);
	});

	test("a pillar hides a foe from the aim and stops what flies", () => {
		let arena = new Arena("fireball", {
			foes: [dummy(1, 168, 60)],
			pillar: { column: 10, row: 6 },
		});
		arena.hero.x = 168;
		arena.cast();
		arena.run(2);

		expect(arena.struck).toEqual([]);
		expect(arena.kinds).toContain("impact");
	});

	test("a shield in front stops a bolt, and nothing stops what falls from above", () => {
		let guards = (["shard", "meteor"] as const).map((spell) => {
			let guard = dummy(1, 160, 90, "guard");
			guard.facing = "down";
			castOnce(spell, 1, [guard]);
			return guard;
		});

		expect(guards[0]).toMatchObject({ life: 1000, armor: { condition: 1 } });
		expect(guards[1]!.life).toBeLessThan(1000);
	});
});

describe("fire", () => {
	test("Fireball hits one foe, and in the end burns it and explodes on the others", () => {
		let foes = (): Foe[] => [dummy(1, 160, 90), dummy(2, 178, 80)];
		let first = castOnce("fireball", 1, foes());
		let last = castOnce("fireball", 10, foes());

		expect(first.struck).toEqual([1]);
		expect(first.blows[0]!.blow).toMatchObject({ hit: { effects: {} } });
		expect(last.struck).toEqual([1, 2]);
		expect(last.blows[1]!.blow.hit.effects).toEqual({ burn: BURN });
		expect(last.blows[1]!.blow.hit.power).toBeLessThan(last.blows[0]!.blow.hit.power);
	});

	test("Wall of Flames hurts whoever is in it, and in the end is longer, burns and pushes back", () => {
		let foes = (): Foe[] => [dummy(1, 160, 110), dummy(2, 198, 110), dummy(3, 160, 60)];
		let first = castOnce("wall-of-flames", 1, foes());
		let last = castOnce("wall-of-flames", 20, foes());

		expect(first.struck).toEqual([1]);
		expect(first.blows).toHaveLength(WALL.time / WALL.every);
		expect(last.struck).toEqual([1, 2]);
		let { hit, push } = last.blows[0]!.blow;
		expect(hit.effects).toEqual({ burn: BURN });
		expect(push.y).toBeCloseTo(-SPELL_PUSH.strong);
	});

	test("Meteor is one explosion, and in the end three that stun, burn and leave fire", () => {
		let foes = (): Foe[] => [dummy(1, 160, 90), dummy(2, 235, 90), dummy(3, 160, 60)];
		let first = castOnce("meteor", 1, foes());
		let last = castOnce("meteor", 35, foes());

		expect(first.struck).toEqual([1, 3]);
		expect(first.blows).toHaveLength(2);
		expect(first.blows[0]!.blow.stagger).toBeLessThan(1);
		expect(last.struck.sort((one, other) => one - other)).toEqual([1, 2, 3]);
		expect(last.kinds.filter((kind) => kind === "explosion")).toHaveLength(3);
		expect(last.blows[0]!.blow).toMatchObject({
			hit: { effects: { burn: BURN } },
			stagger: SPELLBOOK.meteor.stun!,
		});
		expect(last.blows.length).toBeGreaterThan(8);
	});
});

describe("ice", () => {
	test("Shard stops at the first foe, and in the end slows and goes through", () => {
		let foes = (): Foe[] => [dummy(1, 160, 110), dummy(2, 160, 70)];
		let first = castOnce("shard", 1, foes());
		let last = castOnce("shard", 10, foes());

		expect(first.struck).toEqual([1]);
		expect(first.blows[0]!.blow.hit.effects).toEqual({});
		expect(last.struck).toEqual([1, 2]);
		expect(last.blows[0]!.blow.hit.effects).toEqual({ slow: SLOWED });
	});

	test("Blizzard hurts an area again and again, and in the end is wider, slows and follows", () => {
		let foes = (): Foe[] => [dummy(1, 160, 90), dummy(2, 205, 90)];
		let first = castOnce("blizzard", 1, foes());
		let last = new Arena("blizzard", { level: 20, foes: foes() });
		last.cast();
		last.run(0.2);

		expect(first.struck).toEqual([1]);
		expect(first.blows.length).toBeGreaterThan(5);
		expect(last.struck).toEqual([1, 2]);
		expect(last.blows[0]!.blow.hit.effects).toEqual({ slow: SLOWED });
		last.room.foes = last.room.foes.filter(({ id }) => id === 2);
		last.room.foes[0]!.x = 280;
		last.run(4);
		expect(last.magic.field.zones[0]!.x).toBeGreaterThan(260);
	});

	test("Ice Prison holds a foe and breaks on it, and in the end holds three, explodes and leaves ice", () => {
		let foes = (): Foe[] => [
			dummy(1, 160, 90),
			dummy(2, 195, 90),
			dummy(3, 125, 90),
			dummy(4, 160, 65),
		];
		let first = castOnce("ice-prison", 1, foes());
		let last = castOnce("ice-prison", 35, foes());

		expect(first.struck).toEqual([1]);
		expect(first.blows).toHaveLength(2);
		expect(first.blows[0]!.blow).toMatchObject({ bite: 0, hit: { effects: {} } });
		expect(first.blows[0]!.blow.stagger).toBeGreaterThan(1);
		expect(first.blows[1]!.time - first.blows[0]!.time).toBeCloseTo(2, 1);
		expect(first.blows[1]!.blow.hit.power).toBeCloseTo(statsAt("ice-prison", 1).power);
		expect(last.kinds.filter((kind) => kind === "frozen")).toHaveLength(3);
		expect(last.struck.sort((one, other) => one - other)).toEqual([1, 2, 3, 4]);
		expect(last.blows[0]!.blow.hit.effects).toEqual({ slow: SLOWED });
		expect(last.blows.some(({ blow }) => blow.bite === 0.25)).toBe(true);
	});
});

describe("lightning", () => {
	test("Spark is one, and in the end three that stun and hit each foe once", () => {
		let foes = (): Foe[] => [dummy(1, 160, 90), dummy(2, 178, 90), dummy(3, 142, 90)];
		let first = castOnce("spark", 1, foes());
		let last = castOnce("spark", 10, foes());

		expect(first.struck).toEqual([1]);
		expect(last.struck.sort((one, other) => one - other)).toEqual([1, 2, 3]);
		expect(last.blows).toHaveLength(3);
		expect(last.blows[0]!.blow.stagger).toBe(SPELLBOOK.spark.stun!);
	});

	test("Chain Lightning jumps between foes, and in the end reaches more, stuns and returns mana", () => {
		let foes = (): Foe[] =>
			Array.from({ length: 8 }, (_, index) => dummy(index + 1, 160 + index * 15, 100));
		let first = castOnce("chain-lightning", 1, foes());
		let last = new Arena("chain-lightning", { level: 20, foes: foes() });
		last.cast();

		expect(first.struck).toEqual([1, 2, 3, 4]);
		let powers = first.blows.map(({ blow }) => blow.hit.power);
		expect(powers).toEqual(powers.sort((one, other) => other - one));
		expect(last.struck).toHaveLength(CHAIN.more);
		expect(last.blows[0]!.blow.stagger).toBe(SPELLBOOK["chain-lightning"].stun!);
		let { mana } = statsAt("chain-lightning", 20);
		expect(last.magic.mana).toBeCloseTo(MANA.full - mana + CHAIN.more * CHAIN.restores);
	});

	test("Storm shares its bolts, and in the end drops twice as many that stun, push and charge the floor", () => {
		let foes = (): Foe[] => [dummy(1, 100, 60), dummy(2, 220, 60), dummy(3, 160, 60)];
		let first = castOnce("storm", 1, foes());
		let last = castOnce("storm", 35, foes());
		/** The bolts that landed. */
		function bolts(arena: Arena): number {
			return arena.kinds.filter((kind) => kind === "explosion").length;
		}

		expect(first.struck.sort((one, other) => one - other)).toEqual([1, 2, 3]);
		expect(bolts(first)).toBe(10);
		expect(first.blows).toHaveLength(10);
		expect(bolts(last)).toBe(20);
		expect(last.blows.length).toBeGreaterThan(20);
		expect(last.blows[0]!.blow.stagger).toBe(SPELLBOOK.storm.stun!);
		expect(Math.hypot(...Object.values(last.blows[0]!.blow.push))).toBeCloseTo(SPELL_PUSH.strong);
	});
});

describe("every spell", () => {
	test.each(THROWN)("%s learns once for each cast that reaches a foe, and earns magic", (spell) => {
		let missed = castOnce(spell, 1, []);
		let landed = castOnce(spell, 1, [dummy(1, 160, 105), dummy(2, 160, 100)]);

		expect(missed.magic.progress.slots[0]).toMatchObject({ level: 1, uses: 0 });
		expect(missed.earned).toBe(0);
		expect(landed.magic.progress.slots[0]).toMatchObject({ level: 1, uses: 1 });
		expect(landed.earned).toBeGreaterThan(0);
	});

	test.each(THROWN)("%s says when a level gives it an effect", (spell) => {
		let arena = new Arena(spell, { level: 4, foes: [dummy(1, 160, 105)] });
		arena.magic.progress.slots[0]!.uses = 100;
		arena.cast();
		arena.run(4);

		let { effect } = SPELLBOOK[spell].improvements[0]!;
		expect(arena.events.find(({ kind }) => kind === "improved")).toMatchObject({
			level: 5,
			effect,
		});
	});

	test.each(SPELLS)("%s always plays the same, and leaves nothing behind", (spell) => {
		let level = lastLevelOf(spell);
		let foes = (): Foe[] => [dummy(1, 160, 90), dummy(2, 200, 80), dummy(3, 120, 70)];
		let [one, other] = [castOnce(spell, level, foes()), castOnce(spell, level, foes())];
		for (let arena of [one, other]) arena.run(4);

		expect(one.blows).toEqual(other.blows);
		expect(one.magic.field).toMatchObject({ bolts: [], zones: [], falls: [], storms: [] });
	});
});

describe("Kagutsuchi's fire", () => {
	/** The foes that burned after lighting the first of a row. */
	function burned(god: GodId | null, apart: number): number {
		let foes = [0, 1, 2, 3].map((index) => dummy(index, 60 + index * apart, 60));
		foes[0]!.burning = BURN;
		let arena = new Arena("fireball", { foes, god });
		arena.run(10);
		expect(foes.every((foe) => foe.burning === 0)).toBe(true);
		return foes.filter((foe) => foe.life < 1000).length;
	}

	test("passes between foes close together, and always goes out", () => {
		expect(burned("kagutsuchi", 25)).toBe(4);
		expect(burned("kagutsuchi", 50)).toBe(1);
		expect(burned("tyr", 25)).toBe(1);
	});
});

describe("a trained basic spell beside a new advanced one", () => {
	const PAIRS = [
		["fireball", "wall-of-flames"],
		["fireball", "meteor"],
		["shard", "blizzard"],
		["shard", "ice-prison"],
		["spark", "chain-lightning"],
		["spark", "storm"],
		["gust", "whirlwind"],
		["gust", "hurricane"],
		["rock", "spikes"],
		["ray-of-light", "sanctuary"],
		["ray-of-light", "healing"],
		["venom-dart", "mist"],
		["venom-dart", "eclipse"],
		["energy-orb", "energy-beam"],
		["energy-orb", "overflow"],
		["nail", "chains"],
		["nail", "magnet"],
	] as const satisfies [SpellId, SpellId][];

	/** The magic of somebody early in their first level, and of somebody in their second. */
	const POINTS = { early: 200, later: 1200 } as const;

	/** Casts as somebody in a fight does, who keeps the button of a spell that goes on with it for a while. */
	function use(arena: Arena, spell: SpellId): void {
		arena.cast({}, SPELLBOOK[spell].held === undefined ? undefined : HOLDS);
	}

	/** Casts as often as it can for twenty seconds, and answers the life taken from everyone. */
	function harvest(
		spell: SpellId,
		level: number,
		foes: Foe[],
		points: number = POINTS.early,
	): number {
		let seconds = 20;
		let stats = magicStatsOf(points);
		let arena = new Arena(spell, { level, foes, stats });
		let before = foes.reduce((sum, foe) => sum + foe.life, 0);
		while (arena.time < seconds) {
			if (arena.magic.status(0)!.cooling === 0 && arena.magic.status(0)!.affordable)
				use(arena, spell);
			else arena.run(FIXED_STEP);
		}
		return before - arena.room.foes.reduce((sum, foe) => sum + foe.life, 0);
	}

	/** Foes of floor 8 with a lot of life, standing together. */
	function group(count: number): Foe[] {
		return Array.from({ length: count }, (_, index) => {
			let at = { x: 150 + (index % 3) * 18, y: 105 - Math.floor(index / 3) * 18 };
			let foe = createFoe(index, "skeleton", at, { floor: 8 });
			foe.life = 1000;
			return foe;
		});
	}

	test.each(PAIRS)(
		"past the first level, %s at its last effect does more than a new %s to one foe",
		(basic, advanced) => {
			let trained = harvest(basic, lastLevelOf(basic), group(1), POINTS.later);
			let fresh = harvest(advanced, 1, group(1), POINTS.later);

			expect(trained).toBeGreaterThan(fresh);
		},
	);

	test.each(PAIRS)("a %s at level 1 leaves a reason to learn %s", (basic, advanced) => {
		let fresh = harvest(basic, 1, group(6));
		let trained = harvest(advanced, lastLevelOf(advanced), group(6));

		expect(trained).toBeGreaterThan(fresh);
	});

	/** Healing is worth the wound it treats and chains catch one foe, so they hurt a group less than their rank. */
	const FIGHTERS = PAIRS.filter(([, advanced]) => advanced !== "healing" && advanced !== "chains");

	/** Those whose first cast already reaches a group. */
	const WIDE = PAIRS.filter(([, advanced]) => advanced !== "chains");

	/** The life one cast takes from everyone, once it is over. */
	function burst(spell: SpellId, level: number, foes: Foe[]): number {
		let arena = new Arena(spell, { level, foes, stats: magicStatsOf(200) });
		use(arena, spell);
		arena.run(16);
		return foes.reduce((sum, foe) => sum + 1000 - foe.life, 0);
	}

	test.each(WIDE)(
		"one cast of a trained %s takes less from a group than one of a new %s",
		(basic, advanced) => {
			expect(burst(advanced, 1, group(6))).toBeGreaterThan(
				burst(basic, lastLevelOf(basic), group(6)),
			);
		},
	);

	test.each(FIGHTERS)("a trained %s does less to a group than a trained %s", (basic, advanced) => {
		let simple = harvest(basic, lastLevelOf(basic), group(6));

		expect(harvest(advanced, lastLevelOf(advanced), group(6))).toBeGreaterThan(simple);
	});
});
