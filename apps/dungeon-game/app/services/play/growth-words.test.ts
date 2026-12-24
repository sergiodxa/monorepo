/**
 * Every kind of news of the character's growth has its words, whichever god sent the mission and
 * however it ended, and a secret only makes itself heard.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { GrowthNews, MissionLoss } from "~/app/services/game/growth/types";

import { GODS } from "~/app/services/game/types";

import { newsText } from "./growth-words";
import { LANGUAGES, translatorFor } from "./language";

const LOSSES: ReadonlyArray<MissionLoss> = ["fallen", "fled", "weapon", "escaped", "left"];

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

	test("keep a secret", () => {
		expect(newsText(t, { kind: "stirred" })).toBeNull();
	});
});
