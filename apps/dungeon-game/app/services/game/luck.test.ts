/**
 * The luck of the character: how much their level and their pieces give, which pieces count on a floor, and
 * that it makes what is found better while a seed leaves everything else as it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { growthAt, readyProgress } from "../../test/game";

import type { Making } from "./loot";
import type { AccessoryItem, ArmorItem, Equipment, GameEvent, Progress } from "./types";

import { EFFECT_AMOUNTS, FIXED_STEP, LUCK } from "./balance";
import { commission } from "./economy/artisans";
import { accountWith, reasonOf } from "./economy/test-accounts";
import { Game, NO_CONTROLS } from "./engine";
import { plainArmor, plainWeapon, propertiesOnAnswer, startingGear } from "./gear";
import { improvementOf } from "./gems";
import { UNIQUE_PIECES } from "./items";
import { DEFAULT_LOOK } from "./look";
import { effectsFor, makeEquipment, movedTo, powersFor, propertyAt, rarityWeights } from "./loot";
import { chanceIn, fortuneIn, ownLuck } from "./luck";
import { stockToday } from "./market";
import { leaveItem } from "./pack";
import { readSave, SAVE_VERSION } from "./save";
import { RARITIES, UNIQUES } from "./types";

/** How much luck one piece gives. */
const EACH = EFFECT_AMOUNTS.luck;

/** A ring with luck. */
function luckyRing(id = "ring"): AccessoryItem {
	let made = { id, rarity: "uncommon", level: 1, unique: null } as const;
	return {
		...made,
		type: "accessory",
		shape: "ring",
		properties: [{ effect: "luck", amount: EACH }],
	};
}

/** A cap with luck, which goes on the head. */
function luckyCap(): ArmorItem {
	return { ...plainArmor("cap", "iron", "head"), properties: [{ effect: "luck", amount: EACH }] };
}

/** A character of level 9 on floor 9, with a lucky cap on unless a test says otherwise. */
function below({ hasCap = true, ...change }: Partial<Progress> & { hasCap?: boolean } = {}): Game {
	let gear = { ...startingGear(), ...(hasCap ? { head: luckyCap() } : {}) } as Progress["gear"];
	let game = new Game(3, { ...readyProgress(), deepest: 9, growth: growthAt(9), gear, ...change });
	game.travelTo(9);
	return game;
}

/** Lets some time go by, and answers what happened. */
function wait(game: Game, seconds = 0.1): GameEvent[] {
	for (let time = 0; time < seconds; time += FIXED_STEP) game.step(NO_CONTROLS);
	return game.takeEvents();
}

/** The luck the pieces of a character give right now. */
function lent(game: Game): number {
	return Number((fortuneIn(game) - ownLuck(9)).toFixed(6));
}

/** The piece a seed makes. */
function made(seed: number, making: Partial<Making> = {}): Equipment {
	let random = createRandom(seed).derive("piece");
	return makeEquipment(random, "piece", { level: 45, luck: 2, ...making });
}

/** A piece by its rarity and its effects, in one line. */
function inShort({ properties, rarity, type }: Equipment): string {
	return [rarity, type, ...properties.map(({ effect }) => effect)].join(" ");
}

/** What some seeds have always made, but for the two whose second property is now luck. */
const PINNED = [
	"rare focus slow explode",
	"rare weapon poison burn slow",
	"epic weapon pierce poison explode mana area",
	"rare focus push luck poison",
	"epic weapon stun luck push slow",
	"epic shield slow poison mana stun burn",
	"rare weapon poison stun",
	"uncommon weapon stun",
];

/** The names of every mythic piece, which leave none to find. */
const MYTHIC = UNIQUES.filter((unique) => UNIQUE_PIECES[unique].rarity === "mythic");

describe("the luck of a character", () => {
	test("grows with each level up to a limit", () => {
		expect(ownLuck(1)).toBe(LUCK.level);
		expect(ownLuck(2)).toBe(LUCK.level * 2);
		expect(ownLuck(8)).toBe(LUCK.most);
		expect(ownLuck(99)).toBe(LUCK.most);
	});

	test("adds that of every lucky piece worn", () => {
		expect(lent(below({ hasCap: false }))).toBe(0);
		expect(lent(below())).toBe(EACH);
		let game = below({ gear: { ...startingGear(), head: luckyCap(), accessory: luckyRing() } });
		expect(lent(game)).toBe(EACH * 2);
	});
});

describe("a lucky piece", () => {
	test("put on in the middle of a floor counts from the next one", () => {
		let game = below({ hasCap: false });
		game.progress.gear.head = luckyCap();
		wait(game);
		expect(lent(game)).toBe(0);

		game.travelTo(8);
		expect(lent(game)).toBe(EACH);
	});

	test("stops counting when it is taken off, and putting it back waits for the next floor", () => {
		let game = below();
		let { head } = game.progress.gear;
		game.progress.gear.head = null;
		expect(lent(game)).toBe(0);
		wait(game);
		game.progress.gear.head = head;
		wait(game);
		expect(lent(game)).toBe(0);

		game.travelTo(8);
		expect(lent(game)).toBe(EACH);
	});

	test("goes on counting after a save is loaded, and only if it did before", async () => {
		for (let hasCap of [true, false]) {
			let game = below({ hasCap });
			if (!hasCap) game.progress.gear.head = luckyCap();
			let { progress, seed } = game;
			let trip = structuredClone(game.describeTrip()!);
			let read = await readSave(
				JSON.stringify({ version: SAVE_VERSION, seed, look: DEFAULT_LOOK, progress, trip }),
			);
			if (!isSuccess(read)) throw read.error;
			let again = new Game(read.data.seed, read.data.progress, { trip: read.data.trip });
			wait(again);

			expect("lucky" in trip).toBe(hasCap);
			expect(lent(again)).toBe(hasCap ? EACH : 0);
		}
	});

	test("gives the same whatever its floor and however it was rolled", () => {
		for (let level of [1, 45, 998]) {
			for (let rolled of [0.8, 1, 1.2]) {
				expect(propertyAt("luck", level, rolled)).toEqual({ effect: "luck", amount: EACH });
			}
		}
		expect(movedTo(propertyAt("luck", 1, 1), 1, 89).amount).toBe(EACH);
	});

	test("gives nothing back to whoever hits the character", () => {
		let burning = {
			...luckyCap(),
			properties: [propertyAt("burn", 1, 1), propertyAt("luck", 1, 1)],
		};
		let gear = { ...startingGear(), head: burning } as Progress["gear"];
		expect(propertiesOnAnswer(gear).map(({ effect }) => effect)).toEqual(["burn"]);
	});
});

describe("what is found", () => {
	test("is of better rarities with more luck", () => {
		for (let level of [30, 60, 89]) {
			let shares = [0, 0.15, 0.39].map((fortune) => {
				let weights = rarityWeights({ level, fortune });
				let total = weights.reduce((sum, [, weight]) => sum + weight, 0);
				return weights
					.filter(([one]) => one === "legendary" || one === "mythic")
					.map(([, weight]) => weight / total);
			});
			for (let place of [0, 1]) {
				expect(shares[1]![place]).toBeGreaterThan(shares[0]![place]!);
				expect(shares[2]![place]).toBeGreaterThan(shares[1]![place]!);
			}
		}
	});

	test("is the same as ever for a seed without luck", () => {
		expect([1, 2, 3, 4, 5, 6, 7, 8].map((seed) => inShort(made(seed)))).toEqual(PINNED);
		for (let seed = 0; seed < 200; seed++) expect(made(seed, { fortune: 0 })).toEqual(made(seed));
	});

	test("only changes for a better one, which is marked", () => {
		let better = 0;
		for (let seed = 0; seed < 2000; seed++) {
			let [plain, lucky] = [made(seed), made(seed, { fortune: 0.39 })];
			expect(plain).not.toHaveProperty("isLucky");
			if (lucky.isLucky !== true) {
				expect(lucky).toEqual(plain);
				continue;
			}
			better++;
			expect(RARITIES.indexOf(lucky.rarity)).toBeGreaterThan(RARITIES.indexOf(plain.rarity));
		}
		expect(better).toBeGreaterThan(20);
		expect(better).toBeLessThan(1000);
	});

	test("never gets worse because the names of a better rarity ran out", () => {
		let taken = () => new Set(MYTHIC);
		for (let seed = 0; seed < 3000; seed++) {
			let making = { level: 89, luck: 6, taken };
			let [plain, lucky] = [made(seed, making), made(seed, { ...making, fortune: 0.39 })];
			let gained = RARITIES.indexOf(lucky.rarity) - RARITIES.indexOf(plain.rarity);
			expect(gained).toBeGreaterThanOrEqual(0);
		}
	});

	test("can have luck in any kind of piece, never twice and about as often as anything else", () => {
		let kinds = new Set<string>();
		let count = { lucky: 0, properties: 0 };
		for (let seed = 0; seed < 4000; seed++) {
			let { properties, type } = made(seed);
			let effects = properties.map(({ effect }) => effect);
			expect(new Set(effects).size).toBe(effects.length);
			count.properties += effects.length;
			if (!effects.includes("luck")) continue;
			count.lucky++;
			kinds.add(type);
		}
		expect([...kinds].sort()).toEqual(["accessory", "armor", "focus", "shield", "weapon"]);
		expect(count.lucky / count.properties).toBeGreaterThan(0.07);
		expect(count.lucky / count.properties).toBeLessThan(0.16);
	});

	test("in a chest takes the character's luck into account, and shows it once", () => {
		let told = 0;
		let game = below();
		for (let chest = 0; chest < 400; chest++) {
			game.progress.opened = [];
			game.progress.bag.items = [];
			game.room.foes = [];
			game.room.fixtures = [{ kind: "chest", x: 160, y: 118 }];
			Object.assign(game.hero, { x: 160, y: 130, facing: "up" });
			game.takeEvents();
			game.step({ ...NO_CONTROLS, dodge: true });
			let events = [...game.takeEvents(), ...wait(game)];
			told += events.filter(({ kind }) => kind === "lucky").length;
			for (let item of game.progress.bag.items) expect(item).not.toHaveProperty("isLucky");
		}
		expect(told).toBeGreaterThan(0);
	});

	test("shines on the floor until it is picked up, a loaded save included", async () => {
		let game = below();
		game.takeEvents();
		let piece = { ...plainWeapon("found", "steel", "long-sword"), isLucky: true };
		game.room.foes = [];
		game.room.fixtures = [];
		Object.assign(game.hero, { x: 160, y: 120 });
		leaveItem(game, piece, { x: 160, y: 60 });
		expect(game.takeEvents().map(({ kind }) => kind)).toContain("lucky");
		expect(JSON.stringify(game.describeTrip())).toContain('"isLucky":true');

		Object.assign(game.hero, { x: 160, y: 62 });
		wait(game, 0.1);
		game.step({ ...NO_CONTROLS, dodge: true });
		let found = game.progress.bag.items.find(({ id }) => id === "found");
		expect(found).toBeDefined();
		expect(found).not.toHaveProperty("isLucky");
	});

	test("knows the luck of whoever finds it", () => {
		expect(chanceIn(below()).fortune).toBeCloseTo(ownLuck(9) + EACH);
	});
});

describe("whoever makes or sells pieces", () => {
	test("shows the same stock however lucky the character is", () => {
		let [plain, lucky] = [below({ hasCap: false }), below()];
		for (let shop of ["smith", "shop"] as const) {
			expect(stockToday(3, lucky.progress, shop)).toEqual(stockToday(3, plain.progress, shop));
		}
	});

	test("cannot work luck into a commission, while gems and what is found can have it", () => {
		for (let shape of [
			{ type: "weapon", weapon: "bow" },
			{ type: "shield" },
			luckyRing(),
		] as const) {
			expect(powersFor(shape)).not.toContain("luck");
			expect(effectsFor(shape)).toEqual([...powersFor(shape), "luck"]);
		}
		let asked = {
			piece: { type: "weapon", weapon: "long-sword" },
			material: "steel",
			level: 1,
			properties: 1,
			chosen: ["luck"],
		} as const;
		let rich = accountWith({ coins: 1_000_000 });
		expect(reasonOf(commission(rich, { ...asked, chosen: [...asked.chosen] }, {}))).toBe("nothing");
	});

	test("offers luck with gems now and then, once in a piece", () => {
		let offered = 0;
		for (let seed = 0; seed < 300; seed++) {
			let blade = plainWeapon("blade", "iron", "long-sword");
			let choices = improvementOf(seed, readyProgress(), blade)!.choices;
			offered += choices.filter(({ effect }) => effect === "luck").length;
			let lucky = { ...blade, properties: [propertyAt("luck", 1, 1)] };
			let again = improvementOf(seed, readyProgress(), { ...lucky, rarity: "uncommon" })!;
			expect(again.choices.map(({ effect }) => effect)).not.toContain("luck");
		}
		expect(offered).toBeGreaterThan(20);
		expect(offered).toBeLessThan(120);
	});
});
