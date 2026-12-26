/**
 * Every kind of news of the character's growth has its words, whichever god sent the mission and
 * however it ended, and a secret only makes itself heard.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { GrowthNews, MissionLoss } from "~/app/services/game/growth/types";

import { amountOf, featsOf } from "~/app/services/game/growth/feats";
import { newTrip } from "~/app/services/game/growth/witness";
import { GUILDMATES } from "~/app/services/game/guildmates/cast";
import { GODS } from "~/app/services/game/types";
import { readyProgress } from "~/app/test/game";

import {
	askText,
	featLeft,
	missionHere,
	missionNow,
	needsOf,
	newsText,
	prayingText,
} from "./growth-words";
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
			...featsOf(god).map((feat) => ({ kind: "feat", god, feat }) as const),
			{ kind: "mission-began", god },
			{ kind: "mission-won", god },
			...LOSSES.map((reason) => ({ kind: "mission-lost", god, reason }) as const),
		];
		for (let one of news) expect(newsText(t, one)).not.toMatch(/^growth\.|^$/);
	});

	test.each(GODS)("of the feats of %s say each one, and how far along it is", (god) => {
		let progress = { ...readyProgress(), god };
		let said = featsOf(god).map((feat) => {
			let needed = amountOf(god, feat);
			progress.growth.asked = [feat];
			progress.growth.record.feats[god] = 2;
			let now = featLeft(t, progress)!;
			expect(needsOf(t, progress).map(({ text }) => text)).toContain(now);
			expect(now).toMatch(new RegExp(`: 2 \\S+ ${needed}$`));
			progress.growth.record.feats[god] = needed;
			expect(featLeft(t, progress)).toBeNull();
			let asks = askText(t, god, feat);
			expect(asks.length).toBeLessThanOrEqual(90);
			return `${now} ${asks}`;
		});

		expect(said.join(" ")).not.toMatch(/growth\.|\{\$/);
		expect(new Set(said).size).toBe(said.length);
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

	test.each(GUILDMATES)("of %s praying are two short lines", (person) => {
		let lines = [0, 1].map((line) => prayingText(t, { person, line }));

		expect(new Set(lines).size).toBe(2);
		for (let line of lines) expect(line.length).toBeLessThanOrEqual(125);
	});

	test("keep a secret", () => {
		expect(newsText(t, { kind: "stirred" })).toBeNull();
	});
});
