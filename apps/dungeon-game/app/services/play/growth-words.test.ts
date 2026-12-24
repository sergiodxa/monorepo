/**
 * Every kind of news of the character's growth has its words, whichever god sent the mission and
 * however it ended, and a secret only makes itself heard.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { GrowthNews, MissionLoss } from "~/app/services/game/growth/types";

import { ADVENTURERS } from "~/app/services/game/economy/state";
import { newTrip } from "~/app/services/game/growth/witness";
import { GODS } from "~/app/services/game/types";
import { readyProgress } from "~/app/test/game";

import { missionHere, missionNow, newsText, prayingText } from "./growth-words";
import { LANGUAGES, translatorFor } from "./language";

const LOSSES: ReadonlyArray<MissionLoss> = [
	"fallen",
	"fled",
	"weapon",
	"escaped",
	"left",
	"seen",
	"caught",
	"apart",
];

describe.each(LANGUAGES)("the news in %s", (language) => {
	let t = translatorFor(language);

	test.each(GODS)("of %s all have words", (god) => {
		let news: GrowthNews[] = [
			{ kind: "feat", god },
			{ kind: "mission-began", god },
			{ kind: "mission-won", god },
			...LOSSES.map((reason) => ({ kind: "mission-lost", god, reason }) as const),
		];
		for (let one of news) expect(newsText(t, one)).not.toMatch(/^growth\.|^$/);
	});

	test("tell a prey with one hiding place left from one with more", () => {
		let moved = [1, 0].map((left) => newsText(t, { kind: "prey-moved", left }));

		expect(moved[0]).not.toBe(moved[1]);
	});

	test.each(GODS)("of the mission of %s remind of it only on its floor", (god) => {
		let progress = { ...readyProgress(), god };
		expect(missionHere(t, progress, 4)).toBeNull();
		progress.growth.mission = { state: "taken", tries: 0, god, floor: 4 };

		expect(missionHere(t, progress, 4)).not.toMatch(/^growth\./);
		expect(missionHere(t, progress, 3)).toBeNull();
	});

	test.each(GODS)("of the mission of %s say what is left while it goes on", (god) => {
		let progress = { ...readyProgress(), god };
		let trip = newTrip();
		expect(missionNow(t, { progress, trip })).toBeNull();
		let now = missionNow(t, { progress, trip: { ...trip, attempt: { left: 2, escapes: 0 } } });

		expect(now).not.toMatch(/^growth\.|\$/);
		expect(now!.length).toBeLessThanOrEqual(60);
	});

	test("count the waves still to come", () => {
		let left = [1, 0].map((count) => newsText(t, { kind: "wave-fell", left: count }));

		expect(left[0]).not.toBe(left[1]);
	});

	test.each(ADVENTURERS)("of %s praying are two short lines", (person) => {
		let lines = [0, 1].map((line) => prayingText(t, { person, line }));

		expect(new Set(lines).size).toBe(2);
		for (let line of lines) expect(line.length).toBeLessThanOrEqual(125);
	});

	test("keep a secret", () => {
		expect(newsText(t, { kind: "stirred" })).toBeNull();
	});
});
