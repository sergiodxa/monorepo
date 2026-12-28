/**
 * Adventurers pray on some days before the statue of the church, out of the way of whoever comes in or wakes there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { expect, test } from "vitest";

import { readyProgress } from "../../test/game";

import { FIXED_STEP, PEOPLE } from "./balance";
import { CHURCH_DOOR, PRAYER_SPOTS } from "./church";
import { Game } from "./engine";
import { isSolid } from "./floor";
import { strollersOn } from "./guildmates/gathering";
import { whoPrays } from "./guildmates/whereabouts";
import { createPeople, stepPeople } from "./people";
import { fixtureNear, listenerNear } from "./reach";
import { createWorshippers } from "./worshippers";

const DAYS = Array.from({ length: 300 }, (_, day) => day + 1);

/** The church on the first day somebody prays in it, with whoever does. */
function church(): Game {
	let day = DAYS.find((one) => whoPrays(5, one).length > 0)!;
	let game = new Game(5, { ...readyProgress(), day }, { from: "church" });
	game.people = createWorshippers(5, day);
	return game;
}

test("one or two pray on some days, and the rest of the days the church is empty", () => {
	let counts = DAYS.map((day) => whoPrays(5, day).length);

	for (let count of [0, 1, 2]) expect(counts).toContain(count);
	expect(Math.max(...counts)).toBe(2);
	for (let day of DAYS) expect(new Set(whoPrays(5, day)).size).toBe(whoPrays(5, day).length);
});

test("whoever prays looks at the statue, and is away from the streets", () => {
	let people = createPeople(createRandom(1));
	for (let day of DAYS) {
		let street = strollersOn(people, { seed: 5, progress: { ...readyProgress(), day } });
		for (let { facing, id } of createWorshippers(5, day)) {
			expect(facing).toBe("up");
			expect(street.some((person) => person.id === id)).toBe(false);
		}
	}
});

test("nobody prays on somebody else, in a column or on the way", () => {
	let game = church();
	for (let [index, spot] of PRAYER_SPOTS.entries()) {
		expect(isSolid(game.room, spot.x, spot.y)).toBe(false);
		expect(Math.abs(spot.x - CHURCH_DOOR.x)).toBeGreaterThan(PEOPLE.space * 1.5);
		for (let other of PRAYER_SPOTS.slice(index + 1)) {
			expect(Math.hypot(spot.x - other.x, spot.y - other.y)).toBeGreaterThan(PEOPLE.space);
		}
	}
	let most = Math.max(...DAYS.map((day) => whoPrays(5, day).length));
	expect(PRAYER_SPOTS.length).toBeGreaterThanOrEqual(most);
});

test("the altar is used from its front with people in the church, and they are spoken to beside them", () => {
	let game = church();
	let [person] = game.people;
	let altar = game.room.fixtures.find(({ kind }) => kind === "high-altar")!;

	Object.assign(game.hero, { x: altar.x + 2, y: altar.y + 12 });
	expect(fixtureNear(game)).toBe(altar);
	Object.assign(game.hero, { x: person!.x, y: person!.y + 14 });
	expect(listenerNear(game)).toBe(person);
});

test("they let the character through and then go back to pray", () => {
	let game = church();
	let person = game.people[0]!;
	let random = createRandom(1);
	Object.assign(game.hero, { x: person.x + 4, y: person.y + 6 });
	for (let i = 0; i < 60; i++) stepPeople(game, random, FIXED_STEP);
	expect(Math.hypot(person.x - person.post.x, person.y - person.post.y)).toBeGreaterThan(4);

	Object.assign(game.hero, { x: CHURCH_DOOR.x, y: CHURCH_DOOR.y - 8 });
	for (let i = 0; i < 240; i++) stepPeople(game, random, FIXED_STEP);
	expect(Math.hypot(person.x - person.post.x, person.y - person.post.y)).toBeLessThan(2);
	expect(person.facing).toBe("up");
});
