/**
 * Every adventurer spends each day in one place, the places have room for them, and wherever they stand
 * the character still reaches everything.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Progress } from "../types";

import { goDown, goHome, readyProgress } from "../../../test/game";
import { FIXED_STEP, GUILDMATES_AT, PEOPLE } from "../balance";
import { ADVENTURERS } from "../economy/state";
import { Game, NO_CONTROLS } from "../engine";
import { isSolid } from "../floor";
import { createFoe } from "../foes/create";
import { fixtureNear, listenerNear } from "../reach";
import { GODS } from "../types";
import { isCity } from "../world/strata";

import { GUILDMATES, guildOf, WORSHIPS } from "./cast";
import { awayToday, calendarOf, roomOn, whereabouts, whoPrays } from "./whereabouts";

const DAYS = Array.from({ length: 200 }, (_, day) => day + 1);

/** A playthrough of a character who had reached a floor before today, on a day. */
function progressOn(day: number, deepest: number): Progress {
	let progress = { ...readyProgress(), day, deepest };
	progress.jobs.depth = deepest;
	return progress;
}

/** The character on a floor, on a day somebody spends there. */
function visit(seed: number, floor: number): Game {
	let isBusy = (day: number) => {
		let places = [...whereabouts(calendarOf(seed, progressOn(day, floor))).values()];
		return places.some((place) => place.kind === "below" && place.floor === floor);
	};
	let game = new Game(seed, progressOn(DAYS.find(isBusy)!, floor));
	goOutside(game);
	game.travelTo(floor);
	return game;
}

/** Walks out of the home. */
function goOutside(game: Game): void {
	Object.assign(game.hero, { x: 160, y: 152 });
	game.step(NO_CONTROLS);
	game.step({ ...NO_CONTROLS, dodge: true });
	game.step(NO_CONTROLS);
	expect(game.place).toBe("town");
}

/** Goes from the streets into the Guild. */
function enterGuild(game: Game): void {
	game.people = [];
	let door = game.room.fixtures.find(({ building }) => building === "guild")!;
	Object.assign(game.hero, { x: door.x, y: door.y + 11 });
	game.step(NO_CONTROLS);
	game.step({ ...NO_CONTROLS, dodge: true });
	game.step(NO_CONTROLS);
	expect(game.building).toBe("guild");
}

/** The ids of the people around, in order. */
function idsIn({ people }: Game): string[] {
	return people.map(({ id }) => id).sort();
}

/** Has everyone go about their day for some seconds. */
function wait(game: Game, seconds: number, check: () => void): void {
	for (let i = 0; i < seconds / FIXED_STEP; i++) {
		game.step(NO_CONTROLS);
		check();
	}
}

describe("a day of the Guild", () => {
	test.each([0, 6, 15, 31, 60, 75, 140])(
		"has one place for each, with room, at floor %d",
		(reach) => {
			for (let day of DAYS) {
				let places = whereabouts({ seed: 9, day, reach });
				expect([...places.keys()].sort()).toEqual([...GUILDMATES].sort());
				let all = [...places.values()];
				let below = all.flatMap((place) => (place.kind === "below" ? [place.floor] : []));
				expect(all.filter(({ kind }) => kind === "guild").length).toBeLessThanOrEqual(
					GUILDMATES_AT.guild,
				);
				expect(below.length).toBeLessThanOrEqual(GUILDMATES_AT.below);
				for (let floor of below) {
					expect(below.filter((one) => one === floor).length).toBeLessThanOrEqual(roomOn(floor));
					expect(floor % 5).toBe(0);
					expect(floor).toBeGreaterThanOrEqual(reach - GUILDMATES_AT.near.above);
					expect(floor).toBeLessThanOrEqual(reach + GUILDMATES_AT.near.ahead);
				}
				expect(places.get("adventurer-7")).not.toEqual({ kind: "below", floor: 15 });
			}
		},
	);

	test("has one adventurer for each god the playthrough began with", () => {
		expect(guildOf().map((id) => WORSHIPS[id])).toEqual([...GODS]);
		for (let day of DAYS) {
			let places = whereabouts({ seed: 9, day, reach: 31, gods: 10 });
			expect([...places.keys()].every((id) => guildOf(10).includes(id))).toBe(true);
			for (let id of whoPrays(9, day, { gods: 10 })) expect(guildOf(10)).toContain(id);
		}
	});

	test("leaves at least two of those who bring the news in the town", () => {
		let away = DAYS.map((day) => awayToday({ seed: 9, day, reach: 20 }).length);

		expect(new Set(away)).toEqual(new Set([0, 1]));
		expect(ADVENTURERS.length).toBe(3);
	});

	test("takes everyone but Ragnar to every kind of place over time", () => {
		for (let id of GUILDMATES) {
			let kinds = new Set(
				DAYS.map((day) => whereabouts({ seed: 4, day, reach: 32 }).get(id)!.kind),
			);
			expect(kinds.has("below"), id).toBe(id !== "adventurer-1");
			for (let kind of ["street", "church", "guild"] as const) expect(kinds, id).toContain(kind);
		}
	});
});

describe("the people of the Guild", () => {
	test("are inside it or in the streets, and never in both", () => {
		for (let day of DAYS.slice(0, 25)) {
			let game = new Game(7, progressOn(day, 12));
			goOutside(game);
			let streets = idsIn(game);
			enterGuild(game);
			let expected = [...whereabouts(calendarOf(7, progressOn(day, 12)))];
			expect(idsIn(game)).toEqual(
				expected
					.filter(([, { kind }]) => kind === "guild")
					.map(([id]) => id)
					.sort(),
			);
			for (let id of idsIn(game)) expect(streets).not.toContain(id);
		}
	});

	test("keep to free ground, and leave the counter and the door to the character", () => {
		for (let day of DAYS.slice(0, 12)) {
			let game = new Game(7, progressOn(day, 12));
			goOutside(game);
			enterGuild(game);
			let people = game.people;
			let counter = game.room.fixtures.find(({ kind }) => kind === "counter")!;
			Object.assign(game.hero, { x: counter.x, y: counter.y + 14 });
			wait(game, 20, () => {
				for (let person of people) {
					expect(isSolid(game.room, person.x, person.y)).toBe(false);
					let distance = Math.hypot(person.x - counter.x, person.y - counter.y);
					expect(distance).toBeGreaterThan(PEOPLE.reach);
				}
				expect(fixtureNear(game)).toBe(counter);
			});
		}
	});

	test("walk back to their corner when the character pushes them to the counter", () => {
		let day = DAYS.find((one) => {
			return [...whereabouts(calendarOf(7, progressOn(one, 12))).values()].some(
				({ kind }) => kind === "guild",
			);
		})!;
		let game = new Game(7, progressOn(day, 12));
		goOutside(game);
		enterGuild(game);
		let person = game.people[0]!;
		game.people = [person];
		Object.assign(person, { x: 160, y: 118, goal: null, pause: 99 });
		Object.assign(game.hero, { x: 156, y: 122 });
		wait(game, 0.5, () => {});
		Object.assign(game.hero, { x: 160, y: 150 });
		wait(game, 8, () => {});

		expect(Math.hypot(person.x - 160, person.y - 104)).toBeGreaterThan(PEOPLE.reach);
	});
});

describe("the people below", () => {
	test.each([5, 10, 15, 20, 25, 30, 45, 60, 65])(
		"are met on floor %d, clear of what is used",
		(floor) => {
			for (let seed of [1, 2, 3]) {
				let game = visit(seed, floor);
				let kind = game.room.world?.kind;
				expect(kind).toBe(isCity(floor) ? "city" : "safe");
				let { day } = game.progress;
				let expected = [...whereabouts(calendarOf(seed, progressOn(day, floor)))].filter(
					([, place]) => place.kind === "below" && place.floor === floor,
				);
				expect(idsIn(game)).toEqual(expected.map(([id]) => id).sort());
				let used = [...game.room.fixtures, ...game.services];
				wait(game, 10, () => {
					for (let person of game.people) {
						expect(isSolid(game.room, person.x, person.y)).toBe(false);
					}
				});
				for (let one of used) {
					Object.assign(game.hero, { x: one.x, y: one.y + 6 });
					expect(listenerNear(game), one.kind).toBeNull();
				}
			}
		},
	);

	test("have room for as many as a day can bring", () => {
		for (let floor of [5, 10, 15, 20, 30, 35, 40, 45, 60, 70, 80]) {
			for (let seed of [1, 2, 3, 4, 5, 6]) {
				for (let day of DAYS.slice(0, 40)) {
					let places = whereabouts(calendarOf(seed, progressOn(day, floor)));
					let here = [...places.values()].filter(
						(place) => place.kind === "below" && place.floor === floor,
					);
					if (here.length < roomOn(floor)) continue;
					let game = new Game(seed, progressOn(day, floor));
					goOutside(game);
					game.travelTo(floor);
					if (game.floor === floor) expect(game.people).toHaveLength(here.length);
					break;
				}
			}
		}
	});

	test("talk with the button, and stay in their room when the character leaves", () => {
		let game = visit(1, 5);
		let person = game.people[0]!;
		game.people = [person];
		Object.assign(game.hero, { x: person.x + 16, y: person.y });
		expect(listenerNear(game)).toBe(person);
		game.step({ ...NO_CONTROLS, dodge: true });
		expect(game.speech).toMatchObject({ person: person.id, line: 0 });
		game.travelTo(0);

		expect(game).toMatchObject({ place: "town", speech: null });
		expect(idsIn(game)).not.toContain(person.id);
	});

	test("stay out of a fight", () => {
		let game = visit(1, 5);
		let person = game.people[0]!;
		Object.assign(game.hero, { x: person.x + 16, y: person.y });
		let foe = createFoe(1, "skeleton", { x: 280, y: 110 }, { floor: 5 });
		foe.action = { kind: "hunt", time: 0 };
		game.room.foes.push(foe);

		expect(listenerNear(game)).toBeNull();
	});

	test("are only in the first room, and never on a floor with foes", () => {
		let game = new Game(1, readyProgress());
		goOutside(game);
		goHome(game);
		goDown(game);

		expect(game.people).toEqual([]);
	});
});
