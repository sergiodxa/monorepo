/**
 * Opens the bestiary of a playthrough that began before there was one, so somebody who went down many
 * floors finds the foes that live on them instead of a book of strangers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Progress } from "../types";

import { BOSS_OF } from "../foes/bosses";
import { SPECIES } from "../types";
import { DEPTHS } from "../world/balance";
import { bossRuleOf } from "../world/dungeon";

import type { Bestiary } from "./state";

import { homeOf, rarityOf } from "./lore";
import { askFor, meetSpecies, newBestiary, noteFallen } from "./state";

/** What an older playthrough kept that proves which foes it met. */
type Proof = Pick<Progress, "deepest" | "findings" | "jobs" | "requests" | "rivals" | "world">;

/**
 * The bestiary of a playthrough from before there was one. It has what its save proves: a boss that fell,
 * what a hit told, the rivals that wait and what was asked for. The common foes of every floor it reached
 * count as met there, with none beaten and nothing learned.
 */
export function bestiaryFrom(seed: number, progress: Proof): Bestiary {
	let { findings, jobs, requests, rivals, world } = progress;
	let bestiary = newBestiary();
	for (let species of SPECIES) {
		if (rarityOf(species) !== "common") continue;
		let met = homeOf(seed, progress, species);
		if (met.length > 0) meetSpecies(bestiary, species, null).met = [...met];
	}
	for (let { species } of findings) meetSpecies(bestiary, species, null);
	for (let { floor } of world.bosses) {
		meetSpecies(bestiary, BOSS_OF[bossRuleOf(seed, floor, world)], floor).beaten++;
	}
	for (let species of world.trophies) {
		let page = meetSpecies(bestiary, species, null);
		page.beaten = Math.max(1, page.beaten);
	}
	if (world.story.guardian !== "unmet") {
		let page = meetSpecies(bestiary, "forerunner", DEPTHS.last);
		if (world.story.guardian === "home") page.beaten = 1;
	}
	for (let { floor, species } of rivals.waiting) meetSpecies(bestiary, species, floor);
	let { taken } = jobs;
	if (taken?.goal.kind === "hunt") {
		let { species } = taken.goal;
		askFor(bestiary, species);
		if (taken.done > 0) {
			let page = meetSpecies(bestiary, species, null);
			page.beaten = Math.max(page.beaten, taken.done);
		}
	}
	for (let { floor, goal, isDone } of requests.taken) {
		if (goal.kind !== "foe") continue;
		let { name, species, title } = goal;
		askFor(bestiary, species);
		if (!isDone) continue;
		let page = meetSpecies(bestiary, species, floor);
		page.beaten++;
		page.champions++;
		noteFallen(bestiary, { kind: "wanted", name, title, species, floor, wins: 0, day: null });
	}
	return bestiary;
}
