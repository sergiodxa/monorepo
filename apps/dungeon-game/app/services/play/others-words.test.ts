/**
 * Every adventurer has words for each way of meeting them below, in both languages, and what they say over their
 * head fits in the bubble of an upright phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Progress, Speech } from "~/app/services/game/types";

import { GUILDMATES } from "~/app/services/game/guildmates/cast";
import { noOthers, REMEMBERED, TRACES } from "~/app/services/game/guildmates/others/state";

import { LANGUAGES, translatorFor } from "./language";
import { heardText, laterText, othersNotice, traceText, wordsOfOther } from "./others-words";
import { linesOf } from "./speech";
import { lineOf, MET_MOMENTS } from "./spoken-lines";

/** The most letters of a line over a head and of a text in a window. */
const MOST = { bubble: 42, window: 260 } as const;

describe.each(LANGUAGES)("in %s", (language) => {
	let t = translatorFor(language);

	test.each(GUILDMATES)("%s has words for every meeting", (who) => {
		for (let moment of MET_MOMENTS) {
			let line = lineOf(t, { who, moment, turn: 0 })!;
			expect(line).not.toContain("guildmates.");
			expect(line.length, line).toBeLessThanOrEqual(MOST.bubble);
			expect(linesOf(line).length, line).toBeLessThanOrEqual(3);
		}
		let read = [wordsOfOther(t, who, "ask"), wordsOfOther(t, who, "home")];
		for (let trace of TRACES) {
			let known = traceText(t, { kind: "trace", who, trace, isKnown: true });
			read.push(known.text, known.note ?? "");
		}
		for (let later of REMEMBERED) {
			let speech = { person: who, line: "first", later } as unknown as Speech;
			read.push(laterText(t, speech)!);
		}
		for (let text of read) {
			expect(text).not.toContain("guildmates.");
			expect(text.length, text).toBeLessThanOrEqual(MOST.window);
		}
	});

	test("what is not signed names nobody to a stranger", () => {
		for (let trace of ["fire", "bundle"] as const) {
			let told = traceText(t, { kind: "trace", who: "adventurer-2", trace, isKnown: false });
			expect(Object.values(told).join(" ")).not.toContain("Ingrid");
		}
	});

	test("a floor with somebody further in says so on arriving, and each meeting has its notice", () => {
		let progress = { guildmates: { others: noOthers() } } as unknown as Progress;
		expect(heardText(t, { floor: 3, progress })).toBeNull();
		let { sightings } = progress.guildmates.others;
		let place = { floor: 3, day: 1, room: 2, x: 0, y: 0, stage: "waiting" } as const;
		sightings.push({ kind: "hurt", who: "adventurer-2", ...place });
		expect(heardText(t, { floor: 3, progress })).not.toBeNull();
		for (let kind of ["other-met", "other-home", "other-carried"] as const) {
			let event = { kind, x: 0, y: 0, who: "adventurer-2" as const, coins: 40 };
			expect(othersNotice({ progress }, event)!(t)).toContain("Ingrid");
		}
		let joined = { kind: "companion-joined" as const, x: 0, y: 0, who: "adventurer-2" as const };
		expect(othersNotice({ progress }, joined)).toBeNull();
		sightings[0]!.stage = "walking";
		expect(othersNotice({ progress }, joined)!(t)).toContain("Ingrid");
	});
});
