/**
 * Whether going down is worth it: the same seeds played by who stays on one floor, who goes down to a second
 * and who digs down and never joins it. It has its own file because these games are the longest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeAll, describe, expect, test } from "vitest";

import type { Outcome, Player } from "~/app/test/simulation-players";

import { PLAYERS, playGame } from "~/app/test/simulation-players";

/** Milliseconds all the games may take, on a machine that may be busy. */
const PATIENCE = 90_000;

/** Plays twenty minutes over several seeds, and adds up the éter left and the share of time at the limit. */
function after(player: Player): { ether: number; full: number } {
	let runs = Array.from({ length: 6 }, (_, index) => playGame(`balance-${index}`, player, 20));
	let add = (read: (run: Outcome) => number) => runs.reduce((total, run) => total + read(run), 0);
	return { ether: add((run) => run.ether), full: add((run) => run.full) / runs.length };
}

describe("a second floor", () => {
	let joins = { ether: 0, full: 0 };

	beforeAll(() => {
		joins = after(PLAYERS.two);
	}, PATIENCE);

	test("leaves more éter than staying on one", { timeout: PATIENCE }, () => {
		expect(joins.ether).toBeGreaterThan(after(PLAYERS.lair).ether * 1.25);
	});

	test("leaves less when nobody ever joins it", { timeout: PATIENCE }, () => {
		expect(after(PLAYERS.sealed).ether).toBeLessThan(joins.ether * 0.8);
	});

	test("does not keep the core always full", () => {
		expect(joins.full).toBeLessThan(0.4);
	});
});
