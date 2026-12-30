/**
 * The screen of the jobs tells all there is to know of the one taken and of the favors under way, and what
 * to do when there is none.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { expect, test } from "vitest";

import type { Progress } from "~/app/services/game/types";

import { newProgress } from "~/app/services/game/start";
import { LANGUAGES, translatorFor } from "~/app/services/play/language";
import { readyProgress } from "~/app/test/game";

import { JobsMenu } from "./jobs-menu";

/** The words of the screen for a playthrough, without the markup. */
async function wordsOf(progress: Progress, language: "en" | "es" = "en"): Promise<string> {
	let t = translatorFor(language);
	let html = await renderToString(<JobsMenu id="jobs" t={t} seed={7} progress={progress} />);
	return html.replaceAll(/<style[\s\S]*?<\/style>/g, "").replaceAll(/<[^>]+>/g, " ");
}

/** A playthrough on day 3 with a hunt of twelve skeletons until day 5. */
function hunting(done: number): Progress {
	let progress = Object.assign(readyProgress(), { day: 3, deepest: 5 });
	let goal = { kind: "hunt", species: "skeleton", count: 12 } as const;
	progress.jobs.taken = { id: "3-1", goal, pay: 120, done, due: 5 };
	return progress;
}

test("a job says how much is done, how long is left and what it pays", async () => {
	let words = await wordsOf(hunting(3));

	expect(words).toContain("Hunt 12");
	expect(words).toContain("3/12");
	expect(words).toContain("2 days left.");
	expect(words).toContain("Pay: 120 coins");
	expect(words).not.toContain("get paid");
});

test("a job already done says where to get paid, and its last day has no days left", async () => {
	let words = await wordsOf(Object.assign(hunting(12), { day: 5 }));

	expect(words).toContain("get paid at the Guild");
	expect(words).toContain("Today is the last day");
	expect(words).not.toContain("left.");
});

test("without a job it says how to get one, first of all by signing up", async () => {
	expect(await wordsOf(readyProgress())).toContain("You have none.");
	expect(await wordsOf(newProgress())).toContain("sign up at the Guild");
});

test("a favor is listed with who asked, what is left and its pay", async () => {
	let progress = readyProgress();
	progress.requests.taken = [
		{
			id: "favor",
			from: "neighbor-1",
			tale: 0,
			floor: 6,
			goal: { kind: "bring", part: "fang", species: "spider", count: 4 },
			pay: 90,
			spot: null,
			isDone: false,
		},
	];
	for (let language of LANGUAGES) {
		let words = await wordsOf(progress, language);
		expect(words).toContain("90");
		expect(words).not.toMatch(/\b(jobs|requests|people)\.[a-z]+/);
	}
});
