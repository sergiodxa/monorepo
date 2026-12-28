/**
 * Matches between computers for the tests, which play whole minutes of both games.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PackSource } from "~/app/services/engine/pack";

import { Match } from "~/app/services/engine/match";

import { packOf } from "./arena";

/** A match between computers, with the first two factions of a pack. */
export function matchOf(source: PackSource, seed = "tests"): Match {
	let [one, two] = Object.keys(source.factions);
	return Match.create(packOf(source), {
		seed,
		size: 56,
		players: [
			{ faction: one!, computer: "normal" },
			{ faction: two!, computer: "normal" },
		],
	});
}

/** Lets minutes of a match go by. */
export function play(match: Match, minutes: number): void {
	for (let tick = 0; tick < minutes * 1200; tick++) match.step();
}
