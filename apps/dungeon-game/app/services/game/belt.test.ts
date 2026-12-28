/**
 * The belt in play: what each potion gives, when it can be drunk, what interrupts it, which item comes
 * next, and what a save keeps of it, everything through the buttons.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { goDown, readyProgress } from "../../test/game";

import type { Belt, BeltItem, Controls, GameEvent, PotionKind } from "./types";

import {
	BELT,
	DRINK_TIME,
	FIXED_STEP,
	ITEM_PRICES,
	MANA_POTION,
	POTION_SHARE,
	STAMINA_COST,
	STAMINA_POTION,
} from "./balance";
import { tripEarnings } from "./economy/expedition";
import { Game, NO_CONTROLS } from "./engine";
import { DEFAULT_LOOK } from "./look";
import { readSave, SAVE_VERSION } from "./save";
import {
	beltPlaces,
	beltRoom,
	buyItem,
	itemPrice,
	needsAlms,
	potionWorth,
	sellPotion,
	takeAlms,
} from "./trade";

/** Every potion. */
const POTIONS = ["potion", "mana", "stamina"] as const satisfies ReadonlyArray<PotionKind>;

/** A full belt with some of everything. */
const FULL: Belt = { potions: 1, mana: 1, stamina: 2, stones: 1, selected: "potion" };

/** Where the belt counts each potion. */
const SLOT = { potion: "potions", mana: "mana", stamina: "stamina" } as const;

/** A character on an empty floor 1, with a belt. */
function below(belt: Partial<Belt> = {}, change: (game: Game) => void = () => undefined): Game {
	let game = new Game(3, { ...readyProgress(), belt: { ...FULL, ...belt } });
	change(game);
	goDown(game);
	for (let room of game.rooms) room.foes = [];
	Object.assign(game.hero, { x: 160, y: 120 });
	game.takeEvents();
	return game;
}

/** Runs the game for some seconds with the same buttons held, and answers what happened. */
function hold(game: Game, controls: Partial<Controls>, seconds: number): GameEvent[] {
	let steps = Math.round(seconds / FIXED_STEP);
	for (let step = 0; step < steps; step++) game.step({ ...NO_CONTROLS, ...controls });
	return game.takeEvents();
}

/** Presses a button once. */
function press(game: Game, button: "dodge" | "item" | "right" | "swap"): GameEvent[] {
	return [...hold(game, { [button]: true }, FIXED_STEP), ...hold(game, {}, FIXED_STEP)];
}

/** Leaves the character wounded and with little of everything, so any potion has something to do. */
function drain(game: Game): void {
	game.hero.wounds = 1;
	game.hero.stamina = 10;
	game.magic.mana = 0;
}

/** How many of a potion are left. */
function left({ progress: { belt } }: Game, potion: PotionKind): number {
	return potion === "potion" ? belt.potions : belt[potion];
}

describe("changing the item", () => {
	/** Every item chosen by pressing the button some times. */
	function chosen(game: Game, times: number): BeltItem[] {
		return Array.from({ length: times }, () => {
			press(game, "swap");
			return game.progress.belt.selected;
		});
	}

	test("goes through what is carried, always in the same order", () => {
		expect(chosen(below(), 5)).toEqual(["mana", "stamina", "stone", "potion", "mana"]);
	});

	test("leaves out what is not carried", () => {
		expect(chosen(below({ mana: 0 }), 3)).toEqual(["stamina", "stone", "potion"]);
		expect(chosen(below({ mana: 0, stamina: 0 }), 3)).toEqual(["stone", "potion", "stone"]);
	});

	test("stays where it is, in silence, with nothing else on the belt", () => {
		let game = below({ mana: 0, stamina: 0, stones: 0 });
		expect(press(game, "swap").map(({ kind }) => kind)).not.toContain("swapped");
		expect(game.progress.belt.selected).toBe("potion");
	});

	test.each(["mana", "stamina"] as const)(
		"the last %s gives the place to the healing one",
		(item) => {
			let game = below({ [item]: 2, selected: item }, drain);
			for (let count of [1, 0]) {
				drain(game);
				press(game, "item");
				hold(game, {}, DRINK_TIME[item] + 0.1);
				expect(game.progress.belt[item]).toBe(count);
				expect(game.progress.belt.selected).toBe(count === 0 ? "potion" : item);
			}
		},
	);
});

describe("drinking", () => {
	test("the mana potion gives back half of the full mana when it ends", () => {
		let game = below({ selected: "mana" });
		let full = game.magicStats.mana;
		game.magic.mana = 0;
		game.magic.fit({ ...game.magicStats, recovery: 0 });
		press(game, "item");
		let before = 0;
		while (game.hero.action.kind === "drink") {
			before = game.magic.mana;
			hold(game, {}, FIXED_STEP);
		}
		expect(before).toBeLessThan(full * 0.3);
		expect(game.magic.mana - before).toBeCloseTo(full * MANA_POTION.share, 0);
	});

	test("the mana potion never goes over the full bar, and waits while it is full", () => {
		let game = below({ selected: "mana" });
		press(game, "item");
		expect(game.hero.action.kind).toBe("free");
		expect(game.progress.belt.mana).toBe(FULL.mana);

		game.magic.mana = game.magicStats.mana - 5;
		press(game, "item");
		hold(game, {}, 1.1);
		expect(game.magic.mana).toBe(game.magicStats.mana);
		expect(game.progress.belt.mana).toBe(FULL.mana - 1);
	});

	test("the stamina potion fills the bar and has no action spend it for a while", () => {
		let game = below({ selected: "stamina" });
		/** What a roll costs now. */
		let rollCost = () => {
			let before = game.hero.stamina;
			press(game, "dodge");
			let cost = before - game.hero.stamina;
			hold(game, {}, 3);
			return cost;
		};
		let usual = rollCost();
		expect(usual).toBeCloseTo(STAMINA_COST.dodge * game.effects.cost * game.effects.rollCost);

		game.hero.stamina = 10;
		press(game, "item");
		hold(game, {}, DRINK_TIME.stamina);
		expect(game.hero.stamina).toBe(game.effects.stamina);
		expect(rollCost()).toBe(0);
		hold(game, { right: true, run: true }, 2);
		expect(game.hero.stamina).toBe(game.effects.stamina);

		hold(game, {}, STAMINA_POTION.lasts);
		expect(game.hero.tireless).toBe(0);
		expect(rollCost()).toBeCloseTo(usual);
	});

	test("the stamina potion can be drunk rested, and a second one starts the time again", () => {
		let game = below({ selected: "stamina" });
		press(game, "item");
		hold(game, {}, DRINK_TIME.stamina + 9);
		let cost = game.effects.cost;
		expect(game.hero.tireless).toBeCloseTo(STAMINA_POTION.lasts - 9, 0);

		press(game, "item");
		hold(game, {}, DRINK_TIME.stamina);
		expect(game.hero.tireless).toBeCloseTo(STAMINA_POTION.lasts, 0);
		expect(game.effects.cost).toBe(cost);
		expect(game.progress.belt.stamina).toBe(0);
	});

	test.each(POTIONS)("the time of the %s is its own, and says what was drunk", (potion) => {
		let game = below({ selected: potion });
		drain(game);
		press(game, "item");
		expect(hold(game, {}, DRINK_TIME[potion] - 0.1)).toEqual([]);
		expect(left(game, potion)).toBe(FULL[SLOT[potion]]);
		let [event] = hold(game, {}, 0.2);
		expect(event).toMatchObject({ kind: "drank", potion });
	});

	test.each(POTIONS)("a skill that drinks faster shortens the %s", (potion) => {
		let game = below({ selected: potion }, ({ progress }) => {
			progress.growth.skills = [{ level: 2, skill: "quick-sip", deed: "hurt" }];
		});
		drain(game);
		press(game, "item");
		hold(game, {}, DRINK_TIME[potion] * game.effects.drink + 0.05);
		expect(left(game, potion)).toBe(FULL[SLOT[potion]] - 1);
	});

	test.each(POTIONS)("a hit or a roll interrupts the %s without spending it", (potion) => {
		for (let how of ["hit", "roll"]) {
			let game = below({ selected: potion });
			drain(game);
			game.hero.stamina = 60;
			press(game, "item");
			hold(game, {}, 0.5);
			if (how === "hit") game.strikeHero({ power: 1, direction: { x: 1, y: 0 } });
			else press(game, "dodge");
			hold(game, {}, 2);
			expect(left(game, potion)).toBe(FULL[SLOT[potion]]);
			expect(game.hero.tireless ?? 0).toBe(0);
		}
	});

	test("what is being drunk stays the same when the item changes meanwhile", () => {
		let game = below({ selected: "mana" });
		drain(game);
		press(game, "item");
		press(game, "swap");
		hold(game, {}, 1.1);
		expect(game.progress.belt).toEqual({ ...FULL, mana: 0, selected: "stamina" });
		expect(game.hero.tireless ?? 0).toBe(0);
	});
});

describe("beyond the healing one", () => {
	test("each costs its own share of a trip, and never less than its least", () => {
		for (let potion of POTIONS) {
			expect(itemPrice(potion, readyProgress())).toBe(ITEM_PRICES[potion]);
			let deep = { ...readyProgress(), deepest: 60 };
			expect(itemPrice(potion, deep) / tripEarnings(60)).toBeCloseTo(POTION_SHARE[potion], 2);
		}
	});

	test("the church helps whoever has others and none to heal, while there is a free place", () => {
		let progress = { ...readyProgress(), belt: { ...FULL, potions: 0 } };
		expect(takeAlms(progress)).toBe(1);
		expect(progress.belt.potions).toBe(1);
		progress.belt = { ...FULL, potions: 0, mana: 2 };
		expect(needsAlms(progress)).toBe(false);
		expect(takeAlms(progress)).toBe(0);
		expect(isSuccess(sellPotion(progress, "mana"))).toBe(true);
		expect(needsAlms(progress)).toBe(true);
	});
});

describe("the places the potions share", () => {
	/** A character with coins for anything and nothing on the belt. */
	function buyer(selected: BeltItem = "potion") {
		let belt: Belt = { potions: 0, mana: 0, stamina: 0, stones: 0, selected };
		return { ...readyProgress(), coins: 1000, belt };
	}

	test.each(POTIONS)(
		"four of the %s fill the belt for the others, and not for the stone",
		(kind) => {
			let progress = buyer();
			for (let bought = 0; bought < BELT.potions; bought++)
				expect(isSuccess(buyItem(progress, kind))).toBe(true);
			expect(progress.belt[SLOT[kind]]).toBe(BELT.potions);
			for (let other of POTIONS) expect(isSuccess(buyItem(progress, other))).toBe(false);
			expect(progress.coins).toBe(1000 - BELT.potions * itemPrice(kind, progress));
			expect(isSuccess(buyItem(progress, "stone"))).toBe(true);
		},
	);

	test("any mix takes one place for each", () => {
		let progress = buyer();
		for (let kind of ["potion", "stamina", "potion", "mana"] as const) buyItem(progress, kind);
		expect(progress.belt).toMatchObject({ potions: 2, mana: 1, stamina: 1 });
		expect(beltRoom(progress, "potion")).toBe(0);
	});

	test("Spare Loop adds one place, for any potion", () => {
		let progress = { ...readyProgress(), belt: { ...FULL } };
		progress.growth.skills = [{ level: 2, skill: "spare-loop", deed: "fought" }];
		for (let potion of POTIONS) expect(beltRoom(progress, potion)).toBe(1);
		progress.belt.mana++;
		for (let potion of POTIONS) expect(beltRoom(progress, potion)).toBe(0);
		expect(beltRoom(progress, "stone")).toBe(0);
	});

	test("selling one frees its place, for less than it costs with any name", () => {
		for (let reputation of [0, 50, 100]) {
			let progress = { ...buyer(), reputation, belt: { ...FULL } };
			for (let kind of POTIONS) {
				let { coins } = progress;
				expect(potionWorth(kind, progress)).toBeLessThan(itemPrice(kind, progress));
				expect(isSuccess(sellPotion(progress, kind))).toBe(true);
				expect(progress.coins).toBe(coins + potionWorth(kind, progress));
			}
			expect(beltRoom(progress, "potion")).toBe(3);
			expect(isSuccess(sellPotion(progress, "mana"))).toBe(false);
		}
	});

	test("buying chooses the potion when the belt has none of what was chosen", () => {
		let progress = buyer();
		buyItem(progress, "stone");
		expect(progress.belt.selected).toBe("potion");
		buyItem(progress, "mana");
		expect(progress.belt.selected).toBe("mana");
		buyItem(progress, "potion");
		expect(progress.belt.selected).toBe("mana");
	});

	test("four of a kind are one press away from the next", () => {
		let game = below({ potions: 4, mana: 0, stamina: 0 });
		press(game, "swap");
		expect(game.progress.belt.selected).toBe("stone");
	});
});

describe("the save", () => {
	/** Writes a playthrough and reads it back, with a change to what was written. */
	async function reopen(game: Game, change: (saved: any) => void = () => undefined): Promise<Game> {
		let { progress } = game;
		let trip = game.describeTrip();
		let saved = JSON.parse(
			JSON.stringify({ version: SAVE_VERSION, seed: 3, look: DEFAULT_LOOK, progress, trip }),
		);
		change(saved);
		let read = await readSave(JSON.stringify(saved));
		if (!isSuccess(read)) throw read.error;
		return new Game(read.data.seed, read.data.progress, { trip: read.data.trip });
	}

	test("from before these potions opens with none of them", async () => {
		let game = await reopen(below({ mana: 0, stamina: 0 }), ({ progress }) => {
			delete progress.belt.mana;
			delete progress.belt.stamina;
		});
		expect(game.progress.belt).toEqual({ ...FULL, mana: 0, stamina: 0 });
	});

	test.each([
		[4, []],
		[5, ["spare-loop"]],
	] as const)(
		"from before the places were shared keeps its %i healing ones",
		async (potions, skills) => {
			let game = await reopen(
				below({ potions, mana: 0, stamina: 0 }, ({ progress }) => {
					progress.growth.skills = skills.map((skill) => ({ level: 2, skill, deed: "fought" }));
				}),
				({ progress }) => {
					delete progress.belt.mana;
					delete progress.belt.stamina;
				},
			);
			expect(game.progress.belt).toEqual({ ...FULL, potions, mana: 0, stamina: 0 });
			expect(beltPlaces(game.progress, "potion")).toBe(potions);
			expect(beltRoom(game.progress, "mana")).toBe(0);
		},
	);

	test("keeps what the belt carries, and the seconds left of a stamina potion", async () => {
		let before = below({ selected: "stamina" });
		press(before, "item");
		hold(before, {}, DRINK_TIME.stamina + 5);
		let after = await reopen(before);
		expect(after.place).toBe("floor");
		expect(after.progress.belt).toEqual(before.progress.belt);
		expect(after.hero.tireless).toBe(before.hero.tireless);
		expect(after.effects.cost).toBe(before.effects.cost);
	});
});
