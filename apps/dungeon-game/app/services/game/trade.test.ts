/**
 * Money and gear: what each trade charges and refuses, the interiors and their counters, pieces that
 * wear and break in a fight, the belt and the return stone, and a playthrough that never gets stuck
 * however badly it goes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { goDown, goHome, PLACE, readyProgress } from "../../test/game";

import type { Dye } from "./look";
import type { Controls, Durable, GameEvent, GearKind, Progress, TradeId, Vector } from "./types";

import {
	BELT,
	CAMP,
	FIXED_STEP,
	ITEM_PRICES,
	POTION_SHARE,
	STANDINGS,
	STONE,
	USED,
	WEAR,
	WORN_FROM,
	WOUNDS,
} from "./balance";
import { tripEarnings } from "./economy/expedition";
import { Game, NO_CONTROLS } from "./engine";
import { createFoe, createInterior, createKeeper, isSolid } from "./floor";
import { GEAR_KINDS, isHeavy, MATERIALS, otherHand, plainArmor, startingGear } from "./gear";
import { HANDS } from "./items";
import { DEFAULT_LOOK } from "./look";
import { wayTo } from "./movement";
import { readSave, SAVE_VERSION } from "./save";
import { HOME_SPOT } from "./start";
import {
	buyGear,
	buyItem,
	crystalsWorth,
	gearPrice,
	itemPrice,
	madeToOrder,
	paint,
	paintPrice,
	repair,
	repairPrice,
	sellCrystals,
	takeUsed,
	TradeError,
	tradeInValue,
} from "./trade";

/** The buildings with a counter. */
const TRADES = ["guild", "smith", "shop"] as const satisfies ReadonlyArray<TradeId>;

/** A piece the smith makes, as worn as told. */
function made<K extends GearKind>(kind: K, material: Durable["material"], condition = 1) {
	return { ...madeToOrder("made", kind, material), condition };
}

/** Runs the game for some seconds with the same buttons held, and answers what happened. */
function hold(game: Game, controls: Partial<Controls>, seconds: number): GameEvent[] {
	for (let time = 0; time < seconds; time += FIXED_STEP) game.step({ ...NO_CONTROLS, ...controls });
	return game.takeEvents();
}

/** Presses a button once, and answers the kinds of everything that happened. */
function press(game: Game, button: "right" | "dodge" | "item" | "swap"): GameEvent["kind"][] {
	let events = [...hold(game, { [button]: true }, 0.01), ...hold(game, {}, 0.01)];
	return events.map((event) => event.kind);
}

/** Walks to a point, around whatever stands between. */
function walkTo(game: Game, to: Vector): void {
	for (let i = 0; i < 600 && Math.hypot(to.x - game.hero.x, to.y - game.hero.y) > 3; i++) {
		game.step({ ...NO_CONTROLS, move: wayTo(game.room, game.hero, to) });
	}
	expect(Math.hypot(to.x - game.hero.x, to.y - game.hero.y)).toBeLessThanOrEqual(3);
	hold(game, {}, 0.02);
}

/** A playthrough that has just woken up at home. */
function open(progress = readyProgress(), seed = 3): Game {
	return new Game(seed, progress);
}

/** A playthrough on an empty floor 1. */
function below(progress = readyProgress()): Game {
	let game = open(progress);
	goDown(game);
	for (let room of game.rooms) room.foes = [];
	Object.assign(game.hero, { x: 160, y: 120 });
	game.takeEvents();
	return game;
}

/** Walks the character out to the street and into a building. */
function enter(game: Game, building: TradeId): GameEvent["kind"][] {
	game.people = [];
	if (game.place === "home") {
		Object.assign(game.hero, { x: 160, y: 150 });
		press(game, "dodge");
	}
	if (game.place === "interior") {
		Object.assign(
			game.hero,
			game.room.fixtures.find(({ kind }) => kind === "door"),
		);
		press(game, "dodge");
	}
	game.people = [];
	let door = game.room.fixtures.find((one) => one.building === building)!;
	Object.assign(game.hero, { x: door.x, y: door.y + 11 });
	return press(game, "dodge");
}

/** Wounds the character until they fall, and waits for the rescue. */
function fall(game: Game): void {
	for (let i = 0; i < WOUNDS + 20 && game.hero.action.kind !== "fallen"; i++) {
		game.hero.safe = 0;
		game.strikeHero({ power: 99, direction: { x: 1, y: 0 } });
	}
	hold(game, {}, 2.5);
	expect(game.building).toBe("church");
}

/** Why a trade failed, checking that it changed nothing. */
function refusal(progress: Progress, trade: (progress: Progress) => Result<unknown, TradeError>) {
	let before = structuredClone(progress);
	let result = trade(progress);
	expect(progress).toEqual(before);
	return isFailure(result) ? result.error.reason : null;
}

describe("the three buildings", () => {
	test.each(TRADES)("the %s has a counter, a keeper and a door back to its own street", (id) => {
		let game = open();
		expect(enter(game, id)).toContain("door");
		expect(game).toMatchObject({ place: "interior", building: id });
		if (id !== "guild") expect(game.people).toEqual([]);
		expect(game.keeper).toMatchObject({ id: `keeper-${id}` });

		walkTo(game, { x: game.keeper!.x, y: 122 });
		hold(game, { move: { x: 0, y: -1 } }, 1);
		expect(game.nearby()).toMatchObject({ kind: "counter", building: id });
		expect(game.hero.y).toBeGreaterThan(game.keeper!.y);
		expect(press(game, "dodge")).toContain("counter");
		expect(game.trading).toBe(id);

		let { time } = game.progress;
		let { y } = game.hero;
		hold(game, { move: { x: 0, y: 1 } }, 2);
		expect(game.progress.time).toBe(time);
		expect(game.hero.y).toBe(y);

		game.closeTrade();
		expect(game.trading).toBeNull();
		walkTo(game, { x: 160, y: 150 });
		expect(game.nearby()).toMatchObject({ kind: "door", building: id });
		expect(press(game, "dodge")).toContain("door");
		expect(game).toMatchObject({ place: "town", building: null, keeper: null });
		expect(game.nearby()).toMatchObject({ building: id });
	});

	test.each(TRADES)("nobody gets behind the counter of the %s, or out through its walls", (id) => {
		let room = createInterior(id);
		let free = new Set(["10,8"]);
		for (let place of free) {
			let [x, y] = place.split(",").map(Number) as [number, number];
			for (let [a, b] of [
				[x + 1, y],
				[x - 1, y],
				[x, y + 1],
				[x, y - 1],
			] as const) {
				if (!isSolid(room, a * 16 + 8, b * 16 + 8)) free.add(`${a},${b}`);
			}
		}
		let count = room.tiles.join("").match(/\./g)!.length;

		expect(free.size).toBe(count);
		let keeper = createKeeper(id);
		for (let y = keeper.y - 8; y < 112; y += 4) {
			for (let x = keeper.x - 24; x <= keeper.x + 24; x += 8) {
				expect(isSolid(room, x, y), `${x},${y}`).toBe(true);
			}
		}
	});

	test("the weapon and the potions stay away inside", () => {
		let game = open();
		enter(game, "shop");
		game.hero.wounds = 1;
		expect(press(game, "right")).not.toContain("swing");
		press(game, "item");

		expect(game.hero.action.kind).toBe("free");
	});

	test.each(["house-1", "inn"] as const)("the %s stays closed", (building) => {
		let game = open();
		enter(game, "guild");
		Object.assign(game.hero, { x: 160, y: 150 });
		press(game, "dodge");
		game.people = [];
		let door = game.room.fixtures.find((one) => one.building === building)!;
		Object.assign(game.hero, { x: door.x, y: door.y + 11 });

		expect(press(game, "dodge")).toEqual(["closed"]);
		expect(game.place).toBe("town");
	});
});

describe("doors and beds", () => {
	test("says which doors open: the home, the church and the buildings that trade", () => {
		let game = open();

		expect((["home", "church", ...TRADES] as const).map((id) => game.opens(id))).not.toContain(
			false,
		);
		expect((["house-1", "inn"] as const).map((id) => game.opens(id))).not.toContain(true);
	});

	test("sleeping heals, but leaves the gear and the potions for the smith and the shop", () => {
		let game = open();
		let { belt, gear } = game.progress;
		gear.right = null;
		gear.body!.condition = 0.3;
		belt.potions = 0;
		game.hero.wounds = 2;
		Object.assign(game.hero, HOME_SPOT.bed);
		expect(press(game, "dodge")).toContain("slept");

		expect(game.hero.wounds).toBe(0);
		expect(game.progress.gear).toMatchObject({ right: null, body: { condition: 0.3 } });
		expect(game.progress.belt.potions).toBe(0);
	});

	test("a rescue brings the gear back as the fall left it", () => {
		let progress = readyProgress();
		progress.gear.right!.condition = 0.4;
		progress.gear.left = null;
		let game = open(progress);
		goDown(game);
		fall(game);

		expect(progress.gear).toMatchObject({ right: { condition: 0.4 }, left: null });
		expect(progress.gear.body?.condition ?? 0).toBeLessThan(1);
		expect(progress.belt.potions).toBe(2);
	});
});

describe("the Guild", () => {
	test("buys every crystal at a fixed price, and nothing when there are none", () => {
		let progress = { ...readyProgress(), crystals: 7, coins: 5 };
		let worth = crystalsWorth(progress);
		let sold = sellCrystals(progress);

		expect(isSuccess(sold) && sold.data).toBe(worth);
		expect(worth).toBe(7 * crystalsWorth({ ...progress, crystals: 1 }));
		expect(progress).toMatchObject({ crystals: 0, coins: 5 + worth });
		expect(refusal(progress, sellCrystals)).toBe("nothing");
	});
});

describe("the smith", () => {
	test("mends one piece for its price, and only that one", () => {
		let progress = { ...readyProgress(), coins: 1000 };
		for (let kind of GEAR_KINDS) (progress.gear[PLACE[kind].slot] as Durable).condition = 0.5;
		let price = repairPrice(progress, "body");
		repair(progress, "body");

		expect(price).toBeGreaterThan(0);
		expect(progress.coins).toBe(1000 - price);
		let { body, left, right } = progress.gear;
		expect([right, body, left].map((piece) => piece!.condition)).toEqual([0.5, 1, 0.5]);
		expect(refusal(progress, (it) => repair(it, "body"))).toBe("whole");
	});

	test("mends all together for the sum of the pieces, or nothing at all", () => {
		let progress = { ...readyProgress(), coins: 1000 };
		progress.gear.right!.condition = 0.2;
		progress.gear.body = null;
		progress.gear.left!.condition = 0.7;
		let price = repairPrice(progress, "all");
		expect(price).toBe(repairPrice(progress, "right") + repairPrice(progress, "left"));
		expect(refusal({ ...progress, coins: price - 1 }, (it) => repair(it, "all"))).toBe("no-coins");
		repair(progress, "all");

		expect(progress).toMatchObject({ coins: 1000 - price, gear: { body: null } });
		expect(refusal(progress, (it) => repair(it, "all"))).toBe("whole");
		expect(refusal(progress, (it) => repair(it, "body"))).toBe("nothing");
		progress.gear = { ...startingGear(), right: null, body: null, left: null };
		expect(refusal(progress, (it) => repair(it, "all"))).toBe("nothing");
	});

	test("the least wear costs something, so a repair is never free", () => {
		let progress = readyProgress();
		progress.gear.left!.condition = 0.999;

		expect(repairPrice(progress, "left")).toBe(1);
		expect(refusal(progress, (it) => repair(it, "left"))).toBe("no-coins");
	});

	test("every better piece costs more to buy and to mend than the one before", () => {
		for (let kind of GEAR_KINDS) {
			let costs = MATERIALS[kind].map((material) => {
				let progress = readyProgress();
				progress.gear = { ...startingGear(), [PLACE[kind].slot]: null };
				let buy = gearPrice(progress, kind, material, PLACE[kind].hand);
				progress.gear = { ...startingGear(), [PLACE[kind].slot]: made(kind, material, 0.5) };
				return { buy, mend: repairPrice(progress, PLACE[kind].slot) };
			});
			for (let [index, cost] of costs.slice(1).entries()) {
				expect(cost.buy, kind).toBeGreaterThan(costs[index]!.buy);
				expect(cost.mend, kind).toBeGreaterThan(costs[index]!.mend);
			}
		}
	});

	test("takes the old piece's value off a new one, less the more it is worn", () => {
		let progress = { ...readyProgress(), coins: 100_000 };
		let whole = gearPrice(progress, "armor", "steel");
		progress.gear.body!.condition = 0.5;
		let price = gearPrice(progress, "armor", "steel");
		let value = tradeInValue(progress, "armor");
		progress.gear.body = null;
		expect(gearPrice(progress, "armor", "steel")).toBe(price + value);
		expect(price).toBeGreaterThan(whole);

		progress.gear.body = made("armor", "leather", 0.5);
		buyGear(progress, "armor", "steel");
		expect(progress.coins).toBe(100_000 - price);
		expect(progress.gear.body).toMatchObject({ material: "steel", condition: 1 });
		expect(refusal(progress, (it) => buyGear(it, "armor", "steel"))).toBe("owned");

		expect(gearPrice(progress, "armor", "leather")).toBe(0);
		buyGear(progress, "armor", "leather");
		expect(progress.coins).toBe(100_000 - price);
		expect(progress.gear.body).toMatchObject({ material: "leather", condition: 1 });
	});

	test("asks for the hand of a sword or a shield before taking anything", () => {
		let progress = { ...readyProgress(), coins: 100_000 };
		let before = structuredClone(progress);

		expect(refusal(progress, (it) => buyGear(it, "sword", "steel"))).toBe("hand");
		expect(refusal(progress, (it) => buyGear(it, "shield", "iron"))).toBe("hand");
		expect(progress).toEqual(before);
		Object.assign(progress.gear, { right: null, left: null });
		expect(refusal(progress, (it) => takeUsed(it, "sword"))).toBe("hand");
	});

	test("puts a piece in the hand chosen and takes in all that comes off for it", () => {
		for (let hand of HANDS) {
			let progress = { ...readyProgress(), coins: 100_000 };
			let other = otherHand(hand);
			Object.assign(progress.gear, {
				[hand]: made("sword", "iron"),
				[other]: made("shield", "wood"),
			});
			let value = tradeInValue(progress, "shield", hand);
			let price = gearPrice(progress, "shield", "iron", hand);
			buyGear(progress, "shield", "iron", hand);

			expect(progress.gear[hand]).toMatchObject({ type: "shield", material: "iron" });
			expect(progress.gear[other]).toBeNull();
			expect(value).toBe(
				tradeInValue({ ...progress, gear: { ...startingGear(), left: null } }, "sword", "right") +
					tradeInValue({ ...progress, gear: { ...startingGear(), right: null } }, "shield", "left"),
			);
			expect(progress.coins).toBe(100_000 - price);
		}
	});

	test("refuses a piece the character cannot pay", () => {
		let progress = { ...readyProgress(), reputation: STANDINGS.good };
		progress.coins = gearPrice(progress, "sword", "orichalcum", "right") - 1;

		expect(refusal(progress, (it) => buyGear(it, "sword", "orichalcum", "right"))).toBe("no-coins");
	});

	test.each(GEAR_KINDS)("gives a used %s to whoever lacks one, and to nobody else", (kind) => {
		let progress = readyProgress();
		(progress.gear[PLACE[kind].slot] as Durable).condition = 0.01;
		expect(refusal(progress, (it) => takeUsed(it, kind, PLACE[kind].hand))).toBe("owned");
		progress.gear[PLACE[kind].slot] = null;
		takeUsed(progress, kind, PLACE[kind].hand);

		expect(progress.gear[PLACE[kind].slot]).toMatchObject({
			material: MATERIALS[kind][0],
			condition: USED.condition,
		});
		expect(progress.coins).toBe(0);
	});

	test("paints the armor any other color, and takes the paint off", () => {
		let progress = { ...readyProgress(), coins: paintPrice(readyProgress()) * 2 };
		let coat = (color: Dye | null) => (it: Progress) => paint(it, DEFAULT_LOOK, color);
		expect(refusal(progress, coat(DEFAULT_LOOK.paint))).toBe("owned");
		let red = paint(progress, DEFAULT_LOOK, "red");
		expect(isSuccess(red) && red.data).toEqual({ ...DEFAULT_LOOK, paint: "red" });
		let bare = paint(progress, DEFAULT_LOOK, null);
		expect(isSuccess(bare) && bare.data.paint).toBeNull();

		expect(progress.coins).toBe(0);
		expect(refusal(progress, coat("red"))).toBe("no-coins");
		progress.gear.body = null;
		expect(refusal(progress, coat("red"))).toBe("nothing");
	});
});

describe("the shop", () => {
	test.each([
		["potion", "potions", BELT.potions],
		["mana", "mana", BELT.potions],
		["stamina", "stamina", BELT.potions],
		["stone", "stones", BELT.stones],
	] as const)("sells each %s until the belt is full", (item, slot, most) => {
		let progress = { ...readyProgress(), coins: 1000 };
		Object.assign(progress.belt, { potions: 0, stones: 0 });
		for (let i = 0; i < most; i++) buyItem(progress, item);

		expect(progress.belt[slot]).toBe(most);
		expect(progress.coins).toBe(1000 - most * itemPrice(item, progress));
		expect(refusal(progress, (it) => buyItem(it, item))).toBe("full");
		progress.belt[slot] = 0;
		progress.coins = itemPrice(item, progress) - 1;
		expect(refusal(progress, (it) => buyItem(it, item))).toBe("no-coins");
	});
});

describe("the price of a potion", () => {
	/** What a potion costs with a deepest floor, and the one the day began with. */
	function priceAt(deepest: number, depth?: number): number {
		let progress = readyProgress();
		return itemPrice("potion", { ...progress, deepest, jobs: { ...progress.jobs, depth } });
	}

	test("starts at its least and follows what a trip earns", () => {
		expect(priceAt(1)).toBe(ITEM_PRICES.potion);
		for (let floor of [10, 30, 60]) {
			expect(priceAt(floor) / tripEarnings(floor)).toBeCloseTo(POTION_SHARE.potion, 2);
		}
	});

	test("waits for the next day after a new floor", () => {
		expect(priceAt(10, 1)).toBe(ITEM_PRICES.potion);
		expect(priceAt(10, 10)).toBe(priceAt(10));
	});
});

describe("gear in a fight", () => {
	/** A foe that takes any number of hits. */
	function dummy() {
		let foe = createFoe(1, "bat", { x: 160, y: 104 });
		return { ...foe, life: 999, action: { kind: "rest", time: 0, length: 999 } as const };
	}

	/** Strikes a foe once and answers the events. */
	function strike(game: Game): GameEvent[] {
		game.strikeFoe(dummy(), { power: 1, direction: { x: 0, y: -1 } });
		return game.takeEvents();
	}

	test("the sword wears with each hit that connects, warns once and breaks for good", () => {
		let game = below();
		press(game, "right");
		expect(game.progress.gear.right!.condition).toBe(1);
		strike(game);
		expect(game.progress.gear.right!.condition).toBeCloseTo(1 - WEAR.sword);

		game.progress.gear.right!.condition = WORN_FROM + WEAR.sword / 2;
		expect(strike(game)).toContainEqual(expect.objectContaining({ kind: "worn", piece: "sword" }));
		expect(strike(game).map(({ kind }) => kind)).not.toContain("worn");
		game.progress.gear.right!.condition = WEAR.sword / 2;
		expect(strike(game)).toContainEqual(expect.objectContaining({ kind: "lost", piece: "sword" }));
		expect(game.progress.gear.right).toBeNull();
		expect(strike(game).map(({ kind }) => kind)).not.toContain("lost");
	});

	test("each better sword hits harder and lasts longer, and fists hit least", () => {
		let results = [null, ...MATERIALS.sword].map((material) => {
			let game = below();
			game.progress.gear.right = material === null ? null : made("sword", material);
			let powers: number[] = [];
			game.strikeFoe = (_, { power }) => void powers.push(power);
			game.room.foes = [dummy()];
			game.hero.facing = "up";
			hold(game, { right: true }, 0.2);
			return powers[0]!;
		});

		expect(results).toEqual([...results].sort((a, b) => a - b));
		expect(new Set(results).size).toBe(4);
		expect(results[1]).toBe(1);
	});

	test.each([
		["iron", 2],
		["steel", 2],
		["orichalcum", 1],
	] as const)("a strong foe without armor takes %s %i hits to fall", (material, hits) => {
		let game = below();
		game.progress.gear.right = made("sword", material);
		let foe = { ...dummy(), life: 2 };
		foe.armor = { ...foe.armor, condition: 0 };
		game.room.foes = [foe];
		let given = 0;
		while (game.room.foes.length > 0 && given < 5) {
			game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 } });
			given++;
		}

		expect(given).toBe(hits);
	});

	test("armor that stops a hit wears more than armor the hit gets through", () => {
		let left = [2, 20].map((power) => {
			let game = below();
			game.strikeHero({ power, direction: { x: 1, y: 0 } });
			return (1 - game.progress.gear.body!.condition) / power;
		});

		expect(left[0]).toBeCloseTo(WEAR.armor);
		expect(left[1]).toBeCloseTo(WEAR.through);
	});

	test("armor and shield break and are lost, and the character fights on without them", () => {
		let game = below();
		game.progress.gear.body!.condition = 0.01;
		game.strikeHero({ power: 2, direction: { x: 1, y: 0 } });
		expect(game.takeEvents()).toContainEqual(
			expect.objectContaining({ kind: "lost", piece: "armor" }),
		);
		expect(game.hero.armor).toMatchObject({ protection: 0, condition: 0 });

		hold(game, {}, 1);
		game.progress.gear.left!.condition = 0.01;
		game.hero.facing = "up";
		hold(game, { left: true }, 0.4);
		game.strikeHero({ power: 2, direction: { x: 0, y: 1 } });
		expect(game.progress.gear.left).toBeNull();
		hold(game, { left: true }, 0.4);
		expect(game.hero).toMatchObject({ shield: 0, guard: null });
	});

	test("better armor stops harder hits, and a better shield blocks for less", () => {
		let stops = MATERIALS.armor.map((material) => {
			let game = below();
			game.progress.gear.body = made("armor", material);
			return game.hero.armor.protection;
		});
		expect(stops).toEqual([...stops].sort((a, b) => a - b));
		let spent = MATERIALS.shield.map((material) => {
			let game = below();
			game.progress.gear.left = made("shield", material);
			game.hero.facing = "up";
			hold(game, { left: true }, 0.4);
			game.strikeHero({ power: 3, direction: { x: 0, y: 1 } });
			return { stamina: 100 - game.hero.stamina, worn: 1 - game.hero.shield };
		});
		for (let i of [1, 2]) {
			expect(spent[i]!.stamina).toBeLessThan(spent[i - 1]!.stamina);
			expect(spent[i]!.worn).toBeLessThan(spent[i - 1]!.worn);
		}
	});

	test("heavy armor walks slower, rolls shorter and tires sooner than leather", () => {
		let [light, heavy] = (["leather", "iron"] as const).map((material) => {
			let run = (controls: Partial<Controls>, seconds: number) => {
				let game = below();
				game.progress.gear.body = made("armor", material);
				game.progress.gear.head = plainArmor("head", material, "head");
				game.hero.x = 80;
				hold(game, { move: { x: 1, y: 0 } }, 0);
				hold(game, { move: { x: 1, y: 0 }, ...controls }, seconds);
				return { distance: game.hero.x - 80, spent: 100 - game.hero.stamina };
			};
			return { walk: run({}, 0.3), roll: run({ dodge: true }, 0.27) };
		});
		expect([isHeavy("leather"), isHeavy("iron"), isHeavy("steel")]).toEqual([false, true, true]);
		expect(heavy!.walk.distance).toBeLessThan(light!.walk.distance);
		expect(heavy!.roll.distance).toBeLessThan(light!.roll.distance * 0.85);
		expect(heavy!.roll.spent).toBeGreaterThan(light!.roll.spent);
	});

	test("a camp mends armor and shield, but brings nothing back", () => {
		let game = below();
		game.progress.gear = { ...startingGear(), left: null };
		game.progress.gear.body!.condition = 0.1;
		game.room.fixtures = [{ kind: "campfire", x: 160, y: 120 }];
		press(game, "dodge");

		expect(game.progress.gear.body!.condition).toBeCloseTo(0.1 + CAMP.mended);
		expect(game.progress.gear.left).toBeNull();
	});
});

describe("the belt", () => {
	test("swap chooses the other item once for each press", () => {
		let game = below();
		game.progress.belt.stones = 1;
		expect(hold(game, { swap: true }, 0.5).map(({ kind }) => kind)).toEqual(["swapped"]);
		expect(game.progress.belt.selected).toBe("stone");
		hold(game, {}, 0.02);
		press(game, "swap");

		expect(game.progress.belt.selected).toBe("potion");
	});

	test("a potion is drunk only while it is the one chosen", () => {
		let game = below();
		game.hero.wounds = 1;
		game.progress.belt.selected = "stone";
		press(game, "item");
		expect(game.hero.action.kind).toBe("free");
		game.progress.belt.selected = "potion";
		press(game, "item");
		hold(game, {}, 1.6);

		expect(game.hero.wounds).toBe(0);
		expect(game.progress.belt.potions).toBe(BELT.start - 1);
	});

	/** A playthrough below with the stone chosen and crystals in the bag. */
	function withStone(): Game {
		let progress = readyProgress();
		progress.belt = { potions: 1, mana: 0, stamina: 0, stones: 1, selected: "stone" };
		let game = below(progress);
		game.carried = 9;
		return game;
	}

	test("the return stone takes three seconds, and leaves everything safe at the entrance", () => {
		let game = withStone();
		expect(press(game, "item")).toContain("recalling");
		let { x, y } = game.hero;
		hold(game, { move: { x: 1, y: 0 } }, STONE.time - 0.1);
		expect(game).toMatchObject({ place: "floor", hero: { x, y } });
		expect(hold(game, {}, 0.2).map(({ kind }) => kind)).toContain("recalled");

		expect(game).toMatchObject({ place: "town", carried: 0, progress: { crystals: 9 } });
		expect(game.progress.belt).toMatchObject({ potions: 1, stones: 0, selected: "potion" });
		expect(game.nearby()?.kind).toBe("dungeon");
		expect(game.hero.action.kind).toBe("free");
	});

	test.each(["a hit", "a roll"])("%s interrupts the stone without spending it", (how) => {
		let game = withStone();
		press(game, "item");
		hold(game, {}, 1);
		if (how === "a hit") game.strikeHero({ power: 1, direction: { x: 1, y: 0 } });
		else hold(game, { dodge: true }, 0.05);
		hold(game, {}, 4);

		expect(game.place).toBe("floor");
		expect(game.progress.belt.stones).toBe(1);
		expect(game.carried).toBe(9);
	});

	test("an interrupted stone says so, once", () => {
		let game = withStone();
		press(game, "item");
		game.strikeHero({ power: 1, direction: { x: 1, y: 0 } });
		let kinds = [...game.takeEvents(), ...hold(game, {}, 1)].map(({ kind }) => kind);

		expect(kinds.filter((kind) => kind === "interrupted")).toHaveLength(1);
	});

	test("the stone does nothing at home or in the town, or when there is none", () => {
		let progress = readyProgress();
		progress.belt = { potions: 0, mana: 0, stamina: 0, stones: 1, selected: "stone" };
		let game = open(progress);
		Object.assign(game.hero, { x: 200, y: 130 });
		expect(press(game, "item")).toEqual([]);
		enter(game, "guild");
		expect(press(game, "item")).toEqual([]);
		expect(progress.belt.stones).toBe(1);

		progress.belt.stones = 0;
		let empty = below(progress);
		expect(press(empty, "item")).toEqual([]);
	});
});

describe("between trips", () => {
	test("gear and potions stay as the trip left them, through the street and the bed", () => {
		let game = below();
		game.progress.gear.right!.condition = 0.4;
		game.progress.belt.potions = 1;
		let left = structuredClone(game.progress.gear);
		let stairs = game.room.fixtures.find(({ kind }) => kind === "stairs-up")!;
		Object.assign(game.hero, { x: stairs.x, y: stairs.y + 8 });
		press(game, "dodge");
		goHome(game);
		Object.assign(game.hero, HOME_SPOT.bed);
		press(game, "dodge");

		expect(game.progress).toMatchObject({ day: 2, gear: left, belt: { potions: 1 } });
	});

	test("whoever keeps falling with no coins can always go down again with every piece", () => {
		let game = open();
		let replaced = new Set<GearKind>();
		for (let trip = 0; trip < 40; trip++) {
			for (let kind of GEAR_KINDS)
				if (isSuccess(takeUsed(game.progress, kind, PLACE[kind].hand))) replaced.add(kind);
			expect(GEAR_KINDS.every((kind) => game.progress.gear[PLACE[kind].slot] !== null)).toBe(true);
			goDown(game);
			for (let i = 0; i < 40; i++) {
				game.strikeFoe(
					{ ...createFoe(1, "bat", { x: 0, y: 0 }), life: 9 },
					{ power: 1, direction: { x: 0, y: -1 } },
				);
			}
			fall(game);
		}

		expect(replaced).toEqual(new Set(["sword", "armor"]));
		expect(game.progress.coins).toBe(0);
		expect(enter(game, "smith")).toEqual(["door"]);
	});
});

describe("the save", () => {
	/** Reads back a playthrough as the page stores it. */
	async function stored(progress: object) {
		let save = { version: SAVE_VERSION, seed: 9, look: DEFAULT_LOOK, progress };
		return await readSave(JSON.stringify(save));
	}

	test("one from before money opens with whole gear, no coins, two potions and its crystals", async () => {
		let { belt: _, coins: __, gear: ___, ...old } = { ...readyProgress(), crystals: 55, day: 9 };
		let read = await stored(old);
		if (!isSuccess(read)) throw read.error;

		expect(read.data.progress).toEqual({ ...readyProgress(), crystals: 55, day: 9 });
		expect(read.data.progress.belt.potions).toBe(2);
		let game = open(read.data.progress);
		game.progress.gear.right!.condition = 0.5;
		expect(readyProgress().gear.right!.condition).toBe(1);
	});

	test("keeps coins, materials, wear, missing pieces and the belt", async () => {
		let progress = { ...readyProgress(), coins: 321 };
		progress.gear = {
			...startingGear(),
			right: made("sword", "orichalcum", 0.42),
			body: null,
			left: made("shield", "steel"),
		};
		progress.belt = { potions: 4, mana: 1, stamina: 2, stones: 1, selected: "stamina" };
		let read = await stored(progress);

		expect(isSuccess(read) && read.data.progress).toEqual(progress);
	});

	test("refuses a piece in a material it is never made of", async () => {
		let progress = readyProgress();
		let gear = { ...progress.gear, sword: { material: "wood", condition: 1 } };

		expect(isFailure(await stored({ ...progress, gear }))).toBe(true);
	});
});
