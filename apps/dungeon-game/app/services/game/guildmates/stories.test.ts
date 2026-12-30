/**
 * The stories open by depth and by day, are told line by line with the button, give way to anything
 * useful, and are remembered only when they were heard to the end.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import en from "~/resources/locales/guildmates/stories/en";
import es from "~/resources/locales/guildmates/stories/es";

import type { Progress, Speech } from "../types";

import { readyProgress } from "../../../test/game";
import { LOST, STORIES } from "../balance";
import { Game, NO_CONTROLS } from "../engine";
import { DEFAULT_LOOK } from "../look";
import { readSave, SAVE_VERSION } from "../save";

import type { GuildmateId } from "./cast";

import { GUILDMATES } from "./cast";
import { noOthers } from "./others/state";
import { CHAPTERS, chaptersHeard, chosenBy, newGuildmates } from "./stories";

/** The character in the streets beside somebody, after some days and with a deepest floor reached. */
function beside(who: GuildmateId, { day, deepest }: { day: number; deepest: number }): Game {
	let game = new Game(3, { ...readyProgress(), day, deepest });
	Object.assign(game.hero, { x: 160, y: 152 });
	game.step(NO_CONTROLS);
	game.step({ ...NO_CONTROLS, dodge: true });
	game.step(NO_CONTROLS);
	game.progress.world.story.fragments.push("legend-1", "legend-2", "legend-3");
	let person = {
		...game.people[0]!,
		id: who,
		x: game.hero.x + 14,
		y: game.hero.y + 30,
		goal: null,
	};
	person.post = { x: person.x, y: person.y };
	game.people = [person];
	Object.assign(game.hero, { x: person.x - 14, y: person.y });
	return game;
}

/** Presses the button beside somebody, and answers what they say. */
function talk(game: Game): Speech | null {
	game.step({ ...NO_CONTROLS, dodge: true });
	game.step(NO_CONTROLS);
	return game.speech;
}

describe("a story", () => {
	test("is told line by line, and leaves the ordinary lines after it", () => {
		let game = beside("adventurer-4", { day: 5, deepest: 5 });

		expect(talk(game)?.story).toEqual({ chapter: 0, part: 0 });
		expect(chaptersHeard(game.progress.guildmates, "adventurer-4")).toBe(0);
		expect(talk(game)?.story).toEqual({ chapter: 0, part: 1 });
		expect(game.progress.guildmates.stories).toEqual([
			{ who: "adventurer-4", chapters: 1, day: 5 },
		]);
		expect(talk(game)).toBeNull();
		expect(talk(game)).toEqual({ person: "adventurer-4", line: 0 });
		expect(talk(game)).toBeNull();
		expect(talk(game)).toEqual({ person: "adventurer-4", line: 1 });
	});

	test("starts the chapter again for whoever walked away in the middle", () => {
		let game = beside("adventurer-4", { day: 5, deepest: 5 });
		talk(game);
		let { x } = game.hero;
		game.hero.x -= 90;
		game.step(NO_CONTROLS);
		expect(game.speech).toBeNull();
		game.hero.x = x;

		expect(talk(game)?.story).toEqual({ chapter: 0, part: 0 });
	});

	test("waits for the floor and for the day", () => {
		expect(talk(beside("adventurer-4", { day: 9, deepest: 2 }))?.story).toBeUndefined();
		expect(talk(beside("adventurer-4", { day: 1, deepest: 9 }))?.story).toBeUndefined();
	});

	test("rests some days between two chapters", () => {
		let game = beside("adventurer-4", { day: 40, deepest: 60 });
		for (let i = 0; i < 3; i++) talk(game);
		game.progress.day += STORIES.rest - 1;
		expect(talk(game)).toEqual({ person: "adventurer-4", line: 0 });
		talk(game);
		game.progress.day++;

		expect(talk(game)?.story).toEqual({ chapter: 1, part: 0 });
	});

	test("gives way to a warning the character has not heard", () => {
		let game = beside("adventurer-1", { day: 20, deepest: 9 });
		game.progress.economy.stirrings = [4, 1, 7].map((floor) => ({
			id: `outbreak-${floor}`,
			kind: "outbreak",
			species: "skeleton",
			since: 20,
			until: 30,
			floor,
			isKnown: false,
			isPosted: false,
		}));

		expect(talk(game)).toEqual({ person: "adventurer-1", line: 0 });
		talk(game);
		for (let one of game.progress.economy.stirrings) one.isKnown = true;
		expect(talk(game)?.story).toEqual({ chapter: 0, part: 0 });
	});

	test("ends and never starts over, and the one who will be lost keeps the last chapters", () => {
		for (let who of GUILDMATES) {
			let game = beside(who, { day: 40, deepest: 75 });
			game.progress.economy.stirrings = [];
			let told = 0;
			for (let i = 0; i < 40; i++) {
				let speech = talk(game);
				if (speech?.story?.part === 0) told++;
				if (speech === null) game.progress.day += STORIES.rest;
			}
			let isChosen = chosenBy(game.seed) === who;
			let expected = isChosen ? LOST.chapters : CHAPTERS[who].length;
			expect(told, who).toBe(expected);
			expect(chaptersHeard(game.progress.guildmates, who)).toBe(expected);
		}
	});
});

describe("the texts of the stories", () => {
	test.each([
		["English", en],
		["Spanish", es],
	])("have every line of every chapter, short enough for the window, in %s", (_, texts) => {
		for (let who of GUILDMATES) {
			let chapters = Object.values(texts[who]);
			expect(chapters.map((lines) => Object.keys(lines).length)).toEqual(
				CHAPTERS[who].map(({ lines }) => lines),
			);
			for (let line of chapters.flatMap((lines) => Object.values(lines))) {
				expect(line.length, line).toBeLessThanOrEqual(125);
			}
		}
	});
});

describe("the save", () => {
	let save = { version: SAVE_VERSION, seed: 3, look: DEFAULT_LOOK, trip: null };

	test("from before the stories has heard none", async () => {
		let { guildmates: _, ...old } = readyProgress();
		let read = await readSave(JSON.stringify({ ...save, progress: old }));

		expect(isSuccess(read) && read.data.progress.guildmates).toEqual(newGuildmates());
	});

	test("keeps what was heard", async () => {
		let guildmates: Progress["guildmates"] = {
			stories: [{ who: "adventurer-9", chapters: 2, day: 11 }],
			mornings: 9,
			lost: null,
			others: noOthers(),
		};
		let progress = { ...readyProgress(), guildmates };
		let read = await readSave(JSON.stringify({ ...save, progress }));

		expect(isSuccess(read) && read.data.progress.guildmates).toEqual(guildmates);
	});
});
