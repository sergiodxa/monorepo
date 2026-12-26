/**
 * The spells of wind, earth, light and darkness played with the buttons of the game: what each does at
 * its first level and with its last effect, and the rules that only one of them has.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Fighter } from "../../../test/foes";
import type { Game } from "../engine";
import type { Foe, Vector } from "../types";

import { createFight, firstFoe, run } from "../../../test/foes";
import { FIXED_STEP } from "../balance";
import { NO_CONTROLS } from "../engine";
import { isLost, swayOf } from "../foes/state";

import type { SpellId } from "./spells";

import { ECLIPSE, MIST } from "./branches/darkness/balance";
import { CRACKS, EARTHQUAKE, SPIKES } from "./branches/earth/balance";
import { HEALING, SANCTUARY } from "./branches/light/balance";
import { HURRICANE, WHIRLWIND } from "./branches/wind/balance";
import { SPELLBOOK } from "./spells";

/** Where the character of these tests stands, looking up. */
const HERO: Vector = { x: 160, y: 165 };

/** What a fight of these tests starts with. */
interface Setting {
	level?: number;
	foes?: ReadonlyArray<Fighter>;
	/** Where each foe is put. */
	at?: ReadonlyArray<Vector>;
	floor?: number;
}

/** The least magic whose bar pays any spell at its last effect, far less than whoever trains one gets on the way. */
const TRAINED = 100;

/** A character who knows a spell, in front of foes that take any number of hits. */
function mage(
	spell: SpellId,
	{ at = [], floor = 1, foes = ["skeleton"], level = 1 }: Setting,
): Game {
	let game = createFight(foes, { awake: true, floor });
	game.progress.magic.slots[0] = { spell, level, uses: 0 };
	if (level > 10) game.progress.attributes.magic = TRAINED;
	game.magic.rest({ ...game.magicStats, mana: 400 });
	for (let [index, foe] of game.room.foes.entries()) {
		Object.assign(foe, { life: 1000 }, at[index]);
	}
	return game;
}

/** Keeps every foe where it is, open and harmless, as if it had been stunned for the whole test. */
function freeze(game: Game): void {
	for (let foe of game.room.foes) {
		foe.action = { kind: "stagger", time: 0, length: 60, push: { x: 0, y: 0 } };
	}
}

/** Leaves every foe resting, so the first hit decides how long it is open. */
function lull(game: Game): void {
	for (let foe of game.room.foes) foe.action = { kind: "rest", time: 0, length: 60 };
}

/** Says the chant to its end and lets the spell go. */
function cast(game: Game, spell: SpellId): void {
	run(game, SPELLBOOK[spell].numbers.chant + 0.05, { controls: { spells: [true] } });
	game.step(NO_CONTROLS);
}

/** How far a foe is from a point. */
function distance(foe: Vector, to: Vector): number {
	return Math.hypot(foe.x - to.x, foe.y - to.y);
}

/** Whether a foe has been hit, in its armor or past it. */
function isHurt(foe: Foe): boolean {
	return foe.armor.condition < 1 || foe.life < 1000;
}

describe("Gust", () => {
	/** How far a cast throws a foe back. */
	function thrown(spell: SpellId, level: number, foe: Fighter = "skeleton"): number {
		let game = mage(spell, { foes: [foe], level, at: [{ x: 160, y: 120 }] });
		let [first] = game.room.foes;
		freeze(game);
		cast(game, spell);
		run(game, 0.6);
		return 120 - first!.y;
	}

	test("pushes more than a spell that only hurts, and more at level 5", () => {
		expect(thrown("gust", 1)).toBeGreaterThan(thrown("shard", 1) * 2);
		expect(thrown("gust", 5)).toBeGreaterThan(thrown("gust", 1) * 1.5);
	});

	test("moves a strong foe less than a common one", () => {
		expect(thrown("gust", 5, { species: "skeleton", strong: true })).toBeLessThan(
			thrown("gust", 5),
		);
	});

	test("goes through foes at level 10", () => {
		let reached = [9, 10].map((level) => {
			let at = [
				{ x: 160, y: 125 },
				{ x: 160, y: 95 },
			];
			let game = mage("gust", { foes: ["skeleton", "skeleton"], level, at });
			freeze(game);
			cast(game, "gust");
			run(game, 0.6);
			return game.room.foes.filter(isHurt).length;
		});

		expect(reached).toEqual([1, 2]);
	});
});

describe("Whirlwind", () => {
	/** A cast on the first foe, with the rest around it. */
	function whirl(level: number, at: ReadonlyArray<Vector>, foes?: ReadonlyArray<Fighter>): Game {
		let game = mage("whirlwind", { foes: foes ?? at.map(() => "skeleton"), level, at });
		freeze(game);
		cast(game, "whirlwind");
		return game;
	}

	test("drags the foes inside to its middle and hurts them again and again", () => {
		let game = whirl(1, [
			{ x: 160, y: 105 },
			{ x: 195, y: 105 },
			{ x: 250, y: 105 },
		]);
		let [, near, far] = game.room.foes;
		run(game, 1.5);

		expect(distance(near!, { x: 160, y: 105 })).toBeLessThan(24);
		expect(far!.x).toBe(250);
		expect(isHurt(near!)).toBe(true);
		run(game, WHIRLWIND.time);
		expect(game.magic.field.zones).toEqual([]);
	});

	test("never drags a foe into a pillar", () => {
		let game = whirl(1, [
			{ x: 145, y: 92 },
			{ x: 104, y: 92 },
		]);
		let [, blocked] = game.room.foes;
		run(game, 2);

		expect(blocked!.x).toBeGreaterThan(103);
		expect(blocked!.x).toBeLessThan(112);
	});

	test("hardly moves the ones that fight alone, and never one fixed to the floor", () => {
		let game = createFight(["skeleton", { species: "skeleton", strong: true }, "minotaur"]);
		let [common, strong, boss] = game.room.foes.map(swayOf);

		expect(common).toBe(1);
		expect(strong).toBeLessThan(common!);
		expect(boss).toBeLessThan(strong!);
	});

	test("slows at 5, grows at 10 and follows a foe at 20", () => {
		let at = [{ x: 160, y: 105 }];
		let [first, last] = [whirl(1, at), whirl(20, at)];
		run(last, 0.1);

		expect(firstFoe(last).slowed).toBeGreaterThan(0);
		expect(last.magic.field.zones[0]!.radius).toBe(WHIRLWIND.wider);
		expect(first.magic.field.zones[0]).toMatchObject({ radius: WHIRLWIND.radius, chase: 0 });
		firstFoe(last).x = 250;
		run(last, 2);
		expect(last.magic.field.zones[0]!.x).toBeGreaterThan(200);
	});
});

describe("Hurricane", () => {
	test("moves with the character, and keeps foes away while it hurts them", () => {
		let game = mage("hurricane", { at: [{ x: 160, y: 135 }] });
		freeze(game);
		cast(game, "hurricane");
		run(game, 1);
		expect(distance(firstFoe(game), HERO)).toBeGreaterThan(30);
		expect(isHurt(firstFoe(game))).toBe(true);
		run(game, 0.5, { controls: { move: { x: 1, y: 0 } } });

		let [zone] = game.magic.field.zones;
		expect(zone).toMatchObject({ kind: "hurricane", radius: HURRICANE.radius });
		expect(Math.abs(zone!.x - game.hero.x)).toBeLessThan(3);
		expect(game.hero.x).toBeGreaterThan(HERO.x + 20);
	});

	test("stuns with its first touch at 10, and gives back no more mana than its most at 20", () => {
		let foes = ["skeleton", "skeleton", "skeleton"] as const;
		let at = [130, 160, 190].map((x) => ({ x, y: 140 }));
		let game = mage("hurricane", { foes, at, level: 20 });
		lull(game);
		cast(game, "hurricane");
		run(game, 0.05);
		let { action } = firstFoe(game);
		expect(action).toMatchObject({ kind: "stagger", length: SPELLBOOK.hurricane.stun! });

		let [cast20] = game.magic.field.zones.map((zone) => zone.cast);
		for (let time = 0; time < 5; time += 0.5) {
			for (let [index, foe] of game.room.foes.entries()) Object.assign(foe, at[index]);
			run(game, 0.5);
		}
		expect(cast20!.returned).toBeCloseTo(HURRICANE.returns.most);
	});

	test("lets two gales out at 35, which go after foes on their own", () => {
		let game = mage("hurricane", { level: 35, at: [{ x: 250, y: 70 }] });
		freeze(game);
		cast(game, "hurricane");
		let gales = game.magic.field.zones.filter(({ kind }) => kind === "gale");
		expect(gales).toHaveLength(2);
		run(game, 2);

		expect(Math.min(...gales.map((gale) => distance(gale, { x: 250, y: 70 })))).toBeLessThan(30);
		expect(isHurt(firstFoe(game))).toBe(true);
	});
});

describe("Rock and Spikes", () => {
	test("Rock stuns at 5 and bursts over the ones around at 10", () => {
		let at = [
			{ x: 160, y: 110 },
			{ x: 180, y: 108 },
		];
		let game = mage("rock", { foes: ["skeleton", "skeleton"], level: 10, at });
		lull(game);
		cast(game, "rock");
		run(game, (165 - 110) / SPELLBOOK.rock.bolt!.speed);

		expect(firstFoe(game).action).toMatchObject({ kind: "stagger", length: SPELLBOOK.rock.stun! });
		expect(isHurt(game.room.foes[1]!)).toBe(true);
	});

	test("Spikes rise one after another and hit each foe once", () => {
		let at = [
			{ x: 160, y: 130 },
			{ x: 160, y: 95 },
		];
		let game = mage("spikes", { foes: ["skeleton", "skeleton"], at });
		freeze(game);
		cast(game, "spikes");
		expect(game.magic.field.falls).toHaveLength(SPIKES.count);
		run(game, SPIKES.rise + 0.02);
		let [near, far] = game.room.foes;
		expect(isHurt(near!)).toBe(true);
		expect(isHurt(far!)).toBe(false);
		let after = [near!.life, near!.armor.condition];
		run(game, 1);

		expect([near!.life, near!.armor.condition]).toEqual(after);
		expect(isHurt(far!)).toBe(true);
	});

	test("Spikes stop where the floor does, and are more at 10", () => {
		let open = mage("spikes", { foes: [], level: 10 });
		cast(open, "spikes");
		let walled = mage("spikes", { foes: [], level: 10 });
		walled.hero.y = 85;
		cast(walled, "spikes");

		expect(open.magic.field.falls).toHaveLength(SPIKES.more - 1);
		expect(walled.magic.field.falls).toHaveLength(1);
	});
});

describe("Earthquake", () => {
	test("hurts and staggers whoever is on it again and again, and stays when the character leaves", () => {
		let at = [
			{ x: 160, y: 130 },
			{ x: 160, y: HERO.y - EARTHQUAKE.radius - 12 },
		];
		let game = mage("earthquake", { foes: ["skeleton", "skeleton"], at });
		lull(game);
		cast(game, "earthquake");
		game.step(NO_CONTROLS);
		let [near, far] = game.room.foes;
		expect(near!.action).toMatchObject({ kind: "stagger", length: EARTHQUAKE.opens });
		let once = [near!.life, near!.armor.condition];
		let [quake] = game.magic.field.zones;
		game.hero.x = 200;
		run(game, EARTHQUAKE.every + 0.05);

		expect([near!.life, near!.armor.condition]).not.toEqual(once);
		expect(isHurt(far!)).toBe(false);
		expect(quake).toMatchObject({ kind: "quake", x: 160, radius: EARTHQUAKE.radius });
		run(game, EARTHQUAKE.time);
		expect(game.magic.field.zones).toEqual([]);
	});

	test("slows at 5, reaches further at 10 and stuns with its first shake at 20", () => {
		let at = [{ x: 160, y: HERO.y - EARTHQUAKE.radius - 8 }];
		let game = mage("earthquake", { level: 20, at });
		lull(game);
		cast(game, "earthquake");
		game.step(NO_CONTROLS);

		expect(isHurt(firstFoe(game))).toBe(true);
		expect(firstFoe(game).slowed).toBeGreaterThan(0);
		expect(firstFoe(game).action).toMatchObject({
			kind: "stagger",
			length: SPELLBOOK.earthquake.stun!,
		});
	});

	test("leaves cracks that hurt for a while at 35", () => {
		let game = mage("earthquake", { level: 35, foes: [] });
		cast(game, "earthquake");
		run(game, EARTHQUAKE.time + 0.05);
		let kinds = game.magic.field.zones.map(({ kind }) => kind);
		expect(kinds).toEqual(Array.from({ length: CRACKS.count }, () => "crack"));
		run(game, CRACKS.time + 0.05);
		expect(game.magic.field.zones).toEqual([]);
	});
});

describe("Ray of Light", () => {
	test("dazzles at 5, and bounces to another foe and off a wall at 10", () => {
		let at = [
			{ x: 160, y: 120 },
			{ x: 220, y: 110 },
		];
		let game = mage("ray-of-light", { foes: ["skeleton", "skeleton"], level: 10, at });
		lull(game);
		cast(game, "ray-of-light");
		run(game, 0.4);
		expect(game.room.foes.every(isHurt)).toBe(true);
		expect(firstFoe(game).action.kind).toBe("stagger");

		let walled = mage("ray-of-light", { foes: [], level: 10 });
		walled.hero.y = 90;
		cast(walled, "ray-of-light");
		run(walled, 0.15);
		expect(walled.magic.field.bolts[0]!.velocity.y).toBeGreaterThan(0);
	});
});

describe("Sanctuary", () => {
	test("gives stamina to the character inside it, even while they are out of breath", () => {
		let [inside, outside] = [HERO, { x: 60, y: 165 }].map((stands) => {
			let game = mage("sanctuary", { foes: [] });
			cast(game, "sanctuary");
			Object.assign(game.hero, stands, { stamina: 0, breath: 9 });
			run(game, 1);
			return game.hero.stamina;
		});

		expect(outside).toBe(0);
		expect(inside).toBeCloseTo(SANCTUARY.stamina, 0);
	});

	test("hurts foes, and gives more stamina, room and mana at 5, 10 and 20", () => {
		let game = mage("sanctuary", { level: 20, at: [{ x: 160, y: 130 }] });
		freeze(game);
		cast(game, "sanctuary");
		let mana = game.magic.mana;
		Object.assign(game.hero, { stamina: 0, breath: 9 });
		run(game, 0.5);

		expect(isHurt(firstFoe(game))).toBe(true);
		expect(game.hero.stamina).toBeCloseTo(SANCTUARY.more / 2, 0);
		expect(game.magic.field.zones[0]!.radius).toBe(SANCTUARY.wider);
		expect(game.magic.mana - mana).toBeCloseTo(SANCTUARY.mana / 2, 1);
	});
});

describe("Healing", () => {
	/** Casts it with some wounds, and answers the ones left. */
	function heal(game: Game, wounds: number): number {
		game.hero.wounds = wounds;
		game.magic.rest({ ...game.magicStats, mana: 400 });
		cast(game, "healing");
		return game.hero.wounds;
	}

	test("treats a wound once on each floor, and climbing back does not give another", () => {
		let game = mage("healing", { foes: [] });
		expect(heal(game, 2)).toBe(1);
		expect(heal(game, 2)).toBe(2);
		game.floor = 2;
		expect(heal(game, 2)).toBe(1);
		game.floor = 1;
		expect(heal(game, 2)).toBe(2);
		expect(game.trip.healed).toEqual([1, 2]);
	});

	test("keeps the floor's wound for later when there is nothing to treat", () => {
		let game = mage("healing", { foes: [] });
		expect(heal(game, 0)).toBe(0);
		expect(game.trip.healed).toEqual([]);
		expect(heal(game, 1)).toBe(0);
	});

	test("hurts the foes around every time, treated or not", () => {
		let game = mage("healing", { at: [{ x: 160, y: 135 }] });
		game.trip = { ...game.trip, healed: [1] };
		freeze(game);
		expect(heal(game, 1)).toBe(1);

		expect(isHurt(firstFoe(game))).toBe(true);
		expect(game.takeSpellEvents().map(({ kind }) => kind)).not.toContain("mended");
	});

	test("is cut by a hit while it is chanted, and spends nothing", () => {
		let game = mage("healing", { foes: [] });
		game.hero.wounds = 1;
		run(game, 1, { controls: { spells: [true] } });
		game.strikeHero({ power: 0.1, direction: { x: 0, y: 1 } });
		run(game, 2);

		expect(game.trip.healed).toEqual([]);
		expect(game.takeSpellEvents().map(({ kind }) => kind)).toEqual(["chanting", "cancelled"]);
	});

	test("dazzles, reaches further, gives stamina back and treats two wounds with all its effects", () => {
		let game = mage("healing", { level: 35, at: [{ x: 160, y: 165 - HEALING.radius - 8 }] });
		lull(game);
		game.hero.wounds = 2;
		run(game, SPELLBOOK.healing.numbers.chant + 0.05, { controls: { spells: [true] } });
		Object.assign(game.hero, { stamina: 0, breath: 9 });
		game.step(NO_CONTROLS);

		expect(game.hero).toMatchObject({ wounds: 0, stamina: HEALING.stamina });
		expect(firstFoe(game).action).toMatchObject({
			kind: "stagger",
			length: SPELLBOOK.healing.stun!,
		});
	});
});

describe("Venom Dart", () => {
	test("poisons from the first level, slows at 5, and is three at 10", () => {
		let at = [130, 160, 190].map((x) => ({ x, y: 80 }));
		let foes = ["skeleton", "skeleton", "skeleton"] as const;
		let [first, last] = [1, 10].map((level) => {
			let game = mage("venom-dart", { foes, at, level });
			freeze(game);
			cast(game, "venom-dart");
			run(game, 0.6);
			return game.room.foes;
		});

		expect(first!.map(({ poisoned }) => poisoned > 0)).toEqual([false, true, false]);
		expect(first![1]!.poisoned).toBeLessThanOrEqual(SPELLBOOK["venom-dart"].poison!);
		expect(first![1]!.slowed).toBe(0);
		expect(last!.every(({ poisoned, slowed }) => poisoned > 0 && slowed > 0)).toBe(true);
	});
});

describe("Mist", () => {
	/** A foe about to attack, with the character well in its reach. */
	function hunted(species: Fighter, isMisty: boolean): Game {
		let game = mage("mist", { foes: [species], at: [{ x: 160, y: 125 }] });
		if (isMisty) cast(game, "mist");
		return game;
	}

	/** The hits a foe begins in some seconds. */
	function attacks(game: Game, seconds: number): number {
		let before = firstFoe(game).mind?.attacks ?? 0;
		run(game, seconds);
		return (firstFoe(game).mind?.attacks ?? 0) - before;
	}

	test("poisons whoever is inside, who never attacks a character it cannot see", () => {
		let [clear, misty] = [hunted("skeleton", false), hunted("skeleton", true)];

		expect(attacks(clear, 3)).toBeGreaterThan(0);
		expect(attacks(misty, 3)).toBe(0);
		expect(firstFoe(misty).poisoned).toBeGreaterThan(0);
		expect(isLost(firstFoe(misty))).toBe(true);
	});

	test("lets a foe see again once it is out", () => {
		let game = hunted("skeleton", true);
		run(game, 0.5);
		game.magic.leave();
		run(game, MIST.blinds + FIXED_STEP * 2);

		expect(isLost(firstFoe(game))).toBe(false);
		expect(attacks(game, 3)).toBeGreaterThan(0);
	});

	test("only takes the aim from a boss, which goes on attacking where it last saw the character", () => {
		let game = hunted("minotaur", true);
		run(game, 12, { until: () => firstFoe(game).action.kind === "windup" });
		let { action } = firstFoe(game);
		if (action.kind !== "windup") throw new Error("The boss never attacked");
		let before = { ...action.aim };
		game.hero.x += 60;
		firstFoe(game).mind!.lost = 1;
		run(game, 0.1);

		expect(action.aim).toEqual(before);
	});
});

describe("Eclipse", () => {
	test("hurts everyone in the room again and again", () => {
		let at = [
			{ x: 40, y: 60 },
			{ x: 280, y: 60 },
		];
		let game = mage("eclipse", { foes: ["skeleton", "skeleton"], at });
		cast(game, "eclipse");
		run(game, ECLIPSE.time);

		expect(game.room.foes.every(isHurt)).toBe(true);
		expect(game.magic.field.zones).toEqual([]);
	});

	test("takes strength from the hits of foes, less from a boss's, and none from a trap's", () => {
		/** The armor a hit wears, with and without the eclipse. */
		function worn(by: "skeleton" | "minotaur" | "trap", isDark: boolean): number {
			let game = mage("eclipse", { foes: [] });
			if (isDark) cast(game, "eclipse");
			let trap = { by: "trap", trap: "arrows" } as const;
			let foe = { by: "foe", id: 1, rare: false, strong: false, isChampion: false } as const;
			let blow = by === "trap" ? trap : { ...foe, species: by };
			let before = game.hero.armor.condition;
			game.strikeHero({ power: 1, direction: { x: 0, y: 1 }, by: blow });
			return before - game.hero.armor.condition;
		}

		expect(worn("skeleton", true)).toBeLessThan(worn("skeleton", false));
		expect(worn("minotaur", true)).toBeGreaterThan(worn("skeleton", true));
		expect(worn("minotaur", true)).toBeLessThan(worn("minotaur", false));
		expect(worn("trap", true)).toBeCloseTo(worn("trap", false));
	});

	test("slows, poisons, gives stamina back and bursts at its end with all its effects", () => {
		let game = mage("eclipse", { level: 35, at: [{ x: 160, y: 60 }] });
		freeze(game);
		cast(game, "eclipse");
		Object.assign(game.hero, { stamina: 0, breath: 99 });
		run(game, 1.2);
		let foe = firstFoe(game);
		expect(foe.slowed).toBeGreaterThan(0);
		expect(foe.poisoned).toBeGreaterThan(0);
		expect(game.hero.stamina).toBeCloseTo(ECLIPSE.returns.each);
		game.takeSpellEvents();
		run(game, ECLIPSE.time - 1);

		expect(game.takeSpellEvents().map(({ kind }) => kind)).toContain("explosion");
	});
});
