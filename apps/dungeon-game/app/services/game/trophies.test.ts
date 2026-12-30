/**
 * The trophies of the bosses, played with the buttons: every weapon and every god can land each of the five
 * last blows, any other blow leaves nothing, each trophy is left once, and what each piece does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import * as s from "remix/data-schema";
import { describe, expect, test } from "vitest";

import { createFight, firstFoe, run } from "../../test/foes";
import { readyProgress } from "../../test/game";

import type { Game } from "./engine";
import type { GuardSpecies } from "./foes/bosses";
import type { Equipment, Foe, Gear, GodId, Hand, UniqueId, Vector, WeaponKind } from "./types";

import { calledBy } from "./allies/kinds/index";
import { UNIQUE } from "./balance";
import { directionTo } from "./combat";
import { GUARDS } from "./foes/bosses";
import { mindOf } from "./foes/mind";
import { turningPointOf } from "./foes/state";
import { plainArmor, plainShield, plainWeapon } from "./gear";
import { isEquipment, isTrophy } from "./items";
import { makeEquipment, makeTrophy } from "./loot";
import { giveFirstSpells, learnSpell } from "./magic/progress";
import { trophyHintedBy, TROPHIES } from "./trophies";
import { GODS, UNIQUES, WEAPON_KINDS } from "./types";
import { newWorld } from "./world/memory";
import { worldSchema } from "./world/save";

/** What the hands hold in a fight. */
type Hands = Pick<Gear, "right" | "left">;

/** Both hands with one weapon and nothing else. */
function only(weapon: WeaponKind): Hands {
	return { right: plainWeapon("weapon", "iron", weapon), left: null };
}

/** The pieces a fight left, on the floor or already picked up. */
function fallen(game: Game): Equipment[] {
	let items = [...game.room.fixtures.map(({ item }) => item), ...game.progress.bag.items];
	return items.flatMap((item) => (item !== undefined && isEquipment(item) ? [item] : []));
}

/** The trophies among them. */
function left(game: Game): (UniqueId | null)[] {
	return fallen(game)
		.filter(isTrophy)
		.map(({ unique }) => unique);
}

/** A boss past half of its life with one hit left, that stands still, and the character below it. */
function lastBreath(
	species: GuardSpecies,
	hands: Hands,
	god: GodId = "thor",
	isStill = true,
): { boss: Foe; game: Game } {
	let game = createFight([{ species, at: { x: 160, y: 90 } }], {
		awake: true,
		floor: 14,
		god,
		at: { x: 160, y: 112 },
	});
	let boss = firstFoe(game);
	Object.assign(game.progress.gear, hands);
	giveFirstSpells(game.progress.magic, god);
	learnSpell(game.progress.magic, "fireball");
	mindOf(boss).phase = mindOf(boss).second;
	boss.life = Math.min(0.01, turningPointOf(boss));
	boss.shield = null;
	boss.armor.protection = 0;
	mindOf(boss).protection = 0;
	boss.facing = "down";
	if (isStill) boss.action = { kind: "rest", time: 0, length: 99 };
	return { boss, game };
}

/** Holds a button for some seconds and lets it go, until the blow has landed. */
function press(game: Game, hand: Hand, seconds: number): void {
	run(game, seconds, { controls: { [hand]: true } });
	run(game, 1.2, { until: () => game.room.foes.length === 0 });
}

/** The way from the character to the boss, one unit long. */
function toward(game: Game, boss: Foe): Vector {
	return directionTo(game.hero, boss);
}

/** Holds the attack out of reach until it is charged, walks up with it and lets it go. */
function charge(game: Game, boss: Foe): void {
	game.hero.y = 165;
	run(game, 1.6, { controls: { right: true } });
	let isNear = () => Math.hypot(boss.x - game.hero.x, boss.y - game.hero.y) < 24;
	run(game, 4, { controls: { right: true, move: { x: 0, y: -1 } }, until: isNear });
	run(game, 1, { until: () => boss.life <= 0 });
}

/** Rolls some way and strikes the boss at once. */
function rollAndHit(game: Game, boss: Foe, move = { x: 1, y: 0 }): void {
	run(game, 0.02, { controls: { dodge: true, move } });
	run(game, 1, { until: () => game.hero.action.kind === "free" });
	strikeToward(game, boss);
}

/** Taps the attack toward the boss for a second. */
function strikeToward(game: Game, boss: Foe): void {
	for (let time = 0; time < 1 && boss.life > 0; time += 0.1) {
		let move = toward(game, boss);
		run(game, 0.05, { controls: { right: true, move } });
		run(game, 0.05, { controls: { move } });
	}
}

/** Casts each spell known until the boss falls, but for the ones that leave the blow to an ally. */
function cast(game: Game): void {
	for (let slot = 0; slot < 4 && game.room.foes.length > 0; slot++) {
		let known = game.progress.magic.slots[slot];
		if (known == null || calledBy(known.spell) !== null) continue;
		let spells = [0, 1, 2, 3].map((one) => one === slot);
		run(game, 0.05, { controls: { spells } });
		run(game, 4, { until: () => game.room.foes.length === 0 });
	}
}

/** The blows that need no answer to an attack, each as a player lands it. */
const BLOWS: Readonly<Record<Exclude<GuardSpecies, "fenrir">, (game: Game, boss: Foe) => void>> = {
	minotaur: charge,
	arachne: (game, boss) => rollAndHit(game, boss),
	hydra: (game) => cast(game),
	talos: (game, boss) => {
		boss.facing = "up";
		press(game, "right", 0.05);
	},
	fafnir: (game, boss) => {
		boss.action = { kind: "windup", move: "fafnir-fire", time: 0, aim: { x: 0, y: 1 } };
		press(game, "right", 0.05);
	},
	typhon: charge,
	leviathan: (game, boss) => rollAndHit(game, boss),
	lindorm: (game, boss) => {
		boss.facing = "up";
		press(game, "right", 0.05);
	},
	nidhogg: (game) => cast(game),
	ladon: (game, boss) => {
		boss.action = { kind: "windup", move: "ladon-spit", time: 0, aim: { x: 0, y: 1 } };
		press(game, "right", 0.05);
	},
};

/** The species whose blow stands still for the character. */
const STILL = Object.keys(BLOWS) as (keyof typeof BLOWS)[];

describe.each(STILL)("the last blow of %s", (species) => {
	test.each([...WEAPON_KINDS])("can be landed with a %s, whatever the god", (weapon) => {
		for (let god of GODS) {
			let { boss, game } = lastBreath(species, only(weapon), god);
			BLOWS[species](game, boss);
			expect(left(game), god).toEqual([TROPHIES[species].piece]);
			expect(game.progress.world.trophies).toEqual([species]);
		}
	});

	test("is no other one: a plain hit from the front leaves no trophy", () => {
		let { game } = lastBreath(species, only("long-sword"));
		press(game, "right", 0.05);
		expect(game.room.foes).toEqual([]);
		expect(left(game)).toEqual([]);
		expect(game.progress.world.trophies).toEqual([]);
	});
});

test("a boss keeps its trophy while the character has one, and leaves it the next time", () => {
	let { boss, game } = lastBreath("minotaur", only("long-sword"));
	let { piece } = TROPHIES.minotaur;
	game.progress.chest.items = [makeTrophy(1, piece, 14)];
	charge(game, boss);
	expect(game.room.foes).toEqual([]);
	expect(left(game)).toEqual([]);
	expect(game.progress.world.trophies).toEqual([]);

	let next = lastBreath("minotaur", only("long-sword"));
	charge(next.game, next.boss);
	expect(left(next.game)).toEqual([piece]);
});

/** How the attacks of the wolf are answered, and what tells that an answer worked. */
interface Answering {
	god?: GodId;
	isFurious?: boolean;
	isWon?: (game: Game, boss: Foe) => boolean;
}

describe("the last blow of fenrir", () => {
	/** Answers each attack of one kind the same moment after it is seen coming, trying every moment. */
	function answers(
		hands: Hands,
		answer: (game: Game, boss: Foe) => void,
		{ god, isFurious = false, isWon = hasTrophy }: Answering = {},
	): boolean {
		let [move, from] = isFurious ? ["rage", 0.2] : ["vanish", 1.4];
		for (let wait = from; wait < from + 0.5; wait += 0.02) {
			let { boss, game } = lastBreath("fenrir", hands, god, false);
			if (isFurious) mindOf(boss).phase = mindOf(boss).second = 2;
			let isComing = () => boss.action.kind === "windup" && boss.action.move === move;
			for (let attack = 0; attack < 3 && boss.life > 0; attack++) {
				run(game, 6, { until: isComing });
				game.room.foes = [boss];
				run(game, wait);
				answer(game, boss);
				game.hero.wounds = 0;
				run(game, 1);
			}
			if (isWon(game, boss)) return true;
		}
		return false;
	}

	/** Whether the wolf left its trophy. */
	function hasTrophy(game: Game): boolean {
		return left(game).includes("gleipnir");
	}

	/** Raises the guard of a hand, or strikes with the short weapon it holds. */
	let raise = (hand: Hand) => (game: Game, boss: Foe) => {
		run(game, 0.02, { controls: { move: toward(game, boss) } });
		run(game, 0.3, { controls: { [hand]: true } });
	};

	/** Rolls and strikes back. */
	let rollThrough = (game: Game, boss: Foe) => {
		rollAndHit(game, boss, toward(game, boss));
	};

	test.each(["dagger", "short-sword", "long-sword", "spear", "trident"] as const)(
		"is its bite given back by the shield beside a %s",
		(weapon) => {
			let hands = { ...only(weapon), left: plainShield("shield", "iron") };
			expect(answers(hands, raise("left"))).toBe(true);
		},
	);

	test.each(["dagger", "short-sword"] as const)("or by a %s of a pair", (weapon) => {
		let hands = { ...only("long-sword"), left: plainWeapon("other", "iron", weapon) };
		expect(answers(hands, raise("left"))).toBe(true);
	});

	test("or the one of a furious wolf", () => {
		let hands = { ...only("long-sword"), left: plainShield("shield", "iron") };
		expect(answers(hands, raise("left"), { isFurious: true })).toBe(true);
		expect(answers(only("long-sword"), rollThrough, { isFurious: true })).toBe(true);
	});

	test("or by the guard of Gleipnir, which leaves no second one", () => {
		let right = { ...plainWeapon("wraps", "iron", "cestus"), unique: "gleipnir" } as const;
		let isWon = (game: Game, boss: Foe) => boss.life <= 0 && left(game).length === 0;
		expect(answers({ right, left: null }, raise("left"), { isWon })).toBe(true);
	});

	test.each([...WEAPON_KINDS])(
		"or, with only a %s, a hit right after rolling through it",
		(weapon) => {
			expect(answers(only(weapon), rollThrough)).toBe(true);
		},
	);

	test.each([...GODS])("with the favor of %s as with any other", (god) => {
		let hands = { ...only("long-sword"), left: plainShield("shield", "iron") };
		expect(answers(hands, raise("left"), { god })).toBe(true);
		expect(answers(only("bow"), rollThrough, { god })).toBe(true);
	});

	test("reaches the wolf when it lands from the dark, however far it dived from", () => {
		let hands = { ...only("long-sword"), left: plainShield("shield", "iron") };
		let { boss, game } = lastBreath("fenrir", hands, "thor", false);
		boss.life = turningPointOf(boss) - 0.01;
		run(game, 9, { until: () => mindOf(boss).hidden });
		game.room.foes = [boss];
		boss.x = 40;
		let mark = mindOf(boss).marks.at(-1)!;
		run(game, 2, { until: () => mark.lands - mark.time < 0.08 });
		game.hero.facing = "left";
		let before = boss.life;
		let events = run(game, 0.12, { controls: { left: true } });
		expect(events).toContain("parried");
		expect(events).toContain("emerged");
		expect(boss.life).toBeLessThan(before);
	});

	test("asks for the return of whoever holds a shield", () => {
		let hands = { ...only("long-sword"), left: plainShield("shield", "iron") };
		expect(answers(hands, rollThrough)).toBe(false);
	});
});

describe("a trophy", () => {
	test("is left once, and never by a trap or by fire", () => {
		let { boss, game } = lastBreath("talos", only("long-sword"));
		boss.facing = "up";
		game.trapFoe(boss, { power: 1e9, direction: { x: 0, y: -1 } });
		expect(game.room.foes).toEqual([]);
		expect(left(game)).toEqual([]);

		let again = lastBreath("talos", only("long-sword"));
		again.game.progress.world.trophies = ["talos"];
		BLOWS.talos(again.game, again.boss);
		expect(again.game.room.foes).toEqual([]);
		expect(left(again.game)).toEqual([]);
	});

	test("comes besides the reward of the boss, which stays the same", () => {
		let rewards = [false, true].map((isBehind) => {
			let { boss, game } = lastBreath("talos", only("long-sword"));
			boss.facing = isBehind ? "up" : "down";
			press(game, "right", 0.05);
			return fallen(game).filter((item) => !isTrophy(item));
		});
		expect(rewards[0]!.length).toBeGreaterThan(0);
		expect(rewards[1]).toEqual(rewards[0]);
	});

	test("is never found by luck", () => {
		for (let index = 0; index < 4000; index++) {
			let random = createRandom(5).derive(`${index}`);
			let item = makeEquipment(random, "found", { level: 60, luck: 6 });
			expect(isTrophy(item)).toBe(false);
		}
	});

	test("stays as it is where another legendary piece breaks", () => {
		let { game } = lastBreath("talos", only("long-sword"));
		let nail = makeTrophy(1, "nail", 14);
		if (nail.type !== "weapon") throw new Error("The nail is a weapon");
		game.progress.gear.right = { ...nail, condition: 0.001 };
		press(game, "right", 0.05);
		expect(game.progress.gear.right).toMatchObject({ unique: "nail", condition: 0.001 });
	});

	test("belongs to one boss each", () => {
		let pieces = GUARDS.map((species) => TROPHIES[species].piece);
		let trophies = UNIQUES.filter((unique) => isTrophy({ unique }));
		expect([...pieces].sort()).toEqual([...trophies].sort());
	});
});

describe("what each trophy does", () => {
	/** The life a boss with plenty of it loses to a blow, and the boss after it. */
	function lost(gear: Partial<Gear>, blow: (game: Game, boss: Foe) => void) {
		let { boss, game } = lastBreath("talos", only("long-sword"));
		Object.assign(game.progress.gear, gear);
		boss.life = turningPointOf(boss) - 0.01;
		mindOf(boss).toughness = 9;
		let before = boss.life;
		blow(game, boss);
		return { boss, taken: before - boss.life };
	}

	let strike = (game: Game) => run(game, 0.4, { controls: { right: true } });
	let sword = plainWeapon("sword", "iron", "short-sword");

	test("the horns of Asterion make charged attacks harder, and no other", () => {
		let head = plainArmor("head", "leather", "head");
		let horns = { ...head, unique: "asterion" } as const;
		let release = (game: Game) => {
			run(game, 0.7, { controls: { right: true } });
			game.takeEvents();
		};
		let spin = (game: Game) => {
			game.hero.action = {
				kind: "spin",
				time: 0,
				struck: new Set(),
				hand: "right",
				weapon: "long-sword",
			};
			run(game, 0.5);
		};
		expect(lost({ head: horns }, spin).taken).toBeCloseTo(
			lost({ head }, spin).taken * UNIQUE.asterion,
		);
		expect(lost({ head: horns }, release).taken).toBeCloseTo(lost({ head }, release).taken);
	});

	test("the mantle of Arachne slows whoever is hit after a roll", () => {
		let body = { ...plainArmor("body", "leather", "body"), unique: "mantle" } as const;
		expect(lost({ body }, strike).boss.slowed).toBe(0);
		expect(lost({ body }, rollAndHit).boss.slowed).toBeGreaterThan(0);
	});

	test("the staff of Lerna poisons with spells, and not with its hits", () => {
		let staff = { ...plainWeapon("staff", "iron", "staff"), unique: "lerna" } as const;
		let spell = (game: Game, boss: Foe) => {
			run(game, 0.05, { controls: { spells: [true] } });
			run(game, 3, { until: () => boss.poisoned > 0 });
		};
		expect(lost({ right: staff }, spell).boss.poisoned).toBeGreaterThan(0);
		expect(lost({ right: staff }, strike).boss.poisoned).toBe(0);
	});

	test("the nail of Talos hits harder from behind only", () => {
		let nail = { ...sword, unique: "nail" } as const;
		let from = (facing: Foe["facing"]) => (game: Game, boss: Foe) => {
			boss.facing = facing;
			run(game, 0.05, { controls: { right: true } });
			run(game, 0.3);
		};
		let [front, behind] = [from("down"), from("up")];
		expect(lost({ right: nail }, front).taken).toBeCloseTo(lost({ right: sword }, front).taken);
		expect(lost({ right: nail }, behind).taken).toBeCloseTo(
			lost({ right: sword }, behind).taken * UNIQUE.nail,
		);
	});
});

describe("the hint of an adventurer", () => {
	let world = newWorld({ seed: 1, run: "" });
	let friends = ["adventurer-1", "adventurer-2", "adventurer-3"] as const;
	let hints = (deepest: number, trophies: GuardSpecies[] = []) =>
		friends.map((one) => trophyHintedBy(one, 1, { deepest, world: { ...world, trophies } }));

	test("is of a boss whose stratum was reached, and stops with its trophy", () => {
		let [first] = hints(3).filter((species) => species !== null);
		expect(hints(3).filter((species) => species !== null)).toEqual([first]);
		expect(hints(15)).toEqual(hints(3));
		expect(hints(3, [first!])).toEqual([null, null, null]);
	});

	test("reaches every boss between all of them", () => {
		let told = new Set<string>();
		for (let trophies: GuardSpecies[] = []; told.size < GUARDS.length;) {
			let now = hints(600, trophies).filter((species) => species !== null);
			expect(now.length).toBeGreaterThan(0);
			trophies = [...trophies, ...now];
			for (let one of now) told.add(one);
		}
		expect([...told].sort()).toEqual([...GUARDS].sort());
	});
});

test("a save from before the trophies reads as one with none", () => {
	let { trophies: _, ...old } = readyProgress().world;
	expect(s.parse(worldSchema(s.any() as never), old)).toMatchObject({ trophies: [] });
});
