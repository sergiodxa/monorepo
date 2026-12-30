/**
 * Tests for the allies: how they are called, follow, choose, strike and fall, whom the foes go for, and
 * what the character earns from it, all played through the steps of a fight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { EffectId, FoeSpecies, GameEvent } from "../types";

import { createFight, firstFoe, run } from "../../../test/foes";
import { goDown, growthAt, startGame } from "../../../test/game";
import { FIXED_STEP } from "../balance";
import { NO_CONTROLS, type Game } from "../engine";
import { mindOf } from "../foes/mind";
import { SPECIES } from "../foes/species";
import { isAwake } from "../foes/state";
import { plainFocus } from "../gear";
import { ECLIPSE } from "../magic/branches/darkness/balance";
import { knownSpell, learnSpell } from "../magic/progress";
import { SPELLBOOK } from "../magic/spells";
import { isBlocked } from "../movement";
import { hurt, strikeHero } from "../strikes";
import { isHead } from "../tiamat/kinds";

import type { AllyKind } from "./kinds/index";
import type { Ally } from "./state";

import { ALLY_TIMES, ALONE, ANSWERS, CATCHES_UP, GROWS, LASTS, STARTS } from "./balance";
import {
	bringAllies,
	callAlly,
	callHelper,
	describeAllies,
	dismissForgotten,
	restoreAllies,
} from "./company";
import { hitFoe, strikeAlly } from "./hits";
import { ALLIES, ALLY_KINDS } from "./kinds/index";
import { chooseQuarry, createAlly, powerOfAlly, quarryOf, wholeOfAlly } from "./state";

/** Puts a risen ally in a fight. */
function join(game: Game, kind: AllyKind, at = { x: 160, y: 140 }, level = 1): Ally {
	let ally = createAlly(kind, at, { level });
	ally.action = { kind: "free", time: 0 };
	game.allies.push(ally);
	return ally;
}

/** A fight whose character knows one spell in the first slot. */
function withSpell(kind: AllyKind, level = 1, foes: FoeSpecies[] = []): Game {
	let game = createFight(foes);
	game.lastBeaten = "skeleton";
	learnSpell(game.progress.magic, ALLIES[kind].spell);
	game.progress.magic.slots[0]!.level = level;
	game.magic.mana = 1000;
	return game;
}

/** Holds the button of the first spell through its chant, lets go, and answers what happened. */
function cast(game: Game): GameEvent["kind"][] {
	let [slot] = game.progress.magic.slots;
	let time = SPELLBOOK[slot!.spell].numbers.chant + 0.05;
	let happened = run(game, time, { controls: { spells: [true, false, false] } });
	return [...happened, ...run(game, 0.05)];
}

/** A hit from above with some power. */
function blow(power: number) {
	return { power, direction: { x: 0, y: 1 } };
}

describe("forgetting the spell of an ally", () => {
	/** A fight with the wolf called, whose spell is in the first slot. */
	function withWolf(): Game {
		let game = withSpell("wolf");
		cast(game);
		run(game, ALLY_TIMES.rise + 0.1);
		expect(game.allies.map(({ kind }) => kind)).toEqual(["wolf"]);
		return game;
	}

	test("a grimoire read in its place sends it away", () => {
		let game = withWolf();
		game.reading = { id: "grimoire", spell: "fireball" };
		expect(game.forget(0)).toBe("learned");
		expect(game.allies).toEqual([]);
	});

	test("a cheat that puts another spell in its place sends it away, and only it", () => {
		let game = withWolf();
		game.cheat({ kind: "spell", spell: "golem", slot: 1, level: 1 });
		join(game, "golem");
		game.cheat({ kind: "spell", spell: "fireball", slot: 0, level: 1 });
		expect(game.allies.map(({ kind }) => kind)).toEqual(["golem"]);
	});

	test("changing its level or its button keeps it", () => {
		let game = withWolf();
		let { spell } = ALLIES.wolf;
		game.cheat({ kind: "spell", spell, slot: 0, level: 9 });
		game.cheat({ kind: "spell", spell, slot: 2, level: 9 });
		expect(game.allies.map(({ kind }) => kind)).toEqual(["wolf"]);
	});

	test("whoever a set brought stays, though it is of the same kind", () => {
		let game = withWolf();
		callHelper(game, { kind: "wolf", level: 1, seconds: 40 });
		expect(game.allies).toHaveLength(2);
		game.cheat({ kind: "spell", spell: "fireball", slot: 0, level: 1 });
		expect(game.allies.map(({ helps }) => helps)).toEqual(["wolf"]);
	});

	test("a save leaves out whoever a set brought, and keeps the one of the spell", () => {
		let game = withWolf();
		callHelper(game, { kind: "wolf", level: 7, seconds: 40 });
		let saved = describeAllies(game);
		expect(saved).toMatchObject([{ kind: "wolf", level: 1 }]);
		game.allies = [];
		restoreAllies(game, saved);
		expect(game.allies.map(({ helps, kind }) => ({ helps, kind }))).toEqual([{ kind: "wolf" }]);
	});

	test("a playthrough saved with more of them than spells brings back only the known ones", () => {
		let game = withSpell("wolf");
		let at = { level: 1, life: 1, x: 160, y: 140 };
		restoreAllies(game, [
			{ kind: "wolf", ...at },
			{ kind: "golem", ...at },
		]);
		expect(game.allies.map(({ kind }) => kind)).toEqual(["wolf"]);
	});
});

describe("calling", () => {
	test.each(ALLY_KINDS)("the spell of the %s has it rise ahead of the character", (kind) => {
		let game = withSpell(kind);
		cast(game);
		expect(game.allies).toMatchObject([{ kind, action: { kind: "rise" }, life: 1 }]);
		expect(game.allies[0]!.y).toBeLessThan(game.hero.y);
		run(game, ALLY_TIMES.rise + 0.1);
		expect(game.allies[0]!.action.kind).not.toBe("rise");
	});

	test("casting again replaces the ally, and the others stay", () => {
		let game = withSpell("warrior");
		join(game, "archer");
		cast(game);
		let [, first] = game.allies;
		first!.life = 0.2;
		run(game, SPELLBOOK["skeleton-warrior"].numbers.cooldown.from + 1);
		cast(game);
		expect(game.allies.map(({ kind }) => kind).sort()).toEqual(["archer", "warrior"]);
		expect(game.allies.find(({ kind }) => kind === "warrior")!.life).toBe(1);
	});

	test("a warrior, an archer, a mage and a golem can be there at once", () => {
		let game = createFight([]);
		for (let kind of ["warrior", "archer", "mage", "golem"] as const)
			callAlly(game, kind, { x: 160, y: 100 }, { isWoven: false, level: 1 });
		expect(game.allies).toHaveLength(4);
	});

	describe("several elementals", () => {
		/** The elementals of three spells. */
		const THREE = ["golem", "fire-elemental", "ice-elemental"] as const;

		test("one comes beside another, and everybody stays", () => {
			let game = withSpell("fire-elemental");
			join(game, "golem");
			join(game, "warrior");
			let told = cast(game);

			expect(game.allies.map(({ kind }) => kind)).toEqual(["golem", "warrior", "fire-elemental"]);
			expect(told).not.toContain("ally-left");
		});

		test("the same spell replaces only its own", () => {
			let game = createFight([]);
			let call = (kind: AllyKind) =>
				callAlly(game, kind, { x: 160, y: 100 }, { isWoven: false, level: 1 });
			for (let kind of THREE) call(kind);
			for (let ally of game.allies) ally.life = 0.2;
			game.takeEvents();
			call("fire-elemental");

			expect(game.allies.map(({ kind, life }) => [kind, life])).toEqual([
				["golem", 0.2],
				["ice-elemental", 0.2],
				["fire-elemental", 1],
			]);
			let left = game.takeEvents().filter(({ kind }) => kind === "ally-left");
			expect(left).toMatchObject([{ ally: "fire-elemental" }]);
		});

		test("a forgotten spell sends only its own away", () => {
			let game = createFight([]);
			for (let kind of THREE) join(game, kind);
			dismissForgotten(game, ALLIES.golem.spell);
			expect(game.allies.map(({ kind }) => kind)).toEqual(["fire-elemental", "ice-elemental"]);
		});

		test("a save brings all of them back, each as it was", () => {
			let before = createFight([]);
			for (let [index, kind] of THREE.entries()) {
				join(before, kind, { x: 120 + index * 40, y: 120 }, index + 2).life = 0.5 + index / 10;
			}
			let saved = describeAllies(before);
			let game = createFight([]);
			game.progress.magic.slots = THREE.map((kind) => ({
				spell: ALLIES[kind].spell,
				level: 1,
				uses: 0,
			}));
			restoreAllies(game, saved);
			expect(describeAllies(game)).toEqual(saved);
			expect(saved).toHaveLength(3);
		});

		test("all of them go through a door, each in a place of its own", () => {
			let game = createFight([]);
			for (let kind of THREE) join(game, kind);
			bringAllies(game);
			expect(game.allies.map(({ kind }) => kind)).toEqual([...THREE]);
			let places = game.allies.map(({ x, y }) => `${x},${y}`);
			expect(new Set(places).size).toBe(3);
			for (let ally of game.allies) expect(isBlocked(game, ally)).toBe(false);
		});
	});

	test("the aim shows the place where it rises", () => {
		let game = withSpell("archer");
		run(game, 0.3, { controls: { spells: [true, false, false] } });
		let [circle] = game.magic.aimed!.circles;
		run(game, 0.05);
		expect(game.allies[0]!.x).toBeCloseTo(circle!.x);
		expect(game.allies[0]!.y).toBeCloseTo(circle!.y);
	});

	test("nobody stays in the yard", () => {
		let game = createFight([]);
		Object.assign(game, { place: "yard" });
		callAlly(game, "warrior", { x: 160, y: 100 }, { isWoven: false, level: 1 });
		expect(game.allies).toEqual([]);
		expect(game.takeEvents().map(({ kind }) => kind)).toEqual(["ally-left"]);
	});

	test("its power and its life grow with the spell, and its power a little with the character's magic", () => {
		let game = createFight([]);
		let [low, high] = [createAlly("mage", game.hero), createAlly("mage", game.hero, { level: 35 })];
		expect(powerOfAlly(game, high)).toBeGreaterThan(powerOfAlly(game, low));
		expect(wholeOfAlly(game, high)).toBeGreaterThan(wholeOfAlly(game, low));
		let before = powerOfAlly(game, low);
		game.progress.attributes.magic += 400;
		expect(powerOfAlly(game, low)).toBeGreaterThan(before);
		expect(powerOfAlly(game, low)).toBeLessThan(before * 1.5);
	});
});

describe("deep floors", () => {
	/** What a character has trained: their level, the magic of each one of them, and the spell. */
	interface Training {
		level: number;
		magic: number;
		spell: number;
	}

	/** A fight with somebody who has trained, beside one ally, and with a foe that never falls. */
	function trained(kind: AllyKind, floor: number, { level, magic, spell }: Training) {
		let game = createFight(["skeleton"], { at: { x: 30, y: 180 }, awake: true, floor });
		game.progress.growth = growthAt(level);
		for (let layer of game.progress.growth.layers) layer.magic = magic;
		game.progress.attributes.magic = magic;
		let foe = firstFoe(game);
		return { ally: join(game, kind, { x: foe.x, y: foe.y + 30 }, spell), foe, game };
	}

	/** The blows of a common foe an ally takes until it falls, in a fight that nobody wears down. */
	function blowsTaken(kind: AllyKind, floor: number, training: Training): number {
		let { foe, game } = trained(kind, floor, training);
		let blows = 0;
		for (let time = 0; time < 240 && game.allies.length > 0; time += FIXED_STEP) {
			Object.assign(foe, { life: 1e6 });
			game.leftAlone = 0;
			game.step(NO_CONTROLS);
			blows += game.takeEvents().filter(({ kind: what }) => what === "ally-hit").length;
		}
		expect(game.allies).toEqual([]);
		return blows;
	}

	test.each([
		["warrior", 3],
		["archer", 2],
		["mage", 2],
		["golem", 6],
	] as const)("on floor 75, a trained %s takes at least %d common blows", (kind, least) => {
		let blows = blowsTaken(kind, 75, { level: 5, magic: 300, spell: 30 });
		expect(blows).toBeGreaterThanOrEqual(least);
		expect(blows).toBeLessThanOrEqual(blowsTaken(kind, 1, { level: 1, magic: 0, spell: 1 }) * 2);
	});

	test("the depth by itself makes no ally tougher: one with no training falls to the first blow", () => {
		expect(blowsTaken("warrior", 75, { level: 1, magic: 0, spell: 1 })).toBe(1);
	});

	test("its life grows with every level of its spell, past the last effect too", () => {
		let game = createFight([]);
		let lives = [20, 21, 40, 80].map((level) =>
			wholeOfAlly(game, createAlly("warrior", game.hero, { level })),
		);
		expect(lives).toEqual([...new Set(lives)].sort((one, other) => one - other));
	});

	test("an ally keeps the share of its life it had when training makes it tougher", () => {
		let { ally, game } = trained("golem", 75, { level: 5, magic: 300, spell: 30 });
		ally.life = 0.4;
		let before = wholeOfAlly(game, ally);
		game.progress.growth.layers[0]!.magic += 500;
		expect(wholeOfAlly(game, ally)).toBeGreaterThan(before);
		expect(ally.life).toBe(0.4);
	});
});

describe("the gear the character wears", () => {
	/** A piece of armor and a shield with an effect each: what is worn answers with. */
	function dress(game: Game, armor: Partial<Record<EffectId, number>>, shield = {}): void {
		let of = (amounts: Partial<Record<EffectId, number>>) =>
			Object.entries(amounts).map(([effect, amount]) => ({ effect: effect as EffectId, amount }));
		let { gear } = game.progress;
		gear.body = { ...gear.body!, properties: of(armor) };
		if (gear.left?.type === "shield") gear.left = { ...gear.left, properties: of(shield) };
	}

	/** Plays with a foe and allies that never fall or strike, and answers what `note` says after each step. */
	function fought<T>(game: Game, seconds: number, note: () => T): T[] {
		let notes: T[] = [];
		for (let time = 0; time < seconds; time += FIXED_STEP) {
			game.leftAlone = 0;
			for (let foe of game.room.foes) foe.life = 1e6;
			for (let ally of game.allies) {
				Object.assign(ally, { life: 1, action: { kind: "rest", time: 0 } });
			}
			game.step(NO_CONTROLS);
			notes.push(note());
		}
		return notes;
	}

	/** A foe on top of an ally, with the character far from both. */
	function facing(kind: AllyKind, species: FoeSpecies, away = 20) {
		let foes = [{ species, at: { x: 160, y: 80 } }];
		let game = createFight(foes, { at: { x: 30, y: 180 }, awake: true });
		return { ally: join(game, kind, { x: 160, y: 80 + away }), foe: firstFoe(game), game };
	}

	test.each(ALLY_KINDS.filter((kind) => ALLIES[kind].stalks === undefined))(
		"answers a foe that hits the %s",
		(kind) => {
			let { foe, game } = facing(kind, "skeleton");
			dress(game, { poison: 4, burn: 2 });
			let { stamina } = game.hero;
			let condition = game.progress.gear.body!.condition;
			let pending = { ...game.progress.pending };
			let ailed = fought(game, 6, () => foe.poisoned > 0 && foe.burning > 0);
			expect(ailed).toContain(true);
			expect(game.progress.gear.body!.condition).toBe(condition);
			expect(game.progress.pending.endurance).toBe(pending.endurance);
			expect(game.hero).toMatchObject({ stamina, wounds: 0 });
		},
	);

	test("gives nothing back to who hits an ally from far away", () => {
		let { ally, foe, game } = facing("archer", "archer", 90);
		mindOf(foe).quarry = ally;
		dress(game, { poison: 4 });
		let hurt = fought(game, 8, () => [ally.sinceHit < 1, foe.poisoned > 0]);
		expect(hurt.some(([wasHit]) => wasHit)).toBe(true);
		expect(hurt.some(([, isPoisoned]) => isPoisoned)).toBe(false);
	});

	test("answers the same foe once every few seconds, for all the allies together", () => {
		let { foe, game } = facing("warrior", "skeleton");
		join(game, "golem", { x: 160, y: 60 });
		dress(game, { poison: 0.5 });
		let given = fought(game, 20, () => foe.poisoned)
			.map((left, step, all) => (left > (all[step - 1] ?? 0) ? step * FIXED_STEP : null))
			.filter((time) => time !== null);
		expect(given.length).toBeGreaterThan(2);
		let waits = given.slice(1).map((time, index) => time - given[index]!);
		expect(Math.min(...waits)).toBeGreaterThanOrEqual(ANSWERS.again - FIXED_STEP);
	});

	test("the shield answers only what an ally stops with its own", () => {
		for (let [kind, isAnswered] of [
			["warrior", true],
			["golem", false],
		] as const) {
			let { foe, game } = facing(kind, "skeleton");
			dress(game, {}, { slow: 0.5 });
			expect(fought(game, 6, () => foe.slowed > 0).includes(true), kind).toBe(isAnswered);
		}
	});

	test("the stamina and the mana it gives go to the character", () => {
		let { game } = facing("golem", "skeleton");
		dress(game, { mana: 5, stamina: 5 });
		game.hero.stamina = 10;
		game.magic.mana = 1;
		let before = facing("golem", "skeleton").game;
		before.hero.stamina = 10;
		before.magic.mana = 1;
		let gained = [game, before].map((one) =>
			Math.max(
				...fought(one, 3, () => one.magic.mana).map(
					(mana, step, all) => mana - (all[step - 1] ?? 1),
				),
			),
		);
		expect(gained[0]).toBeGreaterThan(4);
		expect(gained[1]).toBeLessThan(1);
	});

	test("a long stun leaves the foe free for a while before the next one", () => {
		let { foe, game } = facing("golem", "skeleton");
		dress(game, { stun: 5 });
		let isStunned = fought(game, 40, () => {
			let { action } = foe;
			return action.kind === "stagger" && action.length > 4;
		});
		let free = isStunned.filter((one) => !one).length * FIXED_STEP;
		expect(isStunned).toContain(true);
		expect(free).toBeGreaterThan(15);
	});

	test("a boss keeps its footing", () => {
		let { foe, game } = facing("golem", "minotaur");
		dress(game, { stun: 3, poison: 4 });
		let seen = fought(game, 12, () => [
			foe.poisoned > 0,
			foe.action.kind === "stagger" && foe.action.length > 2,
		]);
		expect(seen.some(([isPoisoned]) => isPoisoned)).toBe(true);
		expect(seen.some(([, isStunned]) => isStunned)).toBe(false);
	});
});

describe("company", () => {
	test("it follows the character, around pillars, and waits near them", () => {
		let game = createFight([], { at: { x: 40, y: 170 } });
		let ally = join(game, "warrior", { x: 280, y: 80 });
		run(game, 6);
		expect(Math.hypot(ally.x - game.hero.x, ally.y - game.hero.y)).toBeLessThan(40);
	});

	test("it steps aside when the character walks into it", () => {
		let game = createFight([], { at: { x: 160, y: 160 } });
		let ally = join(game, "golem", { x: 160, y: 140 });
		run(game, 1.2, { controls: { move: { x: 0, y: -1 } } });
		expect(game.hero.y).toBeLessThan(120);
		expect(Math.hypot(ally.x - game.hero.x, ally.y - game.hero.y)).toBeGreaterThan(8);
	});

	test("one that cannot get closer appears beside the character", () => {
		let game = createFight([], { at: { x: 40, y: 170 } });
		let ally = join(game, "archer", { x: 280, y: 80 });
		let room = game.room;
		room.tiles = room.tiles.map((row) => `${row.slice(0, 10)}#${row.slice(11)}`);
		run(game, CATCHES_UP.stuck + 4);
		expect(Math.hypot(ally.x - game.hero.x, ally.y - game.hero.y)).toBeLessThan(60);
	});

	test("allies do not stand on top of each other", () => {
		let game = createFight([]);
		let [one, other] = [join(game, "warrior"), join(game, "archer")];
		run(game, 1);
		expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThan(12);
	});

	test("they go through doors with the character and stay out of the town", () => {
		let game = startGame(3);
		goDown(game);
		game.room.foes = [];
		join(game, "warrior", { ...game.hero });
		let before = game.room;
		for (let room of game.rooms) room.foes = [];
		let [side] = Object.keys(before.doors);
		let ways = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as const;
		let [x, y] = ways[side as keyof typeof ways];
		let spots = { up: [160, 60], down: [160, 180], left: [22, 104], right: [298, 104] } as const;
		let [startX, startY] = spots[side as keyof typeof ways];
		Object.assign(game.hero, { x: startX, y: startY });
		run(game, 3, { controls: { move: { x, y } }, until: () => game.room !== before });
		expect(game.room).not.toBe(before);
		let [ally] = game.allies;
		expect(Math.hypot(ally!.x - game.hero.x, ally!.y - game.hero.y)).toBeLessThan(60);
	});

	test("they are gone when the character falls", () => {
		let game = createFight([]);
		join(game, "golem", { x: 40, y: 60 });
		for (let hit = 0; hit < 40 && game.hero.action.kind !== "fallen"; hit++) {
			game.hero.safe = 0;
			strikeHero(game, blow(1e6));
		}
		expect(game.hero.action.kind).toBe("fallen");
		run(game, 10);
		expect(game.allies).toEqual([]);
	});
});

/** The event each ally's attack begins with. */
function strikeOf(kind: AllyKind): GameEvent["kind"] {
	let { flashes, shot } = ALLIES[kind];
	if (flashes !== undefined) return "ally-flash";
	return shot === undefined ? "ally-swing" : "ally-cast";
}

/** The allies that fight, which are all but the ones that only stand for the foes to strike. */
const FIGHTERS = ALLY_KINDS.filter(
	(kind) => createAlly(kind, { x: 0, y: 0 }).form.isStill !== true,
);

describe("fighting", () => {
	test.each(FIGHTERS)("the %s signals before it strikes, and beats a skeleton", (kind) => {
		let game = createFight([{ species: "skeleton", at: { x: 160, y: 90 } }], { awake: true });
		join(game, kind);
		let kinds = run(game, 40, { until: () => game.room.foes.length === 0 });
		expect(kinds.indexOf("ally-ready")).toBeGreaterThan(-1);
		expect(kinds.indexOf(strikeOf(kind))).toBeGreaterThan(kinds.indexOf("ally-ready"));
		expect(game.room.foes).toEqual([]);
	});

	test.each(FIGHTERS.filter((kind) => (ALLIES[kind].stays ?? ALLIES[kind].roams) === undefined))(
		"the %s goes for a foe near the character that has noticed nobody",
		(kind) => {
			let game = createFight([{ species: "frost-archer", at: { x: 160, y: 66 } }]);
			let foe = firstFoe(game);
			foe.facing = "up";
			join(game, kind, { x: 160, y: 150 });
			run(game, 0.1);
			expect(isAwake(foe)).toBe(false);
			expect(game.allies[0]!.target).toBe(foe);
			let kinds = run(game, 6, { until: () => isAwake(foe) });
			expect(kinds).toContain(strikeOf(kind));
			expect(isAwake(foe)).toBe(true);
		},
	);

	test("it leaves one that has noticed nobody alone while it is far from the character", () => {
		let game = createFight([{ species: "skeleton", at: { x: 60, y: 66 } }], {
			at: { x: 60 + STARTS.near + 20, y: 66 },
		});
		firstFoe(game).facing = "left";
		join(game, "warrior", { x: 60 + STARTS.near, y: 66 });
		run(game, 0.5);
		expect(game.allies[0]!.target).toBeNull();
	});

	test("it goes around a pillar for a foe the character sees and it does not", () => {
		let game = createFight([{ species: "skeleton", at: { x: 120, y: 66 } }], {
			at: { x: 60, y: 150 },
		});
		firstFoe(game).facing = "up";
		let ally = join(game, "warrior", { x: 120, y: 150 });
		run(game, 0.1);
		expect(ally.target).toBe(firstFoe(game));
		run(game, 6, { until: () => game.room.foes.length === 0 });
		expect(game.room.foes).toEqual([]);
	});

	test("it knows nothing of a foe that hides", () => {
		let game = createFight([{ species: "skeleton", at: { x: 160, y: 80 } }]);
		mindOf(firstFoe(game)).hidden = true;
		join(game, "warrior");
		run(game, 0.5);
		expect(game.allies[0]!.target).toBeNull();
	});

	test.each([
		["neith", false],
		["hermes", false],
		["tyr", true],
	] as const)("with the mission of %s, it starts the fight: %s", (god, isStarted) => {
		let game = createFight([{ species: "skeleton", at: { x: 160, y: 80 } }], { god });
		let foe = firstFoe(game);
		Object.assign(foe, { facing: "up", isMission: true });
		join(game, "warrior", { x: 160, y: 150 });
		run(game, 0.2);
		expect(game.allies[0]!.target !== null).toBe(isStarted);
		game.alert();
		run(game, 0.2);
		expect(game.allies[0]!.target).toBe(foe);
	});

	test("its blow on a foe that has noticed nobody is no deed of the character's stealth", () => {
		let game = createFight([{ species: "skeleton", at: { x: 160, y: 80 } }], { god: "neith" });
		let foe = firstFoe(game);
		foe.life = 0.01;
		let ally = join(game, "warrior", { x: 160, y: 100 });
		hitFoe(game, ally, foe, { direction: { x: 0, y: -1 } });
		expect(game.room.foes).toEqual([]);
		let { deeds, feats } = game.progress.growth.record;
		expect(deeds).toMatchObject({ fought: 1, unseen: 0 });
		expect(feats.neith).toBe(0);
	});

	test("three allies come in by the door at the top and all of them fight", () => {
		let game = createFight([{ species: "minotaur", at: { x: 200, y: 160 } }], {
			at: { x: 160, y: 18 },
			awake: true,
		});
		for (let row of [0, 1, 2]) game.room.tiles[row] = "#########..#########";
		for (let kind of ["warrior", "archer", "mage"] as const) join(game, kind, { x: 160, y: 18 });
		bringAllies(game);
		let places = game.allies.map(({ x, y }) => ({ x, y }));
		expect(places.filter((place) => isBlocked(game, place))).toEqual([]);
		run(game, 0.5);
		for (let [index, ally] of game.allies.entries()) {
			let place = places[index]!;
			let isBusy = ally.action.kind !== "free";
			expect(isBusy || Math.hypot(ally.x - place.x, ally.y - place.y) > 10).toBe(true);
		}
	});

	test("what it beats counts for the character, with experience for magic and its spell practised", () => {
		let game = createFight([{ species: "skeleton", at: { x: 160, y: 110 } }], { awake: true });
		learnSpell(game.progress.magic, "skeleton-warrior");
		firstFoe(game).life = 0.4;
		let known = knownSpell(game.progress.magic, "skeleton-warrior")!;
		let earned = { ...game.progress.pending };
		join(game, "warrior");
		let kinds = run(game, 20, { until: () => game.room.foes.length === 0 });
		run(game, 0.1);
		expect(kinds).toContain("fell");
		expect(known.uses).toBe(1);
		expect(game.progress.pending.magic).toBeGreaterThan(earned.magic);
	});

	test.each(ALLY_KINDS)("the practice of the %s takes its spell up a level", (kind) => {
		let game = createFight([{ species: "skeleton", at: { x: 160, y: 110 } }], { awake: true });
		let { spell } = ALLIES[kind];
		learnSpell(game.progress.magic, spell);
		Object.assign(knownSpell(game.progress.magic, spell)!, { level: 4, uses: 100 });
		join(game, kind);
		run(game, 20, { until: () => knownSpell(game.progress.magic, spell)!.level > 4 });
		let { effect } = SPELLBOOK[spell].improvements[0]!;
		expect(game.takeSpellEvents().find((event) => event.kind === "improved")).toMatchObject({
			spell,
			level: 5,
			effect,
		});
	});

	test("goes through a character who stands still between it and a foe", () => {
		let game = createFight([{ species: "crab", at: { x: 264, y: 119 } }], { awake: true });
		Object.assign(game.hero, { x: 138, y: 118 });
		let ally = join(game, "warrior");
		Object.assign(ally, { x: 124, y: 118 });
		let foe = firstFoe(game);
		for (let step = 0; step < 180; step++) {
			Object.assign(foe, { x: 264, y: 119 });
			game.hero.wounds = 0;
			game.step(NO_CONTROLS);
		}
		expect(ally.x).toBeGreaterThan(200);
	});

	test("drops a blow whose foe ran far past it", () => {
		let game = createFight([{ species: "crab", at: { x: 160, y: 115 } }], { awake: true });
		let ally = join(game, "golem");
		run(game, 2, { until: () => ally.action.kind === "windup" });
		Object.assign(firstFoe(game), { x: 280, y: 60 });
		game.step(NO_CONTROLS);
		expect(ally.action.kind).toBe("free");
	});

	test("a skull in the hand makes it stronger and tougher", () => {
		let game = createFight([]);
		let ally = createAlly("archer", game.hero);
		let [power, whole] = [powerOfAlly(game, ally), wholeOfAlly(game, ally)];
		let magic = game.magicStats.power;
		game.progress.gear.left = plainFocus("skull", "iron", "skull");
		let further = game.magicStats.power / magic;
		expect(powerOfAlly(game, ally)).toBeCloseTo(power * further ** GROWS * 1.2);
		let trained = 1 + LASTS.magic.share * Math.log2(further) ** LASTS.magic.bend;
		expect(wholeOfAlly(game, ally)).toBeCloseTo(whole * 1.2 * trained);
	});

	test("gives what the character's mage gear does to each foe once", () => {
		let game = createFight([{ species: "skeleton", at: { x: 160, y: 110 } }], { awake: true });
		let skull = plainFocus("skull", "iron", "skull");
		game.progress.gear.left = { ...skull, properties: [{ effect: "poison", amount: 5 }] };
		let ally = join(game, "warrior");
		let foe = firstFoe(game);
		foe.life = 100;
		hitFoe(game, ally, foe, { direction: { x: 0, y: -1 } });
		expect(foe.poisoned).toBeGreaterThan(0);
		foe.poisoned = 0;
		hitFoe(game, ally, foe, { direction: { x: 0, y: -1 } });
		expect(foe.poisoned).toBe(0);
	});

	test("nothing the character does hurts it", () => {
		let game = createFight([]);
		let ally = join(game, "warrior", { x: 160, y: 150 });
		run(game, 0.3, { controls: { right: true } });
		game.magic.field.scorch(ally, { kind: "fire", power: 100, seconds: 1 });
		run(game, 1);
		expect(ally.life).toBe(1);
	});

	/** Lands a blow from above on a warrior who looks one way, and answers what it took and what it did. */
	function strikeWarrior(facing: Ally["facing"], level = 1) {
		let game = createFight([{ species: "skeleton", at: { x: 160, y: 120 } }]);
		let warrior = join(game, "warrior", { x: 160, y: 140 }, level);
		warrior.facing = facing;
		let foe = firstFoe(game);
		let { life } = foe;
		strikeAlly(game, warrior, blow(1), foe);
		let isAnswered = foe.life < life || foe.armor.condition < 1;
		return { lost: 1 - warrior.life, isAnswered, isShaken: warrior.action.kind === "stagger" };
	}

	test("the shield of the warrior stops part of a hit at its front, and leaves it on its feet", () => {
		let [front, back] = [strikeWarrior("up"), strikeWarrior("down")];
		expect(front.lost).toBeCloseTo(back.lost * ALLIES.warrior.guards.front);
		expect([front.isShaken, back.isShaken]).toEqual([false, true]);
	});

	test("the warrior lasts longer in time, and then gives back part of what its shield stops", () => {
		expect(strikeWarrior("up", 5).lost).toBeLessThan(strikeWarrior("up", 4).lost * 0.85);
		expect(strikeWarrior("up", 9).isAnswered).toBe(false);
		expect(strikeWarrior("up", 10).isAnswered).toBe(true);
		expect(strikeWarrior("down", 10).isAnswered).toBe(false);
	});

	test("the golem bursts when it falls once it has learned to", () => {
		let game = createFight([{ species: "goblin", at: { x: 160, y: 120 } }], { awake: true });
		let golem = join(game, "golem", { x: 160, y: 140 }, 35);
		strikeAlly(game, golem, blow(1e6));
		expect(game.allies).toEqual([]);
		expect(game.room.foes).toEqual([]);
	});

	test.each([
		["pollux", true],
		["illapa", true],
		["ogun", true],
		["hades", false],
		["cernunnos", false],
		["odin", true],
		["loki", false],
		["hephaestus", false],
		["poseidon", false],
	] as const)("during the mission of %s, it leaves the group alone: %s", (god, isLeft) => {
		let game = createFight(["wolf"], { awake: true, god });
		let foe = firstFoe(game);
		Object.assign(foe, { x: 160, y: 120, isMission: true, life: 9 });
		foe.armor.condition = 0;
		foe.action = { kind: "rest", time: 0, length: 60 };
		game.trip = { ...game.trip, attempt: { left: 1, escapes: 0 } };
		join(game, "warrior", { x: 160, y: 136 });
		run(game, 3);
		expect(foe.life < 9).toBe(!isLeft);
	});

	/** A fight of a warrior against a foe that does nothing and never falls. */
	function standoff(of: Parameters<typeof createFight>[1] = {}): { game: Game; warrior: Ally } {
		let game = createFight(["wolf"], { awake: true, ...of });
		let foe = firstFoe(game);
		Object.assign(foe, { x: 160, y: 120, life: 1e6 });
		return { game, warrior: join(game, "warrior", { x: 160, y: 136 }) };
	}

	/** Plays on while the foe stays where it is and answers nothing. */
	function hold(game: Game, seconds: number): void {
		for (let time = 0; time < seconds; time += FIXED_STEP) {
			firstFoe(game).action = { kind: "rest", time: 0, length: 60 };
			game.step(NO_CONTROLS);
		}
	}

	test("it stays whole for a while, and then wears down if the character strikes nobody", () => {
		let { game, warrior } = standoff();
		hold(game, ALONE.grace - 0.5);
		expect(warrior.life).toBe(1);
		hold(game, ALONE.lasts / 2);
		expect(warrior.life).toBeLessThan(0.7);
		hold(game, ALONE.lasts);
		expect(game.allies).toEqual([]);
	});

	test.each(["melee", "bow", "spell"] as const)(
		"a hit of the character's own (%s) keeps it whole",
		(harm) => {
			let { game, warrior } = standoff();
			for (let time = 0; time < 20; time += 4) {
				hurt(game, firstFoe(game), blow(1), 0, { harm });
				hold(game, 4);
			}
			expect(warrior.life).toBe(1);
		},
	);

	test("the count waits until a foe has noticed the fight", () => {
		let game = createFight([{ species: "skeleton", at: { x: 160, y: 60 } }]);
		firstFoe(game).facing = "up";
		join(game, "golem", { x: 160, y: 150 });
		run(game, 0.5);
		expect(game.allies[0]!.target).toBe(firstFoe(game));
		expect(isAwake(firstFoe(game))).toBe(false);
		expect(game.leftAlone).toBe(0);
	});

	test("it stays whole with nobody to fight", () => {
		let game = createFight([]);
		let warrior = join(game, "warrior");
		run(game, ALONE.grace + ALONE.lasts);
		expect(warrior.life).toBe(1);
	});

	test("it stays whole during the mission that forbids the character's own blows", () => {
		let { game, warrior } = standoff({ god: "hades" });
		firstFoe(game).isMission = true;
		hold(game, ALONE.grace + ALONE.lasts);
		expect(warrior.life).toBe(1);
	});

	test.each([
		["skeleton", ECLIPSE.dims.common],
		["minotaur", ECLIPSE.dims.boss],
	] as const)("in an eclipse, an arrow of a %s keeps %d of its power", (species, share) => {
		let lost = (isDark: boolean) => {
			let game = createFight([]);
			let golem = join(game, "golem");
			if (isDark) Object.defineProperty(game.magic.field, "isDark", { value: true });
			game.arrows.push({
				x: golem.x,
				y: golem.y - 20,
				velocity: { x: 0, y: 120 },
				power: 1,
				returned: false,
				by: { by: "foe", species, id: 1, strong: false, rare: false, isChampion: false },
			});
			run(game, 0.5);
			return 1 - golem.life;
		};
		expect(lost(false)).toBeGreaterThan(0);
		expect(lost(true)).toBeCloseTo(lost(false) * share);
	});

	test("the last blow of an ally takes no trophy from a boss", () => {
		let game = createFight([{ species: "minotaur", at: { x: 160, y: 100 } }]);
		let before = JSON.stringify(game.progress.world.trophies);
		for (let hit = 0; hit < 20 && game.room.foes.length > 0; hit++) {
			hurt(game, firstFoe(game), blow(1e9), 0, { bite: 1e9, harm: "ally" });
			run(game, 3);
		}
		expect(game.room.foes).toEqual([]);
		expect(JSON.stringify(game.progress.world.trophies)).toBe(before);
	});
});

describe("the foes", () => {
	test("go for the nearest, and turn first to the golem and the warrior", () => {
		let game = createFight([{ species: "skeleton", at: { x: 160, y: 80 } }], { awake: true });
		let foe = firstFoe(game);
		let archer = join(game, "archer", { x: 160, y: 110 });
		expect(chooseQuarry(game, foe, game.hero)).toBe(archer);
		let warrior = join(game, "warrior", { x: 160, y: 125 });
		expect(chooseQuarry(game, foe, game.hero)).toBe(warrior);
		let golem = join(game, "golem", { x: 160, y: 140 });
		expect(chooseQuarry(game, foe, game.hero)).toBe(golem);
	});

	test("a boss heeds the golem less than a common foe does", () => {
		let game = createFight([
			{ species: "skeleton", at: { x: 160, y: 60 } },
			{ species: "minotaur", at: { x: 160, y: 60 } },
		]);
		Object.assign(game.hero, { x: 160, y: 120 });
		let golem = join(game, "golem", { x: 160, y: 130 });
		let [common, boss] = game.room.foes;
		expect(chooseQuarry(game, common!, game.hero)).toBe(golem);
		expect(chooseQuarry(game, boss!, game.hero)).toBe(game.hero);
	});

	test("go back to the character when the ally they were after is gone", () => {
		let game = createFight([{ species: "skeleton", at: { x: 160, y: 80 } }], { awake: true });
		let warrior = join(game, "warrior", { x: 160, y: 110 });
		run(game, 0.1);
		expect(mindOf(firstFoe(game)).quarry).toBe(warrior);
		game.allies = [];
		expect(quarryOf(game, firstFoe(game))).toBe(game.hero);
	});

	let fighters = (Object.keys(SPECIES) as FoeSpecies[]).filter(
		(species) => SPECIES[species].power > 0 && !isHead(species),
	);

	test.each(fighters)("the attacks of the %s reach an ally", (species) => {
		let game = createFight([{ species, at: { x: 160, y: 90 } }], {
			awake: true,
			at: { x: 40, y: 175 },
		});
		game.hero.safe = 1e9;
		let golem = join(game, "golem", { x: 160, y: 120 });
		let foe = firstFoe(game);
		let wasHit = false;
		run(game, 45, {
			until: () => {
				foe.life = Math.max(foe.life, 1);
				game.hero.safe = 1e9;
				golem.action = { kind: "rest", time: 0 };
				wasHit ||= golem.life < 1;
				return wasHit;
			},
		});
		expect(wasHit).toBe(true);
	});

	test("at most two prepare an attack at once, whoever it is for", () => {
		let game = createFight(
			["skeleton", "goblin", "skeleton", "goblin"].map((species, index) => ({
				species: species as FoeSpecies,
				at: { x: 70 + index * 55, y: 90 },
			})),
			{ awake: true },
		);
		for (let foe of game.room.foes) foe.life = 1000;
		for (let kind of ALLY_KINDS)
			join(game, kind, { x: 110 + ALLY_KINDS.indexOf(kind) * 25, y: 165 });
		let most = 0;
		for (let time = 0; time < 15; time += FIXED_STEP) {
			game.step(NO_CONTROLS);
			most = Math.max(most, game.room.foes.filter(({ action }) => action.kind === "windup").length);
		}
		expect(most).toBeGreaterThan(0);
		expect(most).toBeLessThanOrEqual(2);
	});

	test("the same seed plays the same fight with allies", () => {
		let play = () => {
			let game = createFight(["skeleton", "goblin"], { awake: true });
			join(game, "warrior");
			join(game, "mage");
			run(game, 8);
			return JSON.stringify([game.hero, game.room.foes.map(({ x, y, life }) => [x, y, life])]);
		};
		expect(play()).toBe(play());
	});
});
