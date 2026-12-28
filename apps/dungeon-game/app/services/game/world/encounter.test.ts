/**
 * What the character stops for in the dungeon is remembered however it is left, costs what it said it
 * would, and the talk before the door of the Abyss can end with walking away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Account } from "../economy/state";
import type { Equipment } from "../types";

import { newEconomy } from "../economy/state";
import { GODS } from "../types";

import type { Encounter, EncounterAnswer, Party } from "./encounter";
import type { WorldProgress } from "./types";

import {
	answerEncounter,
	encounterWith,
	meetAtDoor,
	tripsFrom,
	visitAtHome,
	yieldAtDoor,
} from "./encounter";
import { newWorld, visitCity } from "./memory";

const WORLD = newWorld({ seed: 7, run: "run-7" });

/** A character with some coins on a floor. */
function partyWith(coins: number, floor: number, world: WorldProgress = WORLD) {
	return {
		account: { coins, reputation: 50, day: 9, deepest: floor, economy: newEconomy() },
		god: "tyr",
		floor,
		world,
	} as const satisfies Party<Account>;
}

/** Answers with plenty of coins, on floor 30. */
function answer(encounter: Encounter, by: EncounterAnswer, world: WorldProgress = WORLD) {
	return answerEncounter(encounter, by, partyWith(1_000_000, 30, world));
}

const AT = { x: 100, y: 100 };

describe("reading", () => {
	test("each place with a fragment opens it, and leaving it remembers it", () => {
		for (let kind of ["carving", "note", "teller", "barricade"] as const) {
			let party = partyWith(0, 3);
			let encounter = encounterWith({ kind, fragment: "carving-1", ...AT }, party)!;

			expect(encounter).toEqual({ kind: "fragment", fragment: "carving-1" });
			let after = answerEncounter(encounter, "close", party);
			expect(after.encounter).toBeNull();
			expect(after.world.story.fragments).toEqual(["carving-1"]);
		}
	});

	test("what the Guild tells is learned, and the shut door only waits", () => {
		expect(answer({ kind: "truth", truth: "hearts" }, "close").world.story.truths).toEqual([
			"hearts",
		]);
		expect(encounterWith({ kind: "abyss-door", ...AT }, partyWith(0, 75))).toEqual({
			kind: "door",
		});
		expect(answer({ kind: "door" }, "accept").world).toBe(WORLD);
	});

	test("the services the game answers by itself open nothing", () => {
		for (let kind of ["merchant", "repairer", "shelter", "fallen"] as const) {
			expect(encounterWith({ kind, ...AT }, partyWith(0, 5))).toBeNull();
		}
	});
});

describe("the door of the Abyss", () => {
	test("the player can walk away from the talk and come back to a shorter one", () => {
		let first = meetAtDoor(WORLD)!;
		expect(first).toEqual({ kind: "scene", scene: "meeting" });

		let left = answer(first, "close");
		expect(left.consequence).toBeNull();
		expect(left.encounter).toBeNull();
		expect(left.world.story).toMatchObject({ guardian: "met", opened: null });

		let again = meetAtDoor(left.world)!;
		expect(again).toEqual({ kind: "scene", scene: "rematch" });
		expect(answer(again, "accept", left.world).consequence).toEqual({ kind: "fight" });
	});

	test("yielding opens it at once, whatever the player does with the words", () => {
		let { encounter, isFirst, world } = yieldAtDoor(WORLD, 40);

		expect(isFirst).toBe(true);
		expect(world.story).toMatchObject({ guardian: "home", opened: 40 });
		let next = answer(encounter, "close", world);
		expect(next.encounter).toEqual({ kind: "scene", scene: "opening" });
		expect(answer(next.encounter!, "close", next.world).encounter).toBeNull();
		expect(meetAtDoor(world)).toBeNull();
	});

	test("each visit in the city says another thing", () => {
		let first = visitAtHome(WORLD);

		expect(first.encounter).toEqual({ kind: "visit", line: "visit-1" });
		expect(visitAtHome(first.world).encounter).toEqual({ kind: "visit", line: "visit-2" });
	});
});

describe("trips", () => {
	let world = visitCity(visitCity(visitCity(WORLD, 15), 30), 45);

	test("a floor sells the way home and the cities below it; the entrance, every city", () => {
		let places = (floor: number) => {
			let encounter = tripsFrom(partyWith(0, floor, world));
			return encounter.kind === "trips" ? encounter.trips.map(({ to }) => to) : [];
		};

		expect(places(20)).toEqual([0, 30, 45]);
		expect(places(0)).toEqual([15, 30, 45]);
		expect(places(50)).toEqual([0]);
	});

	test("a trip is paid at the price it showed", () => {
		let party = partyWith(1_000_000, 20, world);
		let encounter = tripsFrom(party);
		if (encounter.kind !== "trips") throw new Error("no trips");
		for (let { isAffordable, price, to } of encounter.trips) {
			let after = answerEncounter(encounter, { to }, party);

			expect(isAffordable).toBe(true);
			expect(after.consequence).toEqual({ kind: "travel", to });
			expect(after.account.coins).toBe(1_000_000 - price);
		}
	});

	test("without the coins nobody leaves, and the trips stay open", () => {
		let party = partyWith(0, 20, world);
		let encounter = tripsFrom(party);
		let after = answerEncounter(encounter, { to: 0 }, party);

		expect(after.consequence).toEqual({ kind: "refused" });
		expect(after.encounter).toBe(encounter);
		expect(after.account).toBe(party.account);
	});
});

describe("an offering", () => {
	test("is paid once accepted and brings the blessing of its god", () => {
		let party = partyWith(1_000_000, 30);
		let encounter = encounterWith({ kind: "shrine", ...AT }, party)!;
		if (encounter.kind !== "offering") throw new Error("no offering");
		expect(encounter).toMatchObject({ god: "tyr", isAffordable: true });

		let left = answerEncounter(encounter, "close", party);
		expect(left.account).toBe(party.account);
		expect(left.world.blessing).toBeNull();

		let given = answerEncounter(encounter, "accept", party);
		expect(given.account.coins).toBe(1_000_000 - encounter.price);
		expect(given.world.blessing).toEqual({ god: "tyr" });
		expect(given.consequence).toEqual({ kind: "blessed", god: "tyr" });
	});

	test("goes to whichever god the character worships, and to none without one", () => {
		let party = partyWith(0, 30);
		for (let god of GODS) {
			expect(encounterWith({ kind: "shrine", ...AT }, { ...party, god })).toMatchObject({ god });
		}
		expect(encounterWith({ kind: "shrine", ...AT }, { ...party, god: null })).toBeNull();
	});

	test("cannot be made without the coins", () => {
		let party = partyWith(0, 30);
		let encounter = encounterWith({ kind: "shrine", ...AT }, party)!;

		expect(encounter).toMatchObject({ isAffordable: false });
		expect(answerEncounter(encounter, "accept", party).consequence).toEqual({ kind: "refused" });
	});
});

describe("a grave", () => {
	test("gives its item once", () => {
		let item: Equipment = {
			type: "shield",
			id: "made-3",
			material: "iron",
			rarity: "common",
			level: 4,
			properties: [],
			unique: null,
			condition: 1,
		};
		let grave = { seed: 7, run: "old", floor: 4, room: 2, ...AT, god: null, day: 3, item };
		let party = partyWith(0, 4, { ...WORLD, grave });
		let encounter = encounterWith({ kind: "grave", ...AT }, party)!;
		let after = answerEncounter(encounter, "close", party);

		expect(encounter).toEqual({ kind: "grave", day: 3, item });
		expect(after.consequence).toEqual({ kind: "inherited", item });
		expect(answerEncounter(encounter, "close", { ...party, world: after.world }).consequence).toBe(
			null,
		);
	});
});
