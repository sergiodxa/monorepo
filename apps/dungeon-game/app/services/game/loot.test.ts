/**
 * What foes and chests leave and what becomes of it: the crystals and items a bag can hold, what a fall
 * leaves below and who takes it, the shops that trade in it, and what wear and properties do to a fight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { goDown, growthAt, readyProgress } from "../../test/game";
import { pieceNamed } from "../../test/named";

import type { Making } from "./loot";
import type {
	Controls,
	DroppedBag,
	Foe,
	GameEvent,
	Item,
	Progress,
	Rarity,
	UniqueId,
	WeaponKind,
} from "./types";

import { keptOn, robBags } from "./bags";
import {
	DROPS,
	BAG_LOSS,
	BAGS,
	FIXED_STEP,
	LOOT,
	RARITY,
	SHIELD_NAMES,
	STANDINGS,
	STOCK,
	WOUNDS,
} from "./balance";
import { Game, NO_CONTROLS } from "./engine";
import { createFloor, createFoe } from "./floor";
import { barOf } from "./foes";
import { createFoe as createSpecies } from "./foes/create";
import { plainArmor, plainShield, plainWeapon, protectionOf } from "./gear";
import {
	ARMOR_MATERIALS,
	createGems,
	isDurable,
	listPrice,
	materialsOf,
	powerOf,
	SHIELD_MATERIALS,
	UNIQUE_PIECES,
	WEAPON_MATERIALS,
} from "./items";
import { makeEquipment, materialWeights, pickWeapon, rarityWeights } from "./loot";
import { buyBag, buyOffer, nextBag, sellItem, stockToday, trades } from "./market";
import { pricesOf } from "./prices";
import { repair, repairItem } from "./trade";
import { RARITIES, WEAPON_KINDS } from "./types";

/** Runs the game for some seconds with the same buttons held, and answers what happened. */
function hold(game: Game, controls: Partial<Controls>, seconds: number): GameEvent[] {
	for (let time = 0; time < seconds; time += FIXED_STEP) game.step({ ...NO_CONTROLS, ...controls });
	return game.takeEvents();
}

/** A playthrough standing in the middle of an empty floor 1. */
function below(progress = readyProgress(), foes: Foe[] = []): Game {
	let game = new Game(3, progress);
	goDown(game);
	game.room.fixtures = [];
	game.room.foes = foes;
	Object.assign(game.hero, { x: 160, y: 130, facing: "up" });
	game.takeEvents();
	return game;
}

/** Falls to hits nothing stops. */
function fall(game: Game): void {
	for (let i = 0; i < WOUNDS; i++) {
		game.hero.safe = 0;
		game.strikeHero({ power: 99, direction: { x: 0, y: 1 } });
	}
}

/** A foe above the character that never acts, with the life it is given and no armor. */
function dummy(life: number, at = { x: 160, y: 112 }): Foe {
	let foe = createFoe(at.x + at.y * 1000, "skeleton", at);
	return {
		...foe,
		life,
		action: { kind: "rest", time: 0, length: 99 },
		armor: { protection: 0, condition: 0 },
	};
}

/** A bag left below, with what is given. */
function lost(over: Partial<DroppedBag>): DroppedBag {
	return { floor: 1, room: 0, x: 160, y: 120, crystals: 0, count: 0, coins: 0, items: [], ...over };
}

describe("making equipment", () => {
	let many = (level: number, luck = 1) =>
		Array.from({ length: 4000 }, (_, i) =>
			makeEquipment(createRandom(9).derive(`${level}-${i}`), `${i}`, { level, luck }),
		);

	test("every piece is of a material it can have, with the properties of its rarity", () => {
		for (let item of [...many(1), ...many(30, 3)]) {
			let { from, to } = RARITY[item.rarity].properties;
			if (isDurable(item)) expect(materialsOf(item)).toContain(item.material);
			expect(item.properties.length).toBeGreaterThanOrEqual(from);
			expect(item.properties.length).toBeLessThanOrEqual(to);
			expect(new Set(item.properties.map(({ effect }) => effect)).size).toBe(
				item.properties.length,
			);
			expect(item.unique !== null).toBe(item.rarity === "legendary" || item.rarity === "mythic");
			if (item.type === "accessory") expect(item.rarity).not.toBe("common");
		}
	});

	test("every kind of weapon is as likely, and those added later take their part from all the others", () => {
		let draws = 6600;
		let first = WEAPON_KINDS.slice(0, 10);
		let counts = new Map<string, number>();
		for (let seed = 0; seed < draws; seed++) {
			let weapon = pickWeapon(createRandom(seed));
			let once = createRandom(seed).pick(first);
			expect([once, ...WEAPON_KINDS.slice(10)]).toContain(weapon);
			counts.set(weapon, (counts.get(weapon) ?? 0) + 1);
		}
		let share = draws / WEAPON_KINDS.length;
		for (let kind of WEAPON_KINDS) {
			expect(counts.get(kind)! / share, kind).toBeGreaterThan(0.85);
			expect(counts.get(kind)! / share, kind).toBeLessThan(1.15);
		}
	});

	describe("with a name", () => {
		/** How many pieces each count makes. */
		let pieces = 5000;
		/** How often each name comes out, by making many pieces from the same streams. */
		let namesOf = (making: Omit<Making, "level">) => {
			let counts = new Map<UniqueId, number>();
			let random = createRandom(7).derive("names");
			for (let index = 0; index < pieces; index++) {
				let { unique } = makeEquipment(random, "named", { level: 60, ...making });
				if (unique !== null) counts.set(unique, (counts.get(unique) ?? 0) + 1);
			}
			return counts;
		};
		/** How many times each name of shields, or of the rest, came out on average. */
		let average = (counts: Map<UniqueId, number>, isShield: boolean) => {
			let some = [...counts].filter(([name]) => {
				return (UNIQUE_PIECES[name].type === "shield") === isShield;
			});
			return some.reduce((sum, [, count]) => sum + count, 0) / some.length;
		};

		test.each(["legendary", "mythic"] as const)(
			"a %s shield is less likely than another piece when any kind can come out",
			(rarity) => {
				let counts = namesOf({ least: rarity, most: rarity });
				expect(average(counts, true) / average(counts, false)).toBeCloseTo(SHIELD_NAMES, 1);
			},
		);

		test("every shield is as likely as the others when a shield was asked for", () => {
			let counts = namesOf({ least: "mythic", most: "mythic", shape: { type: "shield" } });
			expect(counts.size).toBe(7);
			for (let [name, count] of counts) {
				expect(Math.abs((count * 7) / pieces - 1), name).toBeLessThan(0.15);
			}
		});
	});

	test("a bow has the effects only its arrows can carry", () => {
		let found = new Set<string>();
		for (let i = 0; i < 2000; i++) {
			let making = { level: 20, luck: 3, shape: { type: "weapon", weapon: "bow" } } as const;
			let bow = makeEquipment(createRandom(9).derive(`bow-${i}`), `${i}`, making);
			for (let { effect } of bow.properties) found.add(effect);
		}

		expect([...found]).toEqual(
			expect.arrayContaining(["bounce", "multiply", "chase", "area", "mana"]),
		);
	});

	test("deeper floors give better metal and ranks, and names only from their first floor", () => {
		let share = (level: number, is: (item: Item) => boolean) =>
			many(level).filter(is).length / 4000;
		let isGood = (item: Item) => "rarity" in item && !["common", "uncommon"].includes(item.rarity);
		let isSteel = (item: Item) => "material" in item && item.material === "steel";

		expect(share(1, isSteel)).toBe(0);
		expect(share(20, isSteel)).toBeGreaterThan(share(6, isSteel));
		expect(share(20, isGood)).toBeGreaterThan(share(1, isGood));
		expect(share(5, (item) => "unique" in item && item.unique !== null)).toBe(0);
		expect(share(30, (item) => "unique" in item && item.unique !== null)).toBeGreaterThan(0);
	});

	/** The share of each option on a floor, from 0 to 1. */
	let sharesOf = <T extends string>(weights: [T, number][]) => {
		let all = weights.reduce((sum, [, weight]) => sum + weight, 0);
		return Object.fromEntries(weights.map(([one, weight]) => [one, weight / all])) as Record<
			T,
			number
		>;
	};

	test("the materials of the first floors go away, and the best ones take over", () => {
		let armor = (level: number) => sharesOf(materialWeights(ARMOR_MATERIALS, level));

		expect(armor(15).leather).toBeGreaterThan(0.35);
		expect(armor(39).leather).toBeGreaterThan(0);
		expect(armor(40).leather).toBe(0);
		expect(armor(59).iron).toBeGreaterThan(0);
		for (let level of [60, 80, 100, 300]) {
			expect(armor(level)).toMatchObject({ leather: 0, iron: 0 });
			expect(armor(level).orichalcum!).toBeGreaterThan(armor(level).steel!);
		}
		expect(armor(100).orichalcum).toBeGreaterThan(0.65);
	});

	test("light armor stays about as common at every depth, once leather gives way to orichalcum", () => {
		for (let level = 1; level <= 100; level++) {
			let { leather, orichalcum } = sharesOf(materialWeights(ARMOR_MATERIALS, level));
			expect(leather! + orichalcum!).toBeGreaterThan(0.3);
		}
	});

	test.each([...Object.entries(WEAPON_MATERIALS), ["shield", SHIELD_MATERIALS] as const])(
		"a %s can be found on every floor",
		(_, materials) => {
			for (let level = 1; level <= 300; level++) {
				let weights = materialWeights(materials, level).map(([, weight]) => weight);
				expect(Math.min(...weights)).toBeGreaterThanOrEqual(0);
				expect(Math.max(...weights)).toBeGreaterThan(0);
			}
		},
	);

	test("common pieces go away and uncommon ones get rare, and leave their place to rare and epic", () => {
		let on = (level: number) => sharesOf(rarityWeights({ level }));

		expect(on(15).common).toBeGreaterThan(0.6);
		expect(on(59).common).toBeGreaterThan(0);
		expect(on(60).common).toBe(0);
		expect(on(100).uncommon).toBeLessThan(0.06);
		expect(on(300).uncommon).toBe(0);
		expect(on(100).rare + on(100).epic).toBeGreaterThan(0.85);
	});

	test("what fades makes no legendary or mythic piece likelier, and depth stops doing so where they settle", () => {
		for (let level of [6, 30, LOOT.settles, 60, 100]) {
			let stepOn = (floor: number) => 1 + (floor - 1) * LOOT.luckier;
			let settled = stepOn(Math.min(level, LOOT.settles));
			let plain = RARITIES.map((rarity, index) => {
				let isNamed = rarity === "legendary" || rarity === "mythic";
				return RARITY[rarity].weight * (isNamed ? settled : stepOn(level)) ** index;
			});
			let all = plain.reduce((sum, weight) => sum + weight, 0);
			let { legendary, mythic } = sharesOf(rarityWeights({ level }));
			expect(legendary).toBeCloseTo(plain[4]! / all);
			expect(mythic).toBeCloseTo(plain[5]! / all);
		}
	});

	test("whoever may only have weak pieces still has some, the best of them", () => {
		let shares = (most: Rarity) => sharesOf(rarityWeights({ level: 100, most }));

		expect(shares("common")).toEqual({ common: 1 });
		expect(shares("uncommon").uncommon).toBeCloseTo(1);
		expect(shares("rare").rare).toBeGreaterThan(0.9);
	});

	test("what a playthrough finds never changes its floors", () => {
		let before = createFloor(3, { floor: 2, day: 1 });
		let game = below();
		for (let i = 0; i < 20; i++)
			game.strikeFoe(createFoe(1, "bat", { x: 9, y: 9 }), { power: 9, direction: { x: 0, y: 1 } });

		expect(game.progress.made).toBeGreaterThan(0);
		expect(createFloor(3, { floor: 2, day: 1 })).toEqual(before);
	});
});

describe("on the floor", () => {
	test("a rare foe leaves a larger crystal and nothing of its body", () => {
		let crystalOf = (rare: boolean) => {
			let foe = { ...dummy(1, { x: 160, y: 100 }), rare };
			let game = below(readyProgress(), [foe]);
			game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 } });
			expect(game.room.fixtures.filter(({ item }) => item !== undefined)).toEqual([]);
			return game.room.crystals.reduce((sum, { size }) => sum + size, 0);
		};
		expect(crystalOf(true)).toBeGreaterThan(crystalOf(false));
	});

	test("armed foes leave what they fight with, and bats nothing", () => {
		let found = new Map<string, Set<string>>();
		for (let species of ["archer", "bat", "guard"] as const) {
			let game = below();
			for (let i = 0; i < 400; i++) {
				let foe = { ...dummy(1), species, strong: true };
				game.room.foes = [foe];
				game.strikeFoe(foe, { power: 9, direction: { x: 0, y: -1 } });
			}
			let kinds = game.room.fixtures.flatMap(({ item }) => {
				if (item === undefined) return [];
				return [item.type === "weapon" ? item.weapon : item.type];
			});
			found.set(species, new Set(kinds));
		}

		expect(found.get("archer")).toEqual(new Set(["bow"]));
		expect(found.get("bat")).toEqual(new Set());
		expect(found.get("guard")).toEqual(new Set(["shield", "short-sword"]));
	});

	test("a full bag leaves the item there, says so, and takes it once there is room", () => {
		let progress = readyProgress();
		progress.bag.items = Array.from({ length: BAGS.basic.slots }, (_, i) =>
			plainShield(`${i}`, "wood"),
		);
		let game = below(progress);
		let item = plainShield("one more", "iron");
		game.room.fixtures = [{ kind: "loot", x: 160, y: 130, item }];
		let events = [...hold(game, { dodge: true }, 0.02), ...hold(game, {}, 0.5)];

		expect(events.filter(({ kind }) => kind === "full")).toHaveLength(1);
		expect(game.room.fixtures).toHaveLength(1);
		game.progress.bag.items.pop();
		hold(game, { dodge: true }, 0.02);
		expect(game.progress.bag.items.at(-1)).toEqual(item);
	});

	test("a full pouch leaves crystals behind, small and large alike", () => {
		let game = below();
		game.shards = BAGS.basic.crystals - 1;
		game.carried = 500;
		game.room.crystals = [
			{ x: 160, y: 130, size: 3, time: 1 },
			{ x: 160, y: 130, size: 0, time: 1 },
		];
		hold(game, {}, 0.1);

		expect(game).toMatchObject({ carried: 520, shards: BAGS.basic.crystals });
		expect(game.room.crystals).toHaveLength(1);
	});

	test("an item let go stays at the character's feet until they pick it up again", () => {
		let progress = readyProgress();
		progress.bag.items = [plainShield("shield", "iron")];
		let game = below(progress);
		game.dropItem("shield");
		hold(game, {}, 0.3);
		expect(game.progress.bag.items).toEqual([]);
		hold(game, { move: { x: 1, y: 0 } }, 0.6);
		hold(game, { move: { x: -1, y: 0 } }, 0.6);
		expect(game.progress.bag.items).toEqual([]);
		hold(game, { dodge: true }, 0.02);

		expect(game.progress.bag.items.map(({ id }) => id)).toEqual(["shield"]);
	});
});

describe("chests", () => {
	/** The items on the floor of the room. */
	function lying(game: Game): Item[] {
		return game.room.fixtures.flatMap(({ item }) => item ?? []);
	}

	/** A trip with its character in the first room that has a chest, with nobody else there. */
	function besideChest() {
		for (let seed = 1; ; seed++) {
			let game = new Game(seed, { ...readyProgress(), deepest: 9, growth: growthAt(9) });
			game.travelTo(9);
			game.closeMeeting();
			let room = game.rooms.find(({ fixtures }) => fixtures.some(({ kind }) => kind === "chest"));
			if (room === undefined) continue;
			game.current = room.id;
			room.foes = [];
			return { game, chest: room.fixtures.find(({ kind }) => kind === "chest")! };
		}
	}

	test.each([
		["above", 0, 1],
		["below", 0, -1],
		["the left", 1, 0],
		["the right", -1, 0],
	])("stop whoever walks into them from %s, still within reach", (_, x, y) => {
		let { chest, game } = besideChest();
		Object.assign(game.hero, { x: chest.x - x * 20, y: chest.y - y * 20 });
		hold(game, { move: { x, y } }, 1);
		let along = (game.hero.x - chest.x) * x + (game.hero.y - chest.y) * y;

		expect(along).toBeLessThanOrEqual(-10);
		expect(game.nearby()).toBe(chest);
		hold(game, { dodge: true }, 0.02);
		expect(chest.isOpen).toBe(true);
		hold(game, { move: { x, y } }, 1);
		expect((game.hero.x - chest.x) * x + (game.hero.y - chest.y) * y).toBeLessThanOrEqual(-10);
	});

	test("open once a day, with coins", () => {
		let game = below();
		game.room.fixtures = [{ kind: "chest", x: 160, y: 118 }];
		let events = [...hold(game, { dodge: true }, 0.02), ...hold(game, {}, 0.1)];

		expect(events[0]!.kind).toBe("unlocked");
		expect(game.progress.coins).toBeGreaterThan(0);
		expect(game.progress.opened).toEqual(["1/0"]);
		expect(game.nearby()).toBeNull();
	});

	test("hold a piece or many more coins, which it tells", () => {
		let { coins, equipment } = DROPS.chest;
		let game = below();
		let pieces = 0;
		for (let i = 0; i < 300; i++) {
			Object.assign(game.hero, { x: 160, y: 130, facing: "up" });
			game.progress.opened = [];
			game.progress.coins = 0;
			game.room.fixtures = [{ kind: "chest", x: 160, y: 118 }];
			let events = [...hold(game, { dodge: true }, 0.02), ...hold(game, {}, 0.1)];
			let found = [...game.progress.bag.items.splice(0), ...lying(game)];
			let hasPiece = found.some((item) => "rarity" in item);
			let told = events.find(({ kind }) => kind === "unlocked")!.coins;

			expect(told).toBe(hasPiece ? undefined : game.progress.coins);
			expect(game.progress.coins).toBeGreaterThanOrEqual(
				coins.from * (hasPiece ? 1 : coins.without),
			);
			if (hasPiece) pieces++;
		}
		expect(pieces / 300).toBeCloseTo(equipment, 1);
	});

	test("on a deep floor hold only pieces of steel and orichalcum, none of them common", () => {
		let game = new Game(3, { ...readyProgress(), deepest: 61, growth: growthAt(61) });
		game.travelTo(61);
		expect(game.floor).toBe(61);
		game.closeMeeting();
		game.room.foes = [];
		game.progress.bag.items = [];
		let found: Item[] = [];
		for (let i = 0; i < 150; i++) {
			Object.assign(game.hero, { x: 160, y: 130, facing: "up" });
			game.progress.opened = [];
			game.room.fixtures = [{ kind: "chest", x: 160, y: 118 }];
			hold(game, { dodge: true }, 0.02);
			hold(game, {}, 0.1);
			found.push(...lying(game));
		}
		let pieces = found.filter((item) => "rarity" in item);
		let materials = new Set(pieces.filter(isDurable).map(({ material }) => material));

		expect(pieces.length).toBeGreaterThan(10);
		expect(materials).toEqual(new Set(["steel", "orichalcum"]));
		expect(pieces.map(({ rarity }) => rarity)).not.toContain("common");
	});

	test("wait in the same place of the same room every day, never at the entrance", () => {
		let placesOn = (floor: number, day: number) =>
			createFloor(3, { floor, day, world: readyProgress().world }).flatMap(({ fixtures, id }) =>
				fixtures.filter(({ kind }) => kind === "chest").map(({ x, y }) => ({ id, x, y })),
			);
		let count = 0;
		for (let floor = 1; floor <= 30; floor++) {
			let places = placesOn(floor, 1);
			count += places.length;
			expect(places.map(({ id }) => id)).not.toContain(0);
			for (let day of [2, 3, 9, 40]) expect(placesOn(floor, day), `${floor}`).toEqual(places);
		}
		expect(count).toBeGreaterThan(15);
	});
});

describe("the foes of further down", () => {
	test("the one who went before yields instead of falling, and nothing touches them after", () => {
		let foe = createSpecies(1, "forerunner", { x: 160, y: 112 });
		foe.life = 0.01;
		foe.armor = { protection: 0, condition: 0 };
		foe.action = { kind: "stagger", time: 0, length: 9, push: { x: 0, y: 0 } };
		let game = below(readyProgress(), [foe]);
		let hit = { power: 9, direction: { x: 0, y: -1 } };
		for (let i = 0; i < 9; i++) game.strikeFoe(foe, hit);
		let kinds = game.takeEvents().map(({ kind }) => kind);

		expect(kinds.filter((kind) => kind === "yielded")).toHaveLength(1);
		expect(kinds).not.toContain("fell");
		expect(game.room.foes).toEqual([foe]);
	});

	test("one that waits hidden stays so when the rest wake, until it is hit", () => {
		let hidden = createSpecies(1, "spider", { x: 60, y: 60 });
		hidden.mind!.hidden = true;
		let game = below(readyProgress(), [hidden, dummy(9)]);
		game.alert();
		expect(hidden.action.kind).toBe("idle");
	});

	test("poison takes a small share of a boss's life bar", () => {
		let boss = createSpecies(1, "minotaur", { x: 40, y: 60 });
		let plain = { ...dummy(3), poisoned: 1 };
		boss.poisoned = 1;
		let game = below(readyProgress(), [boss, plain]);
		hold(game, {}, 0.5);

		let lost = 1 - barOf(boss)!;
		expect(lost).toBeGreaterThan(0);
		expect(lost).toBeLessThan((3 - plain.life) / 3 / 2);
	});
});

describe("a bag left below", () => {
	test("holds the crystals, the coins and the items, but not what is worn nor the bag itself", () => {
		let progress = readyProgress();
		progress.coins = 90;
		progress.bag = { size: "good", items: [plainShield("shield", "iron"), createGems(2)] };
		let game = below(progress);
		Object.assign(game, { carried: 60, shards: 20 });
		fall(game);

		expect(progress.bags).toMatchObject([
			{ floor: 1, crystals: 60, count: 20, coins: 90, items: [{ id: "shield" }, { count: 2 }] },
		]);
		expect(progress).toMatchObject({ coins: 0, bag: { size: "good", items: [] } });
		expect(progress.gear.right).not.toBeNull();
	});

	test("comes back whole when there is room, and keeps what does not fit", () => {
		let shields = Array.from({ length: 4 }, (_, i) => plainShield(`lost-${i}`, "iron"));
		let progress = readyProgress();
		progress.bag.items = Array.from({ length: BAGS.basic.slots - 1 }, (_, i) =>
			plainShield(`${i}`, "wood"),
		);
		progress.bags = [lost({ crystals: 300, count: 100, coins: 70, items: shields })];
		let game = below(progress);
		game.shards = BAGS.basic.crystals - 50;
		game.room.fixtures = [{ kind: "bag", x: 160, y: 120 }];
		let events = [...hold(game, { dodge: true }, 0.02), ...hold(game, {}, 0.02)];

		expect(events.map(({ kind }) => kind)).toEqual(["bag", "full"]);
		expect(game.carried).toBe(150);
		expect(progress.coins).toBe(70);
		expect(progress.bags).toMatchObject([{ crystals: 150, count: 50, coins: 0 }]);
		expect(progress.bags[0]!.items).toHaveLength(3);
	});

	test("loses crystals first, then coins, then items, until it is gone", () => {
		let progress = readyProgress();
		let items = [plainShield("a", "iron"), plainShield("b", "iron"), createGems(3)];
		progress.bags = [lost({ crystals: 40, count: 20, coins: 100, items })];
		let stages: string[] = [];
		for (let day = 0; day < 60 && progress.bags.length > 0; day++) {
			let [{ coins, crystals, items: left }] = progress.bags as [DroppedBag];
			if (crystals > 0) expect([coins, left.length]).toEqual([100, 3]);
			else if (coins > 0) expect(left).toHaveLength(3);
			let stage = "items";
			if (coins > 0) stage = "coins";
			if (crystals > 0) stage = "crystals";
			if (stages.at(-1) !== stage) stages.push(stage);
			progress.day++;
			robBags(3, progress);
		}

		expect(stages).toEqual(["crystals", "coins", "items"]);
		expect(progress.bags).toEqual([]);
	});

	test("lasts longer the deeper it is", () => {
		let days = [1, 5, 12, 40].map((floor) => {
			let progress = readyProgress();
			progress.bags = [lost({ floor, crystals: 200, count: 100 })];
			let day = 0;
			while (progress.bags.length > 0) {
				day++;
				robBags(3, progress);
			}
			return day;
		});

		expect(days).toEqual([...days].sort((a, b) => a - b));
		expect(new Set(days).size).toBe(4);
		expect(keptOn(99)).toBe(BAG_LOSS.most);
	});

	test("some of its items turn up for sale, where the character can buy them back", () => {
		let sold = 0;
		for (let seed = 0; seed < 30; seed++) {
			let progress = { ...readyProgress(), coins: 5000 };
			let shield = plainShield("mine", "iron");
			progress.bags = [lost({ items: [shield] })];
			robBags(seed, progress);
			expect(progress.bags).toEqual([]);
			let offer = stockToday(seed, progress, "smith").find(({ isFound }) => isFound);
			if (offer === undefined) continue;
			sold++;
			expect(offer.item).toEqual(shield);
			expect(isSuccess(buyOffer(seed, progress, "smith", "mine"))).toBe(true);
			expect(progress.bag.items).toEqual([shield]);
			expect(stockToday(seed, progress, "smith").some(({ isFound }) => isFound)).toBe(false);
		}

		expect(sold).toBeGreaterThan(3);
		expect(sold).toBeLessThan(27);
	});
});

describe("the shops", () => {
	/** A playthrough seen in some way by the town. */
	function seen(reputation: number, coins = 0): Progress {
		return { ...readyProgress(), reputation, coins, deepest: 8 };
	}

	test("the smith of whoever has been deep shows steel and orichalcum alone, up to what the town trusts them with", () => {
		let ranks = { neutral: "uncommon", good: "rare", excellent: "epic" } as const;
		for (let [standing, best] of Object.entries(ranks)) {
			let progress = { ...seen(STANDINGS[standing as keyof typeof ranks]), deepest: 61 };
			for (let day = 1; day <= 30; day++) {
				for (let { item } of stockToday(3, { ...progress, day }, "smith")) {
					if (!isDurable(item)) continue;
					expect(["steel", "orichalcum"]).toContain(item.material);
					expect(item.rarity).not.toBe("common");
					expect(RARITIES.indexOf(item.rarity)).toBeLessThanOrEqual(RARITIES.indexOf(best));
				}
			}
		}
	});

	test("show a small stock that stays the same all day and changes the next", () => {
		let progress = seen(STANDINGS.neutral, 99_999);
		let today = stockToday(3, progress, "smith");
		expect(today).toHaveLength(STOCK.smith);
		expect(stockToday(3, progress, "smith")).toEqual(today);
		expect(isSuccess(buyOffer(3, progress, "smith", today[0]!.item.id))).toBe(true);
		expect(stockToday(3, progress, "smith")).toHaveLength(STOCK.smith - 1);
		expect(progress.coins).toBe(99_999 - today[0]!.price);
		progress.day++;

		expect(stockToday(3, progress, "smith").map(({ item }) => item.id)).not.toContain(
			today[1]!.item.id,
		);
		expect(stockToday(3, progress, "shop").every(({ item }) => trades("shop", item))).toBe(true);
		expect(stockToday(3, progress, "guild")).toEqual([]);
	});

	test("keep the better ranks for who is better seen", () => {
		let ranks = [0, STANDINGS.neutral, STANDINGS.good, STANDINGS.excellent].map((reputation) => {
			let found = new Set<string>();
			for (let day = 1; day <= 150; day++) {
				for (let { item } of stockToday(3, { ...seen(reputation), day }, "smith")) {
					if (item.type !== "grimoire") found.add(item.rarity);
				}
			}
			return found.size;
		});

		expect(ranks).toEqual([1, 2, 3, 4]);
	});

	test("pay from 25% to 35% of what a piece is worth to its best customer", () => {
		let shield = plainShield("shield", "iron");
		let whole = listPrice(shield) / 1.3;
		let shares = [0, STANDINGS.neutral, STANDINGS.good, STANDINGS.excellent].map(
			(reputation) => pricesOf(seen(reputation), shield).sell / whole,
		);

		expect(shares[0]).toBeCloseTo(0.25, 2);
		expect(shares[3]).toBeCloseTo(0.35, 2);
		expect(shares).toEqual([...shares].sort((a, b) => a - b));
		expect(pricesOf(seen(50), { ...shield, condition: 0.5 }).sell).toBeLessThan(
			pricesOf(seen(50), shield).sell * 0.51,
		);
	});

	test("nobody makes money by buying a piece and selling it back", () => {
		for (let reputation of [0, STANDINGS.neutral, STANDINGS.good, STANDINGS.excellent]) {
			for (let day = 1; day <= 30; day++) {
				let progress = { ...seen(reputation), day };
				for (let { item, price } of stockToday(3, progress, "smith")) {
					expect(pricesOf(progress, item).sell).toBeLessThan(price);
				}
			}
		}
	});

	test("the shop takes a grimoire, and the smith does not", () => {
		let progress = seen(STANDINGS.neutral);
		progress.bag.items = [{ type: "grimoire", id: "book", spell: "spark" }];
		expect(isFailure(sellItem(progress, "smith", "book"))).toBe(true);
		expect(isFailure(sellItem(progress, "shop", "book"))).toBe(false);

		expect(progress.coins).toBeGreaterThan(0);
		expect(progress.bag.items).toEqual([]);
	});

	test("the Guild sells each larger bag once, and what is inside stays", () => {
		let progress = seen(STANDINGS.neutral, 20_000);
		progress.bag.items = [createGems()];
		expect(nextBag(progress)).toBe("good");
		buyBag(progress, "good");
		expect(progress).toMatchObject({ coins: 20_000 - BAGS.good.price, bag: { size: "good" } });
		expect(isFailure(buyBag(progress, "good"))).toBe(true);
		buyBag(progress, "master");

		expect(progress.bag).toEqual({ size: "master", items: [createGems()] });
		expect(nextBag(progress)).toBeNull();
	});
});

describe("wear", () => {
	test("each piece of armor wears and breaks on its own", () => {
		let progress = readyProgress();
		progress.gear.head = { ...plainArmor("helmet", "iron", "head"), condition: 0.02 };
		progress.gear.feet = plainArmor("boots", "leather", "feet");
		let game = below(progress);
		game.strikeHero({ power: 1, direction: { x: 0, y: 1 } });

		expect(progress.gear.head).toBeNull();
		expect(progress.gear.body?.condition).toBeLessThan(1);
		expect(progress.gear.feet?.condition).toBeLessThan(1);
		expect(game.takeEvents()).toContainEqual(
			expect.objectContaining({ kind: "lost", item: expect.objectContaining({ id: "helmet" }) }),
		);
	});

	/** What a piece in the hand is like after a hit with it, at the end of its condition. */
	function hitWith(unique: UniqueId): Progress {
		let progress = { ...readyProgress(), coins: 99_999 };
		progress.gear = {
			...progress.gear,
			right: pieceNamed(unique) as Progress["gear"]["right"],
			left: null,
		};
		progress.gear.right!.condition = 0.0001;
		let game = below(progress, [dummy(9)]);
		game.strikeFoe(game.room.foes[0]!, { power: 1, direction: { x: 0, y: -1 } });
		return progress;
	}

	test.each(["mjolnir", "nail"] as const)(
		"%s neither wears nor has anything to mend, and is always as strong",
		(unique) => {
			let progress = hitWith(unique);
			expect(progress.gear.right).toMatchObject({ condition: 0.0001 });
			expect(powerOf(progress.gear.right!)).toBe(powerOf(pieceNamed(unique)));
			expect(isFailure(repair(progress, "right"))).toBe(true);
		},
	);

	test("a mythic piece is found whole", () => {
		let found = Array.from({ length: 6000 }, (_, i) =>
			makeEquipment(createRandom(9).derive(`whole-${i}`), `${i}`, { level: 90, luck: 9 }),
		).filter((piece) => piece.rarity === "mythic" && piece.type !== "accessory");
		expect(found.length).toBeGreaterThan(0);
		for (let piece of found) expect(piece).toMatchObject({ condition: 1 });
	});

	test("the smith mends a piece in the bag too", () => {
		let progress = { ...readyProgress(), coins: 1000 };
		progress.bag.items = [{ ...plainWeapon("spear", "iron", "spear"), condition: 0.2 }];
		repairItem(progress, "spear");

		expect(progress.bag.items).toMatchObject([{ condition: 1 }]);
		expect(progress.coins).toBeLessThan(1000);
		expect(isFailure(repairItem(progress, "spear"))).toBe(true);
	});
});

describe("what a foe's hit leaves on the character", () => {
	let blow = { power: 0.1, direction: { x: 0, y: 1 } };

	test("poison takes stamina, and never wounds", () => {
		let [plain, sick] = [below(), below()];
		plain.strikeHero(blow);
		sick.strikeHero({ ...blow, effects: { poison: 2 } });
		for (let game of [plain, sick]) {
			game.hero.stamina = 40;
			hold(game, {}, 1);
		}

		expect(sick.hero.stamina).toBeCloseTo(plain.hero.stamina - 16, 0);
		expect(sick.hero.wounds).toBe(plain.hero.wounds);
		hold(sick, {}, 1.1);
		expect(sick.hero.poisoned).toBe(0);
	});

	test("slowness holds the character back until it runs out", () => {
		let game = below();
		let whole = game.effects.speed;
		game.strikeHero({ ...blow, effects: { slow: 1 } });
		expect(game.effects.speed).toBeLessThan(whole * 0.6);
		hold(game, {}, 1.1);
		expect(game.effects.speed).toBe(whole);
	});

	test("fire wears the armor for as long as it burns", () => {
		let game = below();
		game.strikeHero({ ...blow, effects: { burn: 2 } });
		let before = game.hero.armor.condition;
		hold(game, {}, 1);
		let after = game.hero.armor.condition;

		expect(before - after).toBeCloseTo(0.06, 2);
		hold(game, {}, 3);
		expect(before - game.hero.armor.condition).toBeCloseTo(0.12, 2);
	});

	test("nothing is left by a hit that was dodged or blocked", () => {
		let effects = { burn: 2, slow: 2, poison: 2 };
		let [blocks, dodges] = [below(), below()];
		hold(blocks, { left: true }, 0.5);
		hold(dodges, { dodge: true }, 0.05);

		expect(blocks.strikeHero({ ...blow, effects })).toBe("blocked");
		expect(dodges.strikeHero({ ...blow, effects })).toBe("dodged");
		for (let { hero } of [blocks, dodges]) {
			expect(hero).toMatchObject({ burning: 0, slowed: 0, poisoned: 0 });
		}
	});
});

test("an attack given back is as strong as the weapon, and never weaker than the starting one", () => {
	let taken = (right: Progress["gear"]["right"]) => {
		let progress = readyProgress();
		progress.gear.right = right;
		let armor = { protection: 99, condition: 1 };
		let foe: Foe = { ...dummy(9), species: "wolf", armor };
		below(progress, [foe]).returnHit(foe, { x: 0, y: 1 });
		return 1 - foe.armor.condition;
	};
	let plain = taken(readyProgress().gear.right);

	expect(plain).toBeGreaterThan(0);
	expect(taken({ ...plainWeapon("a", "steel", "long-sword"), level: 40 })).toBeGreaterThan(plain);
	expect(taken(null)).toBe(plain);
});

describe("properties", () => {
	/** Lands one hit with a weapon and answers the game after it. */
	function hit(progress: Progress, foes: Foe[]): Game {
		let game = below(progress, foes);
		game.hero.stamina = 40;
		game.strikeFoe(foes[0]!, { power: 1, direction: { x: 0, y: -1 } });
		return game;
	}

	/** A character with a weapon with a name. */
	function wielding(unique: UniqueId): Progress {
		let progress = readyProgress();
		progress.gear = {
			...progress.gear,
			right: pieceNamed(unique) as Progress["gear"]["right"],
			left: null,
		};
		return progress;
	}

	test("of what is worn go with every hit, whatever the weapon", () => {
		let progress = readyProgress();
		progress.gear.accessory = {
			id: "ring",
			type: "accessory",
			shape: "ring",
			rarity: "rare",
			level: 1,
			unique: null,
			properties: [
				{ effect: "burn", amount: 2 },
				{ effect: "stamina", amount: 5 },
			],
		};
		let foe = dummy(9);
		let game = hit(progress, [foe]);

		expect(foe.burning).toBe(2);
		expect(game.hero.stamina).toBe(45);
	});

	test("an explosion reaches those around, and nobody further", () => {
		let foes = [dummy(9), dummy(9, { x: 185, y: 112 }), dummy(9, { x: 240, y: 112 })];
		hit(wielding("mjolnir"), foes);

		expect(foes.map(({ life }) => life < 9)).toEqual([true, true, false]);
	});

	test("Gram takes one more life, and Fenrir gives breath back with each foe down", () => {
		let foe = dummy(9);
		hit(wielding("gram"), [foe]);
		expect(foe.life).toBe(7);

		expect(hit(wielding("fenrir"), [dummy(9)]).hero.stamina).toBe(40);
		expect(hit(wielding("fenrir"), [dummy(1)]).hero.stamina).toBeGreaterThan(80);
	});

	test("Gungnir goes past a raised shield, which stops any other spear", () => {
		let guard = () => ({ ...createFoe(1, "guard", { x: 160, y: 112 }), life: 3 });
		let [plain, past] = [guard(), guard()];
		plain.action = { kind: "hunt", time: 0 };
		past.action = { kind: "hunt", time: 0 };
		let progress = readyProgress();
		progress.gear.right = plainWeapon("spear", "iron", "spear");
		hit(progress, [plain]);
		hit(wielding("gungnir"), [past]);

		expect(plain.shield).toBeLessThan(1);
		expect(past.shield).toBe(1);
	});

	test("the Aegis leaves everyone open after a parry, and Svalinn blocks for free", () => {
		let progress = readyProgress();
		progress.gear.left = pieceNamed("aegis") as Progress["gear"]["left"];
		let foes = [dummy(9), dummy(9, { x: 60, y: 90 })];
		let game = below(progress, foes);
		hold(game, { left: true }, 0.03);
		game.strikeHero({ power: 1, direction: { x: 0, y: 1 } });
		expect(foes.map(({ action }) => action.kind)).toEqual(["stagger", "stagger"]);

		progress.gear.left = pieceNamed("svalinn") as Progress["gear"]["left"];
		game = below(progress);
		hold(game, { left: true }, 0.5);
		let before = game.hero.stamina;
		expect(game.strikeHero({ power: 2, direction: { x: 0, y: 1 } })).toBe("blocked");
		expect(game.hero.stamina).toBe(before);
	});

	test("the Talaria roll for free", () => {
		let progress = readyProgress();
		progress.gear.feet = pieceNamed("talaria") as Progress["gear"]["feet"];
		let game = below(progress);
		hold(game, { dodge: true }, 0.1);

		expect(game.hero.stamina).toBe(100);
	});

	test("equipment made for deeper floors is stronger, armor included", () => {
		let kinds: WeaponKind[] = ["dagger", "hammer", "bow"];
		for (let kind of kinds) {
			let weapon = plainWeapon("a", "steel", kind);
			expect(powerOf({ ...weapon, level: 20 })).toBeGreaterThan(powerOf(weapon));
		}
		let { gear } = readyProgress();
		let before = protectionOf(gear).protection;
		gear.body!.level = 20;
		expect(protectionOf(gear).protection).toBeGreaterThan(before);
	});
});
