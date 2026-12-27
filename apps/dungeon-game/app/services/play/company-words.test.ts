/**
 * The words of the companions: that everybody has something to say at each moment, short enough to read
 * in a fight, and which news of a trip are told.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { GameEvent } from "~/app/services/game/types";

import { MOMENTS } from "~/app/services/game/companions/voice";

import { companyNews, spokenNow } from "./company-words";
import { LANGUAGES, translatorFor } from "./language";
import { linesOf } from "./speech";

/** Something that happened to somebody. */
function event(kind: GameEvent["kind"], more: Partial<GameEvent> = {}): GameEvent {
	return { kind, x: 0, y: 0, who: "adventurer-1", ...more };
}

describe.each(LANGUAGES)("in %s", (language) => {
	let t = translatorFor(language);

	test.each(MOMENTS)("what is said at %s fits in three lines", (moment) => {
		let said = spokenNow(t, { who: "adventurer-4", moment, turn: 0, trust: 0 });
		expect(said?.name).toBe("Mirta");
		expect(said?.text).not.toContain("company.");
		expect(linesOf(said!.text).length).toBeLessThanOrEqual(3);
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
