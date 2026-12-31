/**
 * What the character feels on coming to a floor: only where something is out of the ordinary, once for each floor of
 * a trip, and never about what somebody already told them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { growthAt, readyProgress } from "../../test/game";

import type { Stirring } from "./economy/state";
import type { Progress } from "./types";

import { hear } from "./economy/adventurers";
import { Game, NO_CONTROLS } from "./engine";
import { lordOn } from "./lords/sanctuaries";
import { MOUNTS } from "./mounts/kinds";
import { noMounts } from "./mounts/state";
import { isSanctuary } from "./world/geometry";
import { chartRooms } from "./world/memory";

/** The seed of these playthroughs. */
const SEED = 7;

/** A floor of common rooms, with nothing of its own on the day of these tests. */
const FLOOR = 6;

/** A playthrough on its tenth day, with every animal already calmed and with something that stirs, or nothing. */
function playing(stirring?: Partial<Stirring> & Pick<Stirring, "kind" | "species">): Progress {
	let progress = { ...readyProgress(), deepest: 9, day: 10, growth: growthAt(12) };
	let one = { id: "one", floor: FLOOR, since: 10, isKnown: false, isPosted: false, ...stirring };
	let stirrings = stirring === undefined ? [] : [one as Stirring];
	progress.economy = { ...progress.economy, stirrings };
	progress.mounts = { ...noMounts(), found: [...MOUNTS] };
	return progress;
}

/** Goes to a floor and plays one step on it, and answers what was felt there. */
function feltOn(game: Game, floor: number): string | null {
	game.takeEvents();
	game.travelTo(floor);
	game.step(NO_CONTROLS);
	let arrivals = game.takeEvents().filter(({ kind }) => kind === "arrived");
	expect(arrivals).toHaveLength(1);
	return arrivals[0]!.foreboding ?? null;
}

/** The first floor of a stretch whose sanctuary is there, with no more on it. */
function sanctuaryFloor(progress: Progress): number {
	let floors = Array.from({ length: 60 }, (_, index) => index + 1);
	return floors.find((floor) => {
		return (
			lordOn(SEED, floor, progress.world) !== null &&
			feltOn(new Game(SEED, playing()), floor) === "sanctuary"
		);
	})!;
}

describe("a foreboding on arriving", () => {
	test("is not felt on a common floor", () => {
		expect(feltOn(new Game(SEED, playing()), FLOOR)).toBeNull();
	});

	test.each([
		["king", "goblin-king"],
		["wanderer", "quarry-ram"],
		["outbreak", "bat"],
	] as const)(
		"tells of a %s nobody mentioned, and says nothing of one somebody did",
		(kind, species) => {
			let progress = playing({ kind, species } as Pick<Stirring, "kind" | "species">);
			expect(feltOn(new Game(SEED, structuredClone(progress)), FLOOR)).toBe(kind);
			let told = { ...progress, economy: hear(progress.economy, "one") };
			expect(feltOn(new Game(SEED, told), FLOOR)).toBeNull();
		},
	);

	test("comes once for each floor of a trip", () => {
		let game = new Game(SEED, playing({ kind: "outbreak", species: "bat" }));
		expect(feltOn(game, FLOOR)).toBe("outbreak");
		expect(feltOn(game, FLOOR + 1)).toBeNull();
		expect(feltOn(game, FLOOR)).toBeNull();
	});

	test("tells of a sanctuary until the map marks it", () => {
		let progress = { ...playing(), deepest: 60 };
		let floor = sanctuaryFloor(progress);
		let game = new Game(SEED, structuredClone(progress));
		game.travelTo(floor);
		let { id } = game.rooms.find(isSanctuary)!;
		progress.world = chartRooms(progress.world, floor, [id]);
		expect(feltOn(new Game(SEED, progress), floor)).toBeNull();
	});

	test("tells of a scared animal until the character has one", () => {
		let alone = { ...playing(), mounts: noMounts() };
		expect(feltOn(new Game(SEED, alone), FLOOR)).toBe("animal");
		let warned = { ...playing({ kind: "outbreak", species: "bat" }), mounts: noMounts() };
		expect(feltOn(new Game(SEED, warned), FLOOR)).toBe("outbreak");
	});

	test("tells of a horde on the first visit to its floor alone", () => {
		expect(feltOn(new Game(SEED, { ...playing(), deepest: 4 }), 5)).toBe("horde");
		expect(feltOn(new Game(SEED, { ...playing(), deepest: 5 }), 5)).toBeNull();
	});
});
