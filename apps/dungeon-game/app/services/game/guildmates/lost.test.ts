/**
 * One adventurer goes down and does not come back: there is time to find them, a potion brings them home,
 * coming late ends the other way, and what they did for the character goes on without them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import en from "~/resources/locales/guildmates/lost/en";
import { without as withoutInEnglish } from "~/resources/locales/guildmates/lost/en";
import es from "~/resources/locales/guildmates/lost/es";
import { without as withoutInSpanish } from "~/resources/locales/guildmates/lost/es";

import type { Progress, Speech } from "../types";

import { readyProgress } from "../../../test/game";
import { LOST } from "../balance";
import { favorToday, sendLetters } from "../economy/adventurers";
import { ADVENTURERS } from "../economy/state";
import { Game, NO_CONTROLS } from "../engine";
import { plainShield } from "../gear";
import { DEFAULT_LOOK } from "../look";
import { fixtureNear } from "../reach";
import { readSave, SAVE_VERSION } from "../save";

import type { GuildmateId } from "./cast";
import type { CandidateId, LostGuildmate } from "./stories";

import { GUILDMATES } from "./cast";
import { absentToday, fateOf, floorsAsked, FRIENDS, lostIn } from "./lost";
import { CANDIDATES, chosenBy } from "./stories";
import { awayToday, calendarOf, whereabouts, whoPrays } from "./whereabouts";

/** The first seed that chooses somebody. */
function seedFor(who: CandidateId): number {
	for (let seed = 1; ; seed++) if (chosenBy(seed) === who) return seed;
}

/** A playthrough at home, the evening before somebody goes down. */
function eve(who: CandidateId, change: Partial<Progress> = {}): Game {
	let progress = { ...readyProgress(), day: 20, deepest: 8, ...change };
	progress.guildmates.mornings = LOST.mornings;
	return new Game(seedFor(who), progress);
}

/** Sleeps until the next morning. */
function sleep(game: Game): void {
	let bed = game.room.fixtures.find(({ kind }) => kind === "bed")!;
	Object.assign(game.hero, { x: bed.x, y: bed.y + 20 });
	game.step(NO_CONTROLS);
	let { day } = game.progress;
	for (let i = 0; i < 200 && game.progress.day === day; i++) {
		game.step({ ...NO_CONTROLS, dodge: i % 4 === 0 });
	}
	expect(game.progress.day).toBe(day + 1);
}

/** The one who is lost, once they are. */
function lostOf({ progress }: Game): LostGuildmate {
	expect(progress.guildmates.lost).not.toBeNull();
	return progress.guildmates.lost!;
}

/** Walks out of the home to the streets. */
function goOutside(game: Game): void {
	Object.assign(game.hero, { x: 160, y: 152 });
	game.step(NO_CONTROLS);
	game.step({ ...NO_CONTROLS, dodge: true });
	game.step(NO_CONTROLS);
	expect(game.place).toBe("town");
}

/** Stands beside whoever is lost, on their floor and with no foe around. */
function reachThem(game: Game): void {
	if (game.place === "home") goOutside(game);
	let lost = lostOf(game);
	game.travelTo(lost.floor);
	game.current = lost.room;
	for (let room of game.rooms) room.foes = [];
	Object.assign(game.hero, { x: lost.x, y: lost.y + 12 });
	game.step(NO_CONTROLS);
}

/** Presses the button once. */
function press(game: Game): void {
	game.step({ ...NO_CONTROLS, dodge: true });
	game.step(NO_CONTROLS);
}

/** Has somebody say one thing in the streets. */
function hearFrom(game: Game, who: GuildmateId): Speech | null {
	if (game.place !== "town") goOutside(game);
	game.progress.world.story.fragments.push("legend-1", "legend-2", "legend-3");
	let at = { x: game.hero.x, y: game.hero.y + 30 };
	game.speech = null;
	let person = { id: who, x: at.x + 14, y: at.y, post: { x: at.x + 14, y: at.y } };
	let still = { facing: "down", moving: false, walked: 0, talking: false, goal: null, pause: 9 };
	game.people = [{ ...person, ...still } as (typeof game.people)[number]];
	Object.assign(game.hero, at);
	press(game);
	return game.speech;
}

describe("the morning somebody does not come back", () => {
	test("comes with enough mornings, or with enough of their story", () => {
		let game = eve("adventurer-9");
		game.progress.guildmates.mornings = LOST.mornings - 2;
		sleep(game);
		expect(game.progress.guildmates.lost).toBeNull();
		sleep(game);
		expect(lostOf(game)).toMatchObject({ who: "adventurer-9", end: null });

		let known = eve("adventurer-9");
		known.progress.guildmates.mornings = 0;
		known.progress.guildmates.stories = [{ who: "adventurer-9", chapters: 2, day: 10 }];
		sleep(known);
		expect(lostOf(known).who).toBe("adventurer-9");
	});

	test("waits for a character who has been deep enough", () => {
		let game = eve("adventurer-9", { deepest: LOST.from - 1 });
		sleep(game);

		expect(game.progress.guildmates.lost).toBeNull();
	});

	test("is told, and leaves days enough to go", () => {
		let game = eve("adventurer-1");
		game.takeEvents();
		sleep(game);
		let news = game.takeEvents().flatMap(({ morning }) => morning ?? []);

		expect(news).toContainEqual({ kind: "missing", who: "adventurer-1" });
		expect(lostOf(game).until - game.progress.day).toBe(LOST.days);
	});

	test("puts them in a quiet room of a floor the character has reached, on ground they can stand on", () => {
		for (let who of CANDIDATES) {
			for (let deepest of [6, 9, 12, 15, 16, 22, 31, 47, 61, 74]) {
				let game = eve(who, { deepest });
				sleep(game);
				let { floor, room, x, y } = lostOf(game);
				expect(floor).toBeLessThanOrEqual(deepest);
				expect(floor).toBeGreaterThanOrEqual(deepest - LOST.above);
				let { from, to } = floorsAsked(floor);
				expect(from <= floor && floor <= to).toBe(true);
				reachThem(game);
				expect(game.room.world?.kind).toBe("quiet");
				expect(lostIn(game, { id: room })).toMatchObject({ kind: "lost", who, x, y });
				expect(fixtureNear(game)).toMatchObject({ kind: "lost" });
			}
		}
	});

	test("leaves everybody else where they were", () => {
		let calendar = { seed: 4, reach: 12 };
		for (let day = 1; day < 60; day++) {
			let all = whereabouts({ ...calendar, day });
			let rest = whereabouts({ ...calendar, day, absent: "adventurer-9" });
			expect(rest.has("adventurer-9")).toBe(false);
			expect(rest.size).toBe(GUILDMATES.length - 1);
			expect(whoPrays(4, day, { absent: "adventurer-9" })).not.toContain("adventurer-9");
			let moved = [...rest].filter(([id, place]) => all.get(id)!.kind !== place.kind);
			for (let [, { kind }] of moved) expect(["guild", "below"]).toContain(kind);
		}
	});
});

describe("the one who waits", () => {
	test("goes home with a potion, and is back in the town the next morning", () => {
		let game = eve("adventurer-9");
		sleep(game);
		let { reputation } = game.progress;
		reachThem(game);
		let { potions } = game.progress.belt;
		press(game);
		expect(game.encounter).toEqual({ kind: "lost", who: "adventurer-9", hasPotion: true });
		game.answerEncounter("accept");
		expect(game.encounter).toEqual({ kind: "thanks", who: "adventurer-9" });
		game.answerEncounter("close");

		expect(game.encounter).toBeNull();
		expect(game.progress.belt.potions).toBe(potions - 1);
		expect(game.progress.reputation).toBe(reputation + LOST.reputation);
		expect(fateOf(game.progress)).toBe("saved");
		expect(lostIn(game, game.room)).toBeNull();
		expect(absentToday(game.progress)).toBe("adventurer-9");
		game.progress.day++;
		expect(absentToday(game.progress)).toBeNull();
		expect(hearFrom(atHome(game), "adventurer-9")).toMatchObject({ word: "saved" });
	});

	test("keeps waiting when the character leaves the potion on the belt, or has none", () => {
		let game = eve("adventurer-5");
		sleep(game);
		reachThem(game);
		press(game);
		game.answerEncounter("close");
		expect(game.encounter).toBeNull();
		expect(fateOf(game.progress)).toBe("missing");

		game.progress.belt.potions = 0;
		press(game);
		expect(game.encounter).toMatchObject({ kind: "lost", hasPotion: false });
		game.answerEncounter("accept");
		expect(game.progress.belt.potions).toBe(0);
		expect(fateOf(game.progress)).toBe("missing");
	});

	test("holds on through the last night while the character is on their floor", () => {
		let game = eve("adventurer-7");
		sleep(game);
		let { until } = lostOf(game);
		game.progress.day = until - 1;
		reachThem(game);
		game.progress.time = 5.9999;
		for (let i = 0; i < 60; i++) game.step(NO_CONTROLS);

		expect(game.progress.day).toBe(until);
		expect(lostIn(game, game.room)?.kind).toBe("lost");
	});

	test("is found too late after that, and goes home all the same", () => {
		let game = eve("adventurer-1");
		sleep(game);
		game.progress.day = lostOf(game).until;
		expect(fateOf(game.progress)).toBe("missing");
		reachThem(game);
		press(game);

		expect(game.encounter).toEqual({ kind: "remains", who: "adventurer-1" });
		game.answerEncounter("close");
		expect(game.encounter).toBeNull();
		expect(fateOf(game.progress)).toBe("gone");
		expect(lostIn(game, game.room)).toBeNull();
		expect(game.room.foes).toEqual([]);
		game.progress.day += 50;
		expect(absentToday(game.progress)).toBe("adventurer-1");
	});

	test("is given up in the end by everyone, and can still be found", () => {
		let game = eve("adventurer-9");
		sleep(game);
		game.progress.day = lostOf(game).until + LOST.mourned;

		expect(fateOf(game.progress)).toBe("gone");
		reachThem(game);
		expect(lostIn(game, game.room)?.kind).toBe("remains");
	});

	test("happens once", () => {
		let game = eve("adventurer-9");
		sleep(game);
		let before = { ...lostOf(game) };
		sleep(game);

		expect(lostOf(game)).toEqual(before);
	});
});

/** Takes a character on a floor back to the streets. */
function atHome(game: Game): Game {
	game.travelTo(0);
	return game;
}

describe("the town without them", () => {
	test("speaks of it once each, and the friend again every day while there is time", () => {
		let game = eve("adventurer-9");
		game.progress.economy.stirrings = [];
		sleep(game);
		game.progress.economy.stirrings = [];
		let friend = FRIENDS["adventurer-9"];
		expect(hearFrom(game, "adventurer-6")).toMatchObject({ word: "missing" });
		expect(hearFrom(game, "adventurer-6")?.word).toBeUndefined();
		expect(hearFrom(game, friend)).toMatchObject({ word: "missing" });
		expect(hearFrom(game, friend)?.word).toBeUndefined();
		game.progress.day++;
		expect(hearFrom(game, friend)).toMatchObject({ word: "missing" });
		expect(hearFrom(game, "adventurer-6")?.word).toBeUndefined();
		Object.assign(lostOf(game), { end: "gone", ended: game.progress.day });

		expect(hearFrom(game, "adventurer-6")).toMatchObject({ word: "gone" });
	});

	test("keeps the chapters about them for later, and tells them differently once they are gone", () => {
		let game = eve("adventurer-9", { deepest: 30, day: 40 });
		sleep(game);
		game.progress.economy.stirrings = [];
		game.progress.guildmates.stories = [{ who: "adventurer-4", chapters: 2, day: 5 }];
		hearFrom(game, "adventurer-4");
		expect(hearFrom(game, "adventurer-4")?.story).toBeUndefined();
		Object.assign(lostOf(game), { end: "gone", ended: game.progress.day });
		hearFrom(game, "adventurer-4");

		expect(hearFrom(game, "adventurer-4")?.story).toEqual({ chapter: 2, isWithout: true, part: 0 });
	});

	test("still brings the news, the letters, the favors and the lost pieces of the one who did", () => {
		let game = eve("adventurer-1");
		sleep(game);
		let { progress, seed } = game;
		for (let day = 0; day < 60; day++) {
			progress.day++;
			let away = awayToday(calendarOf(seed, progress));
			expect(away).toEqual(["adventurer-1"]);
		}
		progress.reputation = 100;
		let begun = [1, 4, 7].map((floor) => ({
			id: `one-${floor}`,
			kind: "outbreak" as const,
			floor,
			species: "skeleton" as const,
			since: 1,
			until: 9,
			isKnown: false,
			isPosted: false,
		}));
		let { letters } = sendLetters(progress, begun, ["adventurer-1"]);
		expect(letters.map(({ from }) => from)).not.toContain("adventurer-1");
		let asking = Array.from({ length: 80 }, (_, day) =>
			favorToday({ seed, speciesAt: () => ["skeleton"] }, { ...progress, day }, ["adventurer-1"]),
		).flatMap((favor) => favor?.from ?? []);
		expect(new Set(asking)).toEqual(new Set(ADVENTURERS.filter((id) => id !== "adventurer-1")));

		progress.economy.stirrings = [];
		let kept = plainShield("kept-1", "iron");
		progress.market.lost = [{ bag: "1/2/3/4", items: ["kept-1"], friend: "adventurer-1", kept }];
		expect(hearFrom(game, "adventurer-3")?.returned?.item).toEqual(kept);
	});
});

describe("the texts", () => {
	test.each([
		["English", en, withoutInEnglish],
		["Spanish", es, withoutInSpanish],
	])("fit the window in %s", (_, { back, everyone, friend }, without) => {
		let said = [back, ...Object.values(everyone), ...Object.values(friend)];
		let chapters = Object.values(without).flatMap((one) => Object.values(one));
		for (let line of [...said, ...chapters].flatMap((lines) => Object.values(lines))) {
			expect(line.length, line).toBeLessThanOrEqual(125);
		}
	});
});

describe("the save", () => {
	let save = { version: SAVE_VERSION, seed: 3, look: DEFAULT_LOOK, trip: null };

	test("with only stories has nobody lost", async () => {
		let progress = { ...readyProgress(), guildmates: { stories: [] } };
		let read = await readSave(JSON.stringify({ ...save, progress }));

		expect(isSuccess(read) && read.data.progress.guildmates).toEqual({
			stories: [],
			mornings: 0,
			lost: null,
		});
	});

	test("keeps whoever is lost, with who has spoken of it", async () => {
		let game = eve("adventurer-9");
		sleep(game);
		game.progress.economy.stirrings = [];
		hearFrom(game, "adventurer-6");
		let read = await readSave(JSON.stringify({ ...save, progress: game.progress }));

		expect(isSuccess(read) && read.data.progress.guildmates).toEqual(game.progress.guildmates);
	});
});
