/**
 * The illusions played with the buttons of a fight: whom a decoy, an invisible character, a confusion and a
 * double fool, for how long, and what the character earns from it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Ally } from "../../../allies/state";
import type { Game } from "../../../engine";
import type { Controls, FoeSpecies, FocusKind } from "../../../types";
import type { SpellId } from "../../spells";

import { createFight, firstFoe, run } from "../../../../../test/foes";
import { ALLY_TIMES } from "../../../allies/balance";
import { bringAllies, callAlly, describeAllies } from "../../../allies/company";
import { DECOY } from "../../../allies/kinds/decoy";
import { DOUBLE } from "../../../allies/kinds/double";
import { allyToSend } from "../../../allies/orders";
import { powerOfAlly, quarryOf, wholeOfAlly } from "../../../allies/state";
import { FIXED_STEP } from "../../../balance";
import { NO_CONTROLS } from "../../../engine";
import { mindOf } from "../../../foes/mind";
import { plainFocus, plainWeapon } from "../../../gear";
import { WEAPON_KINDS } from "../../../types";
import { isShooting } from "../../../weapons/moves";
import { SPELLBOOK } from "../../spells";

import { CONFUSION, VEIL } from "./balance";

/** Someone in the way of a fight: a species and where it stands. */
type Placed = readonly [species: FoeSpecies, x: number, y: number];

/** A fight whose character knows a spell, with all the mana it needs, far from every foe. */
function fight(spell: SpellId, foes: ReadonlyArray<Placed>, level = 1): Game {
	let fighters = foes.map(([species, x, y]) => ({ species, at: { x, y } }));
	let game = createFight(fighters, { awake: true });
	game.progress.magic.slots[0] = { spell, level, uses: 0 };
	game.progress.attributes.magic = 80;
	game.magic.rest(game.magicStats);
	return game;
}

/** Holds the first spell until it leaves, with every foe still coming from where it was. */
function cast(game: Game): void {
	let { chant } = SPELLBOOK[game.progress.magic.slots[0]!.spell].numbers;
	let places = game.room.foes.map(({ x, y }) => ({ x, y }));
	let pin = () => {
		for (let [index, foe] of game.room.foes.entries()) {
			Object.assign(foe, places[index], { action: { kind: "hunt", time: 0 } });
		}
		return false;
	};
	run(game, chant + 0.05, { controls: { spells: [true] }, until: pin });
	run(game, 0.05);
}

/** Puts a decoy already risen in a fight. */
function decoyAt(game: Game, x: number, y: number, level = 1): Ally {
	callAlly(game, "decoy", { x, y }, { isWoven: false, level });
	let decoy = game.allies.at(-1) as Ally;
	decoy.action = { kind: "free", time: 0 };
	return decoy;
}

/** Puts an object for spells in the left hand. */
function hold(game: Game, object: FocusKind): void {
	game.progress.gear.left = plainFocus("held", "steel", object);
}

/** Keeps the character out of reach of any blow while a fight goes on. */
function runSafe(
	game: Game,
	seconds: number,
	until: () => boolean = () => false,
	controls: Partial<Controls> = {},
): void {
	run(game, seconds, {
		controls,
		until: () => {
			game.hero.safe = 1;
			return until();
		},
	});
}

describe("the decoy", () => {
	test("draws the foes from the character, who is nearer", () => {
		let game = fight("decoy", [["skeleton", 160, 100]]);
		let decoy = decoyAt(game, 230, 100);
		game.hero.y = 150;
		run(game, 0.2);
		expect(quarryOf(game, firstFoe(game))).toBe(decoy);
	});

	test("has the blows meant for it land on the other foes, which count as the character's", () => {
		let game = fight("decoy", [
			["skeleton", 160, 80],
			["skeleton", 160, 125],
		]);
		game.hero.y = 185;
		decoyAt(game, 160, 102).left = 60;
		let [one, other] = game.room.foes;
		let whole = () => one!.life + one!.armor.condition + other!.life + other!.armor.condition;
		let before = whole();
		runSafe(game, 12, () => whole() < before);
		expect(whole()).toBeLessThan(before);
		expect(game.progress.pending.magic).toBeGreaterThan(0);
	});

	test("strikes nobody, takes no orders and practises its spell with each foe it draws", () => {
		let game = fight("decoy", [["skeleton", 160, 90]]);
		cast(game);
		runSafe(game, 6, () => game.progress.magic.slots[0]!.uses > 0);
		expect(game.allies).toMatchObject([{ kind: "decoy", target: null }]);
		expect(allyToSend(game, 0)).toBeNull();
		expect(game.progress.magic.slots[0]!.uses).toBe(1);
		expect(firstFoe(game).life).toBe(1);
	});

	test("is gone after its seconds, later once it endures", () => {
		let lasts = (level: number) => {
			let game = fight("decoy", [], level);
			decoyAt(game, 160, 100, level);
			let seconds = 0;
			while (game.allies.length > 0 && seconds < 60) {
				game.step(NO_CONTROLS);
				seconds += FIXED_STEP;
			}
			return seconds;
		};
		expect(lasts(1)).toBeCloseTo(DECOY.lasts!, 0);
		expect(lasts(5)).toBeGreaterThan(lasts(1) * 1.15);
	});

	test("bursts over the foes around as it goes once it has learned to", () => {
		let burst = (level: number) => {
			let game = fight("decoy", [["skeleton", 160, 80]], level);
			decoyAt(game, 160, 100, level).left = 0.05;
			run(game, 0.1);
			let foe = game.room.foes[0];
			return foe === undefined ? 0 : foe.life + foe.armor.condition;
		};
		expect(burst(10)).toBeLessThan(burst(9));
	});

	test("stays behind when the character leaves, and out of the save", () => {
		let game = fight("decoy", []);
		decoyAt(game, 160, 100);
		callAlly(game, "double", { x: 130, y: 120 }, { isWoven: false, level: 1 });
		expect(describeAllies(game).map(({ kind }) => kind)).toEqual(["double"]);
		bringAllies(game);
		expect(game.allies.map(({ kind }) => kind)).toEqual(["double"]);
	});

	test("lasts longer and is tougher with a mask in the hand, and no other object does it", () => {
		let made = (object: FocusKind) => {
			let game = fight("decoy", []);
			hold(game, object);
			let decoy = decoyAt(game, 160, 100);
			return [decoy.left, wholeOfAlly(game, decoy), powerOfAlly(game, decoy)] as const;
		};
		let [mask, skull] = [made("mask"), made("skull")];
		expect(mask[0]).toBeGreaterThan(skull[0]);
		expect(mask[1]).toBeGreaterThan(skull[1]);
		expect(mask[2]).toBeGreaterThan(skull[2]);
	});
});

describe("the invisibility", () => {
	test("has the foes lose the character, who takes no blow while it lasts", () => {
		let game = fight("invisibility", [["skeleton", 160, 130]]);
		cast(game);
		expect(game.hero.veil).toBeTruthy();
		let kinds = run(game, VEIL.time - 1);
		expect(kinds).not.toContain("wounded");
		expect(kinds).not.toContain("blocked");
		expect(mindOf(firstFoe(game)).lost).toBeGreaterThan(0);
		expect(game.progress.magic.slots[0]!.uses).toBe(1);
	});

	test("ends by itself, later once it endures", () => {
		let length = (level: number) => {
			let game = fight("invisibility", [], level);
			cast(game);
			return game.hero.veil!.length;
		};
		expect(length(20)).toBeCloseTo(length(1) * VEIL.endures);
		let game = fight("invisibility", []);
		cast(game);
		expect(run(game, VEIL.time + 0.1)).toContain("unveiled");
		expect(game.hero.veil).toBeNull();
	});

	test("ends with the first hit, which is stronger", () => {
		let hit = (isVeiled: boolean) => {
			let game = fight("invisibility", [["minotaur", 160, 120]]);
			if (isVeiled) cast(game);
			let foe = firstFoe(game);
			foe.armor.protection = 0;
			let whole = foe.life;
			game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 } });
			expect(game.hero.veil ?? null).toBeNull();
			return whole - foe.life;
		};
		expect(hit(true)).toBeGreaterThan(hit(false));
	});

	test("stuns with that hit, and later bursts over the foes around", () => {
		let foes: Placed[] = [
			["skeleton", 160, 110],
			["skeleton", 178, 110],
		];
		let game = fight("invisibility", foes, 20);
		cast(game);
		let [first, second] = game.room.foes;
		Object.assign(second!, { x: first!.x + 18, y: first!.y });
		let whole = second!.life + second!.armor.condition;
		Object.assign(first!, { life: 5 });
		game.strikeFoe(first!, { power: 1, direction: { x: 0, y: -1 } });
		expect(first!.action.kind).toBe("stagger");
		expect(second!.life + second!.armor.condition).toBeLessThan(whole);
	});

	test("leaves the common foes groping after that hit, and a boss finds the character at once", () => {
		let lost = (species: FoeSpecies) => {
			let game = fight("invisibility", [[species, 160, 110]]);
			cast(game);
			let foe = firstFoe(game);
			foe.life = 50;
			run(game, VEIL.loses + 0.1);
			game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 } });
			return mindOf(foe).lost;
		};
		expect(lost("skeleton")).toBe(VEIL.gropes);
		expect(lost("minotaur")).toBeLessThanOrEqual(VEIL.loses);
	});

	test("rests only once the character is seen again, so nobody stays hidden for good", () => {
		let game = fight("invisibility", [], 35);
		hold(game, "mask");
		cast(game);
		let cooling = () => game.magic.status(0)!.cooling;
		runSafe(game, VEIL.time);
		expect(game.hero.veil).toBeTruthy();
		expect(cooling()).toBe(1);
		runSafe(game, 60, () => game.hero.veil === null);
		runSafe(game, 1);
		expect(cooling()).toBeLessThan(1);
		expect(cooling()).toBeGreaterThan(0.7);
	});

	test("stays when an ally strikes", () => {
		let game = fight("invisibility", [["skeleton", 160, 90]]);
		callAlly(game, "warrior", { x: 160, y: 115 }, { isWoven: false, level: 1 });
		cast(game);
		let kinds = run(game, VEIL.time - 1, { until: () => firstFoe(game)?.life !== 1 });
		expect(kinds).toContain("ally-swing");
		expect(game.hero.veil).toBeTruthy();
	});

	test("leaves the character heard: who runs past a foe that rests wakes it", () => {
		let game = fight("invisibility", [["skeleton", 160, 90]]);
		let foe = firstFoe(game);
		Object.assign(foe, { action: { kind: "idle", time: 0 }, facing: "up" });
		cast(game);
		Object.assign(game.hero, { x: 120, y: 105 });
		run(game, 1, { controls: { move: { x: 1, y: 0 } } });
		expect(foe.action.kind).not.toBe("idle");
	});

	test("lasts longer with a mask in the hand", () => {
		let length = (object: FocusKind) => {
			let game = fight("invisibility", []);
			hold(game, object);
			cast(game);
			return game.hero.veil!.length;
		};
		expect(length("mask")).toBeGreaterThan(length("orb") * 1.15);
	});
});

describe("the stairs", () => {
	/** Walks a character onto the stairs of a room with a foe awake, and answers the floor they end on. */
	function descend(isUnseen: boolean, species: FoeSpecies = "skeleton"): number {
		let game = fight("invisibility", [[species, 60, 100]]);
		game.room.fixtures.push({ kind: "stairs-down", x: 160, y: 185 });
		if (isUnseen) cast(game);
		let { floor } = game;
		runSafe(game, 1.5, () => game.floor !== floor, { move: { x: 0, y: 1 } });
		return game.floor - floor;
	}

	test("let through a character nobody sees, and stay shut to one in a fight", () => {
		expect(descend(true)).toBe(1);
		expect(descend(false)).toBe(0);
	});

	test("stay shut while a boss guards them", () => {
		expect(descend(true, "minotaur")).toBe(0);
	});
});

describe("the confusion", () => {
	let pair: Placed[] = [
		["skeleton", 150, 95],
		["skeleton", 172, 95],
	];

	test("has the foes in a place strike each other, and what falls counts as the character's", () => {
		let game = fight("confusion", pair);
		cast(game);
		let [one, other] = game.room.foes;
		expect(quarryOf(game, one!)).toBe(other);
		let lives = one!.life + other!.life;
		game.hero.y = 185;
		let before = game.progress.pending.magic;
		runSafe(game, CONFUSION.time);
		expect(one!.life + other!.life).toBeLessThan(lives);
		expect(game.progress.pending.magic).toBeGreaterThan(before);
	});

	test("ends, and then they go for the character again", () => {
		let game = fight("confusion", pair);
		cast(game);
		for (let foe of game.room.foes) mindOf(foe).confused!.blows.power = 0;
		runSafe(game, CONFUSION.time + 1);
		for (let foe of game.room.foes) expect(quarryOf(game, foe)).toBe(game.hero);
	});

	test("leaves one that is alone groping about", () => {
		let game = fight("confusion", [["skeleton", 160, 95]]);
		cast(game);
		run(game, 0.2);
		expect(mindOf(firstFoe(game)).lost).toBeGreaterThan(0);
	});

	test("stuns as it ends once it has learned to", () => {
		let game = fight("confusion", [["skeleton", 160, 95]], 20);
		cast(game);
		let foe = firstFoe(game);
		runSafe(game, 20, () => mindOf(foe).confused === null);
		expect(foe.action).toMatchObject({ kind: "stagger", length: CONFUSION.dizzy });
	});

	test("stays for whoever walks in once it has an area", () => {
		let enter = (level: number) => {
			let game = fight("confusion", [], level);
			cast(game);
			run(game, 1);
			game.room.foes = createFight(["skeleton"], { awake: true }).room.foes;
			let foe = firstFoe(game);
			let [zone] = game.magic.field.zones;
			Object.assign(foe, { x: zone?.x ?? 160, y: zone?.y ?? 100 });
			run(game, 0.05);
			return mindOf(foe).confused !== null;
		};
		expect(enter(34)).toBe(false);
		expect(enter(35)).toBe(true);
	});

	test("only stops a boss for a moment, and never again right after", () => {
		let game = fight("confusion", [["minotaur", 160, 95]]);
		let boss = firstFoe(game);
		cast(game);
		expect(boss.action).toMatchObject({ kind: "rest", length: CONFUSION.hesitates });
		expect(mindOf(boss).confused).toBeNull();
		run(game, CONFUSION.hesitates + 0.1);
		boss.action = { kind: "hunt", time: 0 };
		Object.assign(boss, { x: 160, y: 95 });
		game.magic.rest(game.magicStats);
		cast(game);
		expect(boss.action).not.toMatchObject({ length: CONFUSION.hesitates });
	});
});

describe("the double", () => {
	test("fights with the weapon the character holds, and with the next one as they change it", () => {
		let game = fight("double", []);
		cast(game);
		let [double] = game.allies;
		let reaches = WEAPON_KINDS.map((weapon) => {
			game.progress.gear.left = null;
			game.progress.gear.right = plainWeapon("held", "steel", weapon);
			run(game, 0.05);
			return double!.form;
		});
		expect(new Set(reaches.map(({ reach, windup }) => `${reach}/${windup}`)).size).toBeGreaterThan(
			5,
		);
		let shooters = WEAPON_KINDS.filter((_, index) => reaches[index]!.shot !== undefined);
		expect(shooters).toEqual(WEAPON_KINDS.filter(isShooting));
	});

	test.each(WEAPON_KINDS)("beats a skeleton with a %s", (weapon) => {
		let game = fight("double", [["skeleton", 160, 90]]);
		game.progress.gear.left = null;
		game.progress.gear.right = plainWeapon("held", "steel", weapon);
		callAlly(game, "double", { x: 160, y: 135 }, { isWoven: false, level: 1 });
		runSafe(game, 40, () => game.room.foes.length === 0);
		expect(game.room.foes).toEqual([]);
	});

	test("takes its order from the button of its spell", () => {
		let game = fight("double", [["skeleton", 160, 75]]);
		cast(game);
		runSafe(game, ALLY_TIMES.rise + 0.1);
		expect(allyToSend(game, 0)).toBe(game.allies[0]);
	});

	test("bursts when it falls once it has learned to", () => {
		let fall = (level: number) => {
			let game = fight("double", [["skeleton", 160, 80]], level);
			callAlly(game, "double", { x: 160, y: 100 }, { isWoven: false, level });
			let [double] = game.allies;
			double!.left = 0.01;
			double!.action = { kind: "free", time: 0 };
			return run(game, 0.05).includes("ally-slam");
		};
		expect(fall(34)).toBe(false);
		expect(fall(35)).toBe(true);
		expect(DOUBLE.burst).toBeDefined();
	});
});
