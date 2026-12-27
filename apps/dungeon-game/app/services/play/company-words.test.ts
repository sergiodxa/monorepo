/**
 * The words of the companions: that everybody has something to say at each moment, short enough to read
 * in a fight, and which news of a trip are told.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { GameEvent } from "~/app/services/game/types";

import { GUILDMATES } from "~/app/services/game/guildmates/cast";
import { TRAVELERS } from "~/app/services/game/requests/tales";

import { companyNews, spokenNow } from "./company-words";
import { LANGUAGES, translatorFor } from "./language";
import { linesOf } from "./speech";
import { COMPANION_LINES, ESCORT_LINES } from "./spoken-lines";

/** Everything anybody can say on a trip. */
const SPOKEN = [
	...GUILDMATES.map((who) => ({ who, counts: COMPANION_LINES })),
	...TRAVELERS.map((who) => ({ who, counts: ESCORT_LINES })),
];

/** Something that happened to somebody. */
function event(kind: GameEvent["kind"], more: Partial<GameEvent> = {}): GameEvent {
	return { kind, x: 0, y: 0, who: "adventurer-1", ...more };
}

describe.each(LANGUAGES)("in %s", (language) => {
	let t = translatorFor(language);

	test.each(SPOKEN)("whatever $who says fits in three lines", ({ counts, who }) => {
		for (let [moment, count] of Object.entries(counts)) {
			for (let turn = 0; turn < count; turn++) {
				let said = spokenNow(t, { who, moment: moment as keyof typeof counts, turn });
				expect(said?.name).toBe(t(`people.${who}.name`));
				expect(said?.text).not.toContain(`.${moment}.`);
				expect(linesOf(said!.text).length, said!.text).toBeLessThanOrEqual(3);
			}
		}
	});
});

test("nobody speaks in silence", () => {
	expect(spokenNow(translatorFor("en"), null)).toBeNull();
});

test("a trip that ends well tells who went back and whose trust grew", () => {
	let news = companyNews(translatorFor("es"), [
		event("trust-grew", { trust: 1 }),
		event("companion-left", { parting: "done" }),
	]);
	expect(news).toEqual([
		"Ragnar vuelve al Gremio.",
		"Ragnar confía más en vos, y pide menos para acompañarte.",
	]);
});

test("a fall is told by the Guild alone", () => {
	expect(companyNews(translatorFor("es"), [event("companion-left", { parting: "fell" })])).toEqual(
		[],
	);
});
