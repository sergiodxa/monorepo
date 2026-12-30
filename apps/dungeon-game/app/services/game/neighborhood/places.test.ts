/**
 * Whoever was helped below opens a place in an empty house some days later. The kitchen treats one wound a day
 * for some coins, and the barber's lets the character sit down as often as they like.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../engine";
import type { Request } from "../requests/state";
import type { HouseId, Progress } from "../types";

import { goHome, readyProgress } from "../../../test/game";
import { inStreets, press, talkTo } from "../../../test/streets";
import { NO_CONTROLS } from "../engine";
import { isSolid, TILE } from "../floor";
import { askToday } from "../requests/asking";
import { arriveWithEscort } from "../requests/escorts";
import { itemPrice } from "../trade";

import type { PlaceId } from "./state";

import { FEAST, KITCHEN, PLACES } from "./balance";
import { dishOn, dishPrice, HOUSES, placesOpened, placeState } from "./places";
import { newNeighborhood } from "./state";
import { lookOf } from "./town";

const TEO: Request = {
	id: "request-901",
	from: "neighbor-5",
	tale: 2,
	floor: 3,
	goal: { kind: "meet", who: "teo" },
	pay: 60,
};

const ULISES: Request = {
	id: "request-902",
	from: "neighbor-4",
	tale: 1,
	floor: 3,
	goal: { kind: "escort", who: "neighbor-4" },
	pay: 200,
};

/** The town with a place that opened a while ago. */
function withPlace(id: PlaceId, change: Partial<Progress> = {}): Game {
	let places = [{ id, day: 2, isTold: true }];
	return inStreets({ coins: 500, neighborhood: { ...newNeighborhood(), places }, ...change });
}

/** Knocks at a house of the town, and goes in when it opens. */
function knock(game: Game, house: HouseId): void {
	game.people = [];
	let door = game.room.fixtures.find(({ building }) => building === house)!;
	Object.assign(game.hero, { x: door.x, y: door.y + 11 });
	game.step(NO_CONTROLS);
	press(game);
}

/** Goes from the door to the counter and uses it. */
function sitDown(game: Game): void {
	let counter = game.room.fixtures.find(({ kind }) => kind === "counter")!;
	Object.assign(game.hero, { x: counter.x, y: counter.y + 16, facing: "up" });
	press(game);
}

describe("who opens a place", () => {
	test("Teo does, some days after whoever looked for him hears that he was found", () => {
		let game = inStreets();
		game.progress.requests.taken = [{ ...TEO, spot: null, isDone: true }];
		expect(placeState(game.progress, "kitchen")).toBe("none");
		game.takeEvents();
		talkTo(game, "neighbor-5");
		let kinds = game.takeEvents().map(({ kind }) => kind);
		expect(kinds).toEqual(expect.arrayContaining(["request-paid", "place-planned"]));
		expect(game.progress.neighborhood.places).toEqual([
			{ id: "kitchen", day: game.progress.day + PLACES.after, isTold: false },
		]);
		expect(placeState(game.progress, "kitchen")).toBe("ready-soon");
		game.progress.day += PLACES.after;
		expect(placeState(game.progress, "kitchen")).toBe("open");
	});

	test("Ulises does, some days after he is taken to his floor, and only the first time", () => {
		let game = inStreets();
		let { requests } = game.progress;
		for (let times = 0; times < 2; times++) {
			requests.taken = [{ ...ULISES, spot: null, isDone: false }];
			game.encounter = null;
			game.travelTo(0);
			game.travelTo(ULISES.floor);
			game.room.foes = [];
			expect(arriveWithEscort(game)).toBe(true);
		}
		expect(game.progress.neighborhood.places).toHaveLength(1);
		expect(game.progress.neighborhood.places[0]).toMatchObject({ id: "barber" });
	});

	test("nobody else does", () => {
		let game = inStreets();
		let goal = { kind: "meet", who: "elvira" } as const;
		game.progress.requests.taken = [{ ...TEO, goal, spot: null, isDone: true }];
		talkTo(game, "neighbor-5");
		expect(game.progress.neighborhood.places).toEqual([]);
	});

	test("nobody has to look for Teo once he has a kitchen", () => {
		let asksForTeo = (places: Progress["neighborhood"]["places"]) => {
			let days = 0;
			for (let seed = 1; seed <= 40; seed++) {
				for (let day = 3; day <= 8; day++) {
					let neighborhood = { ...newNeighborhood(), places };
					let progress = { ...readyProgress(), day, deepest: 5, neighborhood };
					askToday(seed, progress);
					if (progress.requests.asked.some(({ goal }) => "who" in goal && goal.who === "teo"))
						days++;
				}
			}
			return days;
		};
		expect(asksForTeo([])).toBeGreaterThan(0);
		expect(asksForTeo([{ id: "kitchen", day: 2, isTold: true }])).toBe(0);
	});
});

describe("a house with a place", () => {
	test("is told once, on the way out of the home", () => {
		let places = [{ id: "kitchen" as const, day: 6, isTold: false }];
		let game = inStreets({ neighborhood: { ...newNeighborhood(), places } });
		expect(game.takeEvents()).toContainEqual(
			expect.objectContaining({ kind: "place-opened", opens: "kitchen" }),
		);
		goHome(game);
		Object.assign(game.hero, { x: 160, y: 152 });
		game.step(NO_CONTROLS);
		press(game);
		expect(game.place).toBe("town");
		expect(game.takeEvents().map(({ kind }) => kind)).not.toContain("place-opened");
	});

	test.each(["kitchen", "barber"] as const)("the %s opens its door, and lets out again", (id) => {
		let game = withPlace(id);
		expect(lookOf(game).places).toEqual([id]);
		knock(game, HOUSES[id]);
		expect(game).toMatchObject({ place: "interior", building: HOUSES[id] });
		Object.assign(game.hero, { x: 160, y: 150 });
		press(game);
		expect(game.place).toBe("town");
	});

	test("stays shut while they get it ready, are being taken below, or are at the feast", () => {
		let soon = inStreets({
			neighborhood: { ...newNeighborhood(), places: [{ id: "barber", day: 9, isTold: false }] },
		});
		expect(placesOpened(soon.progress)).toEqual([]);
		let taken = withPlace("barber");
		taken.progress.requests.taken = [{ ...ULISES, spot: null, isDone: false }];
		let feast = withPlace("barber", { day: FEAST.first });
		for (let game of [soon, taken, feast]) {
			game.takeEvents();
			knock(game, HOUSES.barber);
			expect(game.place).toBe("town");
			expect(game.takeEvents()).toContainEqual(
				expect.objectContaining({ kind: "closed", building: HOUSES.barber }),
			);
		}
		expect(placeState(taken.progress, "barber")).toBe("away");
		expect(placeState(feast.progress, "barber")).toBe("away");
	});

	test("has the barber waiting on free ground beside its door", () => {
		let game = withPlace("barber");
		let ulises = game.people.find(({ id }) => id === "neighbor-4")!;
		let door = game.room.fixtures.find(({ building }) => building === HOUSES.barber)!;
		expect(Math.hypot(ulises.post.x - door.x, ulises.post.y - door.y)).toBeLessThan(4 * TILE);
		expect(isSolid(game.room, ulises.post.x, ulises.post.y)).toBe(false);
	});
});

describe("the kitchen", () => {
	/** At its counter, with some wounds. */
	function hungry(wounds: number, change: Partial<Progress> = {}): Game {
		let game = withPlace("kitchen", change);
		knock(game, HOUSES.kitchen);
		game.hero.wounds = wounds;
		sitDown(game);
		return game;
	}

	test("treats one wound for less than a potion, once a day", () => {
		let game = hungry(2);
		let price = dishPrice(game.progress);
		expect(price).toBeLessThan(itemPrice("potion", game.progress));
		expect(game.encounter).toMatchObject({ kind: "kitchen", price, refusal: null });
		game.answerEncounter("accept");
		expect(game.encounter).toBeNull();
		expect(game.hero.wounds).toBe(2 - KITCHEN.wounds);
		expect(game.progress.coins).toBe(500 - price);

		sitDown(game);
		expect(game.encounter).toMatchObject({ refusal: "eaten" });
		game.answerEncounter("accept");
		expect(game.hero.wounds).toBe(1);
		expect(game.progress.coins).toBe(500 - price);
	});

	test("takes nothing from whoever says no, is not hurt or cannot pay", () => {
		let kind = hungry(1);
		kind.answerEncounter("close");
		let whole = hungry(0);
		expect(whole.encounter).toMatchObject({ refusal: "whole" });
		whole.answerEncounter("accept");
		let poor = hungry(1, { coins: 0 });
		expect(poor.encounter).toMatchObject({ refusal: "no-coins" });
		poor.answerEncounter("accept");
		expect(poor.hero.wounds).toBe(1);
		for (let { encounter, progress } of [kind, whole, poor]) {
			expect(encounter).toBeNull();
			expect(progress.neighborhood.dined).toBe(0);
		}
		expect([kind.progress.coins, whole.progress.coins]).toEqual([500, 500]);
	});

	test("has every dish before one comes back", () => {
		let { length } = KITCHEN.dishes;
		let dishes = Array.from({ length }, (_, day) => dishOn(5, 10 + day));
		expect(new Set(dishes).size).toBe(length);
		expect(dishOn(5, 10)).toBe(dishOn(5, 10));
	});
});

describe("the barber's", () => {
	test("holds the game while the character sits, as often as they like and for nothing", () => {
		let game = withPlace("barber");
		knock(game, HOUSES.barber);
		for (let times = 0; times < 2; times++) {
			sitDown(game);
			expect(game).toMatchObject({ isGrooming: true, isPaused: true });
			game.closeBarber();
			expect(game.isPaused).toBe(false);
		}
		expect(game.progress.coins).toBe(500);
	});
});
