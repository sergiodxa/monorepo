/**
 * Every request has its words in both languages: what is asked fits its window, names its foe, and is
 * thanked for, and every goal, notice and answer reads whole.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Request, RequestGoal } from "~/app/services/game/requests/state";
import type { Tale } from "~/app/services/game/requests/tales";

import { ASKERS, STRANGERS, TALES, THINGS, TRAVELERS } from "~/app/services/game/requests/tales";
import { PARTS } from "~/app/services/game/types";
import { readyProgress } from "~/app/test/game";
import en from "~/resources/locales/requests/en";
import es from "~/resources/locales/requests/es";

import { LANGUAGES, translatorFor } from "./language";
import {
	askText,
	goalText,
	headwayText,
	metText,
	requestNotice,
	requestText,
	TALE_KEYS,
} from "./requests";

/** The texts of one request. */
type Texts = Partial<Record<"ask" | "met" | "thanks", string>>;

/** The most letters that fit in the window of what is asked, and in that of what is said in the street. */
const FITS = { ask: 165, said: 125 } as const;

/** The longest name a foe may have. */
const LONGEST = "Mmmmmmmmmm";

describe.each([
	["en", en],
	["es", es],
])("in %s", (_, texts) => {
	test.each(ASKERS)("%s has words for each of their requests", (id) => {
		let { accepted, declined, waiting, ...tales } = texts.people[id];
		expect(Object.keys(tales)).toEqual(TALE_KEYS.slice(0, TALES[id].length));
		for (let said of [accepted, declined, waiting]) {
			expect(said.length, said).toBeLessThanOrEqual(FITS.said);
		}
		for (let [index, tale] of TALES[id].entries() as Iterable<[number, Tale]>) {
			let { ask = "", met, thanks = "" } = tales[TALE_KEYS[index]!] as Texts;
			expect(ask.includes("{$name}"), ask).toBe(tale.kind === "foe");
			expect(met !== undefined).toBe(tale.kind === "meet" || tale.kind === "deliver");
			expect(ask.replaceAll("{$name}", LONGEST).length, ask).toBeLessThanOrEqual(FITS.ask);
			for (let said of [met ?? "", thanks]) {
				expect(said.replaceAll("{$name}", LONGEST).length, said).toBeLessThanOrEqual(FITS.said);
			}
		}
	});

	test("everybody who wants to be taken to a floor says so, and why once they are there", () => {
		expect(Object.keys(texts.escorts)).toEqual([...TRAVELERS]);
		for (let { accepted, arrived, ask, waiting } of Object.values(texts.escorts)) {
			expect(ask).toContain("{$floor}");
			for (let asked of [ask, arrived]) expect(asked.length, asked).toBeLessThanOrEqual(FITS.ask);
			for (let said of [accepted, waiting])
				expect(said.length, said).toBeLessThanOrEqual(FITS.said);
		}
	});

	test("every thing and stranger has a name", () => {
		expect(Object.keys(texts.things)).toEqual([...THINGS]);
		expect(Object.keys(texts.strangers)).toEqual([...STRANGERS]);
	});
});

describe.each(LANGUAGES)("what there is to do, in %s", (language) => {
	let t = translatorFor(language);
	let goals: RequestGoal[] = [
		{ kind: "foe", species: "skeleton", name: "Dramok" },
		{
			kind: "foe",
			species: "spider",
			name: "Dramok",
			title: { id: "known.danger", place: "mine" },
		},
		...PARTS.map((part) => ({ kind: "bring", part, species: "skeleton", count: 3 }) as const),
		...THINGS.map((thing) => ({ kind: "find", thing }) as const),
		...STRANGERS.map((who) => ({ kind: "meet", who }) as const),
		{ kind: "deliver", thing: "boots", who: "rufo" },
		...TRAVELERS.map((who) => ({ kind: "escort", who }) as const),
	];

	test.each(goals)("%o", (goal) => {
		let request: Request = { id: "r", from: "neighbor-5", tale: 1, floor: 7, goal, pay: 40 };
		let taken = { ...request, spot: null, isDone: true };
		let told = [
			goalText(t, request),
			headwayText(t, readyProgress(), taken),
			askText(t, request),
			metText(t, request),
			...(["accepted", "declined", "waiting", "thanks"] as const).map((says) =>
				requestText(t, { person: "neighbor-5", line: 0, request: { ...request, says } }),
			),
			requestNotice({ kind: "request-paid", request })!(t),
			...(goal.kind === "bring"
				? [requestNotice({ kind: "gathered", request, count: 2 })!(t)]
				: []),
			...(goal.kind === "foe" ? [] : [requestNotice({ kind: "request-done", request })!(t)]),
		];
		for (let text of told) {
			expect(text).toBeTruthy();
			expect(text).not.toMatch(/[{}]|[a-z]\.[a-z]|undefined/);
		}
		expect(goalText(t, request)).toContain("7");
		if (goal.kind === "foe") expect(goalText(t, request)).toContain("Dramok");
	});
});

describe.each(LANGUAGES)("a trip with somebody that ends early, in %s", (language) => {
	let t = translatorFor(language);

	test.each(["hurt", "returned", "fell"] as const)("%s", (end) => {
		let goal = { kind: "escort", who: "neighbor-5" } as const;
		let request: Request = { id: "r", from: "neighbor-5", tale: 1, floor: 7, goal, pay: 40 };
		let told = requestNotice({ kind: "request-failed", request, end })!(t);
		expect(told).toContain("Berta");
		expect(told).not.toMatch(/[{}]|[a-z]\.[a-z]|undefined/);
	});
});
