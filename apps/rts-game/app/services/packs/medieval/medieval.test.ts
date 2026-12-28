/**
 * Checks that the computer can play this game by itself, from its first workers to an attack.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { matchOf, play } from "~/app/test/computers";

import { MEDIEVAL } from ".";

test("two computers grow, learn and fight", { timeout: 30_000 }, () => {
	let match = matchOf(MEDIEVAL);
	let struck = 0;
	for (let minute = 0; minute < 18; minute++) {
		play(match, 1);
		struck += match.world.takeHappenings().filter(({ kind }) => kind === "struck").length;
	}
	for (let side of match.world.players.slice(1))
		expect(side.technologies.length).toBeGreaterThan(1);
	expect(struck).toBeGreaterThan(50);
});
