/**
 * The scripted player as a test of the whole game: whoever plays, with any weapon, gets down, back and
 * ready for the next trip through nothing but the buttons, and the same seed plays the same life.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createPart } from "../services/game/items";

import type { Person, TripRecord } from "./traveler";

import { FIRST, FREELY, Traveler } from "./traveler";

/** Plays some trips from a new playthrough. */
function live(person: Person, seed: number, trips = 2): TripRecord[] {
	let traveler = new Traveler(person, seed);
	return Array.from({ length: trips }, (_, index) => traveler.trip(index === 0 ? FIRST : FREELY));
}

describe(Traveler, { timeout: 30_000 }, () => {
	test.each(
		(
			[
				{ skill: "careful", weapon: "long-sword", god: "tyr" },
				{ skill: "average", weapon: "hammer", god: "kagutsuchi" },
				{ skill: "average", weapon: "bow", god: "neith" },
				{ skill: "clumsy", weapon: "dagger", god: "neith" },
			] as const
		).flatMap((person) => [7919, 15_838].map((seed) => ({ ...person, seed }))),
	)("goes down and comes back as $skill with $weapon from seed $seed", ({ seed, ...person }) => {
		let trips = live(person, seed);
		expect(trips.flatMap(({ stuck }) => stuck ?? [])).toEqual([]);
		expect(trips.every(({ deepest }) => deepest >= 1)).toBe(true);
	});

	test("plays the same life with the same seed", () => {
		let person = { skill: "average", weapon: "spear", god: "tyr" } as const;
		expect(live(person, 7919)).toEqual(live(person, 7919));
	});

	test("never casts nor learns a spell when told to fight with the weapon alone", () => {
		let traveler = new Traveler({ skill: "average", god: "skadi", isMundane: true }, 7919);
		let casts = 0;
		let step = traveler.game.step.bind(traveler.game);
		traveler.game.step = (controls) => {
			if (controls.spells?.some(Boolean) === true) casts++;
			step(controls);
		};
		let trips = Array.from({ length: 4 }, (_, index) =>
			traveler.trip(index === 0 ? FIRST : FREELY),
		);
		expect(casts).toBe(0);
		expect(trips.map(({ books }) => books)).toEqual([0, 0, 0, 0]);
		expect(trips.at(-1)!.spells).toBe(1);
	});

	test("writes down when it did what its god asks for, counting the time below", () => {
		let trips = live({ skill: "average", god: "skadi" }, 7919, 4);
		let feat = trips.flatMap(({ milestones }) => milestones).find(({ kind }) => kind === "feat")!;
		let below = trips.reduce((sum, trip) => sum + trip.below, 0);
		expect(feat).toMatchObject({ level: 1, feat: "slowed" });
		expect(feat.seconds).toBeGreaterThan(0);
		expect(feat.seconds).toBeLessThan(below);
	});

	test("goes on when it steps on the passage on its way to a crystal", () => {
		let traveler = new Traveler({ skill: "average", god: "thor" }, 7919);
		let { game } = traveler;
		game.progress.deepest = 3;
		game.progress.passages.push(1);
		let isBack = false;
		let play = traveler.step.bind(traveler);
		traveler.step = (controls) => {
			let { hero, room } = game;
			let { crystals, fixtures, id } = room;
			let isCalm = game.floor === 1 && id !== 0 && traveler.foes().length === 0;
			let passage = isCalm ? fixtures.find(({ kind }) => kind === "passage") : undefined;
			let isWalking = controls?.move !== undefined;
			if (passage !== undefined && !isBack && !isWalking && crystals.length === 0) {
				crystals.push({ x: 240, y: 130, size: 0, time: 1 });
			}
			let isOnItsWay = isWalking && crystals.length > 0 && hero.action.kind === "free";
			if (passage === undefined || isBack || !isOnItsWay) return play(controls);
			Object.assign(hero, { x: passage.x, y: passage.y });
			play();
			isBack = game.room.id === 0;
		};
		let { deepest, stuck } = traveler.trip(FIRST);
		expect({ goesOn: deepest > 1, isBack, stuck }).toEqual({
			goesOn: true,
			isBack: true,
			stuck: null,
		});
	});

	test("orders a better hammer from the artisan, and fights with it once it is made", () => {
		let traveler = new Traveler({ skill: "average", god: "thor" }, 7919);
		let { progress } = traveler.game;
		progress.coins = 20_000;
		progress.bag.items.push(createPart("bone", 8));
		traveler.trip(FIRST);
		expect(progress.economy.artisans.smith.order?.request).toMatchObject({
			piece: { type: "weapon", weapon: "hammer" },
			material: "steel",
		});
		for (let i = 0; i < 4 && progress.economy.artisans.smith.order !== null; i++) {
			traveler.trip(FIRST);
		}
		expect(progress.gear.right).toMatchObject({ weapon: "hammer", material: "steel" });
	});
});
