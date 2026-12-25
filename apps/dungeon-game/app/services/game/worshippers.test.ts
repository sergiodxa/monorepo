/**
 * Adventurers pray on some days before their god's statue, and the altar can be used all the same.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { expect, test } from "vitest";

import { readyProgress } from "../../test/game";

import { FIXED_STEP } from "./balance";
import { CHURCH_DOOR } from "./church";
import { Game } from "./engine";
import { WORSHIPS } from "./guildmates/cast";
import { strollersOn } from "./guildmates/gathering";
import { whoPrays } from "./guildmates/whereabouts";
import { createPeople, stepPeople } from "./people";
import { fixtureNear, listenerNear } from "./reach";
import { createWorshippers } from "./worshippers";

const DAYS = Array.from({ length: 300 }, (_, day) => day + 1);

/** A height of the nave where nobody ever prays, by the altar at its far end. */
const FAR_FROM_ALL = 110;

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

test("whoever prays is beside their own god's altar and away from the streets", () => {
	let people = createPeople(createRandom(1));
	for (let day of DAYS) {
		let worshippers = createWorshippers(5, day);
		let street = strollersOn(people, { seed: 5, progress: { ...readyProgress(), day } });
		for (let { id, x, y } of worshippers) {
			let altars = church().room.fixtures.filter(({ kind }) => kind === "altar");
			let [closest] = altars.sort(
				(one, other) => Math.hypot(one.x - x, one.y - y) - Math.hypot(other.x - x, other.y - y),
			);
			expect(closest!.god).toBe(WORSHIPS[id as keyof typeof WORSHIPS]);
			expect(street.some((person) => person.id === id)).toBe(false);
		}
	}
});

test("the altar is used from its front, and they are spoken to from their side", () => {
	let game = church();
	let [person] = game.people;
	let altar = game.room.fixtures.find(
		({ god }) => god === WORSHIPS[person!.id as keyof typeof WORSHIPS],
	)!;

	Object.assign(game.hero, { x: altar.x + 2, y: altar.y + 12 });
	expect(fixtureNear(game)).toBe(altar);
	let into = altar.faces === "right" ? 1 : -1;
	Object.assign(game.hero, { x: person!.x + 14 * into, y: person!.y + 14 });
	expect(listenerNear(game)).toBe(person);
});

test("they let the character through and then go back to pray", () => {
	let game = church();
	let person = game.people[0]!;
	let random = createRandom(1);
	Object.assign(game.hero, { x: person.x + 4, y: person.y + 6 });
	for (let i = 0; i < 60; i++) stepPeople(game, random, FIXED_STEP);
	expect(Math.hypot(person.x - person.post.x, person.y - person.post.y)).toBeGreaterThan(4);

	Object.assign(game.hero, { x: 160, y: FAR_FROM_ALL });
	for (let i = 0; i < 240; i++) stepPeople(game, random, FIXED_STEP);
	expect(Math.hypot(person.x - person.post.x, person.y - person.post.y)).toBeLessThan(2);
	expect(person.facing).toBe(person.post.x < CHURCH_DOOR.x ? "left" : "right");
});
