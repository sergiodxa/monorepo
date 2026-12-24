/**
 * Plays the gods through the game: choosing one at its altar, the attribute each makes grow faster, and
 * its blessing in a fight, beside the same moment without a god, which plays as it always did.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { goDown, readyProgress, startGame } from "../../test/game";

import type { Controls, Foe, FoeSpecies, GameEvent, GodId, Progress } from "./types";

import { AFFINITY, EXPERIENCE, FIXED_STEP, KAGUTSUCHI, SPIN } from "./balance";
import { Game, NO_CONTROLS } from "./engine";
import { createFoe } from "./floor";
import { GOD_ATTRIBUTES } from "./gods";
import { ATTRIBUTES, noAttributes } from "./progress";
import { GODS } from "./types";

/** Runs the game for some seconds with the same buttons held, and answers what happened. */
function hold(game: Game, controls: Partial<Controls>, seconds: number): GameEvent["kind"][] {
	for (let time = 0; time < seconds; time += FIXED_STEP) game.step({ ...NO_CONTROLS, ...controls });
	return game.takeEvents().map((event) => event.kind);
}

/** Presses the button that uses what is nearby. */
function press(game: Game): GameEvent["kind"][] {
	return [...hold(game, { dodge: true }, 0.01), ...hold(game, {}, 0.01)];
}

/** Stands the character before the altar of a god. */
function face(game: Game, god: GodId): void {
	let altar = game.room.fixtures.find((one) => one.god === god)!;
	Object.assign(game.hero, { x: altar.x, y: altar.y + 8 });
	hold(game, {}, 0.02);
}

/** A fight on floor 1 against one foe standing just above the character, who faces it. */
function fight(
	god: GodId | null,
	{ species = "skeleton" as FoeSpecies, strong = false, change = {} as Partial<Progress> } = {},
): { game: Game; foe: Foe } {
	let game = new Game(3, { ...readyProgress(), god, ...change });
	goDown(game);
	let foe = createFoe(1, species, { x: 160, y: 100 }, { strong });
	foe.facing = "up";
	foe.stamina = 0;
	for (let room of game.rooms) room.foes = [];
	game.room.foes = [foe];
	Object.assign(game.hero, { x: 160, y: 120, facing: "up" });
	game.takeEvents();
	return { game, foe };
}

/** Scores with one attribute raised. */
function trained(attribute: "dexterity" | "magic", score: number): Partial<Progress> {
	return { attributes: { ...noAttributes(), [attribute]: score } };
}

describe("choosing a god", () => {
	test("a new playthrough can open in the church, with nobody behind a counter", () => {
		let game = new Game(3, readyProgress(), { from: "church" });

		expect(game).toMatchObject({ place: "interior", building: "church", keeper: null });
		expect(game.weaponsAway).toBe(true);
		expect(hold(game, { right: true }, 0.5)).not.toContain("swing");
		expect(startGame(3).place).toBe("home");
	});

	test.each(GODS)("the altar of %s asks first, and the game waits", (god) => {
		let game = new Game(3, readyProgress(), { from: "church" });
		face(game, god);
		press(game);
		expect(game.choosing).toBe(god);

		let before = { time: game.progress.time, y: game.hero.y };
		hold(game, { move: { x: 0, y: 1 } }, 1);
		expect({ time: game.progress.time, y: game.hero.y }).toEqual(before);
		game.closeChoice();
		expect(game).toMatchObject({ choosing: null, progress: { god: null } });

		press(game);
		game.chooseGod();
		expect(game).toMatchObject({ choosing: null, progress: { god } });
		expect(game.takeEvents().map(({ kind }) => kind)).toContain("chosen");
	});

	test("the first choice is for good: another altar only shows its god", () => {
		let game = new Game(3, { ...readyProgress(), god: "tyr" }, { from: "church" });
		face(game, "neith");
		press(game);
		expect(game.choosing).toBe("neith");
		game.chooseGod();

		expect(game).toMatchObject({ choosing: null, progress: { god: "tyr" } });
		expect(game.takeEvents().map(({ kind }) => kind)).not.toContain("chosen");
	});

	test("walking into the door leaves the church, without a god too", () => {
		let game = new Game(3, readyProgress(), { from: "church" });
		hold(game, { move: { x: 0, y: 1 } }, 0.5);

		expect(game).toMatchObject({ place: "town", building: null, progress: { god: null } });
	});
});

describe("the prayer", () => {
	test.each([null, ...GODS])("with %s only its own attribute grows faster", (god) => {
		let pending = { strength: 50, endurance: 50, dexterity: 50, agility: 50, magic: 50 };
		let game = new Game(3, { ...readyProgress(), god, pending });
		let statue = game.room.fixtures.find(({ kind }) => kind === "statue")!;
		Object.assign(game.hero, { x: statue.x, y: statue.y + 14 });
		press(game);

		for (let name of ATTRIBUTES) {
			let favored = god !== null && GOD_ATTRIBUTES[god] === name;
			expect(game.progress.attributes[name]).toBe(favored ? 50 * AFFINITY : 50);
		}
	});
});

describe("Tyr", () => {
	/** Lets a strong skeleton charge into a shield raised in time, and answers the life it is left. */
	function parry(god: GodId | null): number {
		let { foe, game } = fight(god, { strong: true });
		foe.armor.condition = 0;
		foe.stamina = 100;
		foe.action = { kind: "charge", time: 0, aim: { x: 0, y: 1 }, struck: false };
		expect(hold(game, { left: true }, 0.15)).toContain("parried");
		return foe.life;
	}

	test("a well-timed block takes twice the life", () => {
		expect(parry(null)).toBe(1);
		expect(parry("neith")).toBe(1);
		expect(parry("tyr")).toBe(0);
	});
});

describe("Neith", () => {
	/** Strikes a strong skeleton from behind once, and answers what is left of it. */
	function ambush(god: GodId | null, dexterity: number): { foe: Foe; game: Game } {
		let { foe, game } = fight(god, { strong: true, change: trained("dexterity", dexterity) });
		game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 } });
		return { foe, game };
	}

	test("a hit nobody saw coming is stronger, and more so with dexterity", () => {
		let plain = ambush(null, 100);
		let early = ambush("neith", 0);
		let later = ambush("neith", 100);

		expect(plain.foe.life).toBe(1);
		expect(early.foe.life).toBeLessThan(1);
		expect(early.foe.life).toBeGreaterThan(0);
		expect(later.foe.life).toBe(0);
		expect(early.foe.action).toMatchObject({ kind: "stagger", length: 0.8 });
		expect(plain.foe.action).toMatchObject({ kind: "stagger", length: 0.3 });
		expect(early.game.progress.pending.dexterity).toBeGreaterThan(0);
		expect(plain.game.progress.pending.dexterity).toBe(0);
	});

	test("a foe that is awake takes a plain hit", () => {
		let { foe, game } = fight("neith", { strong: true });
		foe.armor.condition = 0;
		foe.action = { kind: "hunt", time: 0 };
		game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 } });

		expect(foe.life).toBe(1);
		expect(game.progress.pending.dexterity).toBe(0);
	});
});

describe("Kagutsuchi", () => {
	/** Lands the charged turn on a strong skeleton. */
	function spin(god: GodId | null, magic = 0): { foe: Foe; game: Game } {
		let { foe, game } = fight(god, { strong: true, change: trained("magic", magic) });
		foe.action = { kind: "rest", time: 0, length: 60 };
		hold(game, { right: true }, SPIN.hold + 0.6);
		foe.life = 2;
		foe.action = { kind: "rest", time: 0, length: 60 };
		Object.assign(foe, { x: game.hero.x, y: game.hero.y - 18 });
		hold(game, {}, SPIN.time);
		return { foe, game };
	}

	test("the charged turn sets a foe on fire, which wears it down and earns magic", () => {
		let { foe, game } = spin("kagutsuchi");
		expect(foe.burning).toBeGreaterThan(0);
		game.room.foes = [foe];
		let { armor, life } = structuredClone(foe);
		hold(game, {}, 1);
		expect(foe.life).toBeLessThan(life);
		expect(foe.armor.condition).toBeLessThan(armor.condition);
		hold(game, {}, KAGUTSUCHI.time);

		expect(foe.burning).toBe(0);
		expect(game.progress.pending.magic).toBeCloseTo(
			KAGUTSUCHI.time * KAGUTSUCHI.earns * EXPERIENCE.share,
			5,
		);
	});

	test.each([null, "tyr", "neith"] as const)("with %s nothing burns", (god) => {
		let { foe, game } = spin(god);

		expect(foe.burning).toBe(0);
		expect(game.progress.pending.magic).toBe(0);
	});

	test("the fire grows with magic, and a foe it finishes leaves its crystal", () => {
		/** The life fire takes from a foe in one second. */
		let burnt = (magic: number): number => {
			let { foe, game } = fight("kagutsuchi", { strong: true, change: trained("magic", magic) });
			foe.burning = KAGUTSUCHI.time;
			hold(game, {}, 1);
			return 2 - foe.life;
		};
		expect(burnt(300)).toBeGreaterThan(burnt(0) * 1.5);

		let { foe, game } = fight("kagutsuchi");
		Object.assign(foe, { burning: 1, life: 0.05, x: 60 });
		Object.assign(game.hero, { x: 260 });
		expect(hold(game, {}, 1)).toContain("fell");
		expect(game.room).toMatchObject({ foes: [], crystals: [{ size: 0 }] });
	});
});
