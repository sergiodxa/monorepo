/**
 * An outbreak and the job accepted against it, night after night in the game itself: the outbreak is still
 * there on the job's last day, and is left to chance when nobody has accepted one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { readyProgress } from "../../../test/game";
import { Game, NO_CONTROLS } from "../engine";
import { takeJob } from "../jobs";

import type { Stirring } from "./state";

import { containmentJobs, takeContainment } from "./outbreaks";

/** Sleeps in the bed of the home, which passes a day. */
function sleep(game: Game): void {
	let bed = game.room.fixtures.find(({ kind }) => kind === "bed")!;
	Object.assign(game.hero, { x: bed.x, y: bed.y });
	game.step(NO_CONTROLS);
	game.step({ ...NO_CONTROLS, dodge: true });
}

/** Whether an outbreak from day 9 is still there after the nights a job taken on day 10 lasts. */
function lastsTheJob(seed: number, isAccepted: boolean): boolean {
	let game = new Game(seed, { ...readyProgress(), god: "tyr", day: 10, deepest: 5 });
	let { progress } = game;
	let outbreak: Stirring = {
		id: "outbreak-9",
		kind: "outbreak",
		floor: 3,
		species: "treant",
		since: 9,
		isKnown: true,
		isPosted: false,
	};
	progress.economy = { ...progress.economy, stirrings: [outbreak] };
	let [job] = containmentJobs(progress);
	if (isAccepted) {
		takeJob(progress, job!);
		progress.economy = takeContainment(progress.economy, job!);
	}
	for (let night = progress.day; night < job!.due; night++) sleep(game);
	expect(progress.day).toBe(job!.due);
	return progress.economy.stirrings.some(({ id }) => id === outbreak.id);
}

test("an outbreak lasts through the job accepted against it, and only by chance without one", () => {
	let seeds = Array.from({ length: 20 }, (_, index) => index + 1);
	expect(seeds.filter((seed) => !lastsTheJob(seed, true))).toEqual([]);
	expect(seeds.filter((seed) => !lastsTheJob(seed, false))).not.toEqual([]);
});
