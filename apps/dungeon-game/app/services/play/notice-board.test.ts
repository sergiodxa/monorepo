/**
 * The words of the board in the street, in both languages: what each notice tells, that an outbreak sends to
 * the counter for its job, and that every kind of request is told whole.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Stirring } from "~/app/services/game/economy/state";
import type { Notice } from "~/app/services/game/notices";
import type { RequestGoal } from "~/app/services/game/requests/state";

import { containmentJobs } from "~/app/services/game/economy/outbreaks";
import { startGame } from "~/app/test/game";

import { LANGUAGES, translatorFor } from "./language";
import { noticeWords } from "./notice-board";

/** A playthrough on day 6. */
function onDaySix() {
	return { ...startGame(7).progress, day: 6, deepest: 5 };
}

/** The notice of something that stirs. */
function noticeOf(kind: Stirring["kind"], change: Partial<Stirring> = {}): Notice {
	let id = `${kind}-7`;
	let species = kind === "wanderer" ? ("lantern-moth" as const) : ("spider" as const);
	let known = { isKnown: true, isPosted: false };
	let stirring: Stirring = { id, kind, floor: 4, species, since: 7, ...known, ...change };
	return { kind, id, floor: 4, stirring };
}

const GOALS: ReadonlyArray<RequestGoal> = [
	{ kind: "foe", species: "skeleton", name: "Dramok" },
	{ kind: "bring", part: "bone", species: "skeleton", count: 4 },
	{ kind: "find", thing: "cane" },
	{ kind: "meet", who: "teo" },
	{ kind: "deliver", thing: "bread", who: "elvira" },
	{ kind: "escort", who: "neighbor-2" },
];

describe.each(LANGUAGES)("in %s", (language) => {
	let t = translatorFor(language);

	test("the wanderer comes tomorrow, and is here on its day", () => {
		let notice = noticeOf("wanderer");
		let before = noticeWords(t, notice, onDaySix());
		let today = noticeWords(t, notice, { ...onDaySix(), day: 7 });
		expect(before.title).toBe(t("board.wanderer.tomorrow"));
		expect(today.title).toBe(t("board.wanderer.today"));
		expect(before.text).toContain("7");
		expect(before.text).toContain(t("economy.species.lantern-moth.one"));
	});

	test("an outbreak sends to the counter until its job is taken, and then says so", () => {
		let notice = noticeOf("outbreak");
		let progress = onDaySix();
		let [stirring] = "stirring" in notice ? [notice.stirring] : [];
		progress.economy.stirrings = [stirring!];
		let [job] = containmentJobs(progress);
		expect(noticeWords(t, notice, progress).text).toContain(t("board.outbreak.pays"));

		progress.jobs.taken = { ...job!, done: 0 };
		let taken = noticeWords(t, noticeOf("outbreak", { isPosted: true }), progress).text;
		expect(taken).toContain(t("board.outbreak.taken"));
		expect(taken).not.toContain(t("board.outbreak.pays"));
	});

	test.each(GOALS)("tells who asks for help and what for: $kind", (goal) => {
		let request = { id: "r", from: "neighbor-2", tale: 1, floor: 7, goal, pay: 40 } as const;
		let told = { kind: "request", id: "r", floor: 7, request } as const;
		let outside = noticeWords(t, { ...told, isAtGuild: false }, onDaySix());
		let inside = noticeWords(t, { ...told, isAtGuild: true }, onDaySix());
		expect(outside.title).toContain("Ramona");
		expect(`${outside.title} ${outside.text}`).not.toMatch(/[{}]|board\.|undefined/);
		expect(inside.text).toBe(`${outside.text} ${t("board.request.inside")}`);
	});
});

test("a feminine species has its own words in Spanish", () => {
	let t = translatorFor("es");
	expect(noticeWords(t, noticeOf("rare"), onDaySix()).text).toMatch(/^Hay una araña/);
	expect(noticeWords(t, noticeOf("rare", { species: "skeleton" }), onDaySix()).text).toMatch(
		/^Hay un esqueleto/,
	);
});
