/**
 * The balance, measured on scripted players of different quality over several seeds: what each earns, how
 * many get out alive, and how long there is something to watch.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Outcome, Player } from "~/app/test/simulation-players";

import { PLAYERS, playGame } from "~/app/test/simulation-players";

/** Milliseconds a test may take: each plays two hours of the game, on a machine that may be busy. */
const PATIENCE = 30_000;

describe("the first balance", { timeout: PATIENCE }, () => {
	let measured = new Map<Player, ReturnType<typeof play>>();

	/** The games of a player, played once for every test that reads them. */
	function measure(player: Player): ReturnType<typeof play> {
		let known = measured.get(player) ?? play(player);
		measured.set(player, known);
		return known;
	}

	/** Plays ten minutes over several seeds and adds everything up. */
	function play(player: Player): Outcome & { start: number; runs: number } {
		let runs = Array.from({ length: 12 }, (_, index) => playGame(`balance-${index}`, player, 10));
		let sum = (read: (run: Outcome) => number) => runs.reduce((total, run) => total + read(run), 0);
		return {
			runs: runs.length,
			start: 200 * runs.length,
			groups: sum((run) => run.groups),
			people: sum((run) => run.people),
			killed: sum((run) => run.killed),
			escaped: sum((run) => run.escaped),
			stolen: sum((run) => run.stolen),
			drained: sum((run) => run.drained),
			lost: sum((run) => run.lost),
			ether: sum((run) => run.ether),
			worth: sum((run) => run.worth),
			emptied: sum((run) => run.emptied),
			floors: sum((run) => run.floors),
			full: sum((run) => run.full),
			visits: runs.flatMap((run) => run.visits).toSorted((a, b) => a - b),
		};
	}

	test("a dungeon with nothing in it loses its éter and kills nobody", () => {
		let outcome = measure(PLAYERS.nothing);
		expect(outcome.killed).toBe(0);
		expect(outcome.ether).toBeLessThan(outcome.start * 0.6);
	});

	test("a modest one kills some and lets most out", () => {
		let { killed, escaped } = measure(PLAYERS.modest);
		expect(killed / (killed + escaped)).toBeGreaterThan(0.1);
		expect(killed / (killed + escaped)).toBeLessThan(0.5);
	});

	test("a good one grows, and still lets people out", () => {
		let { killed, escaped, worth, start } = measure(PLAYERS.lair);
		expect(worth).toBeGreaterThan(start * 1.5);
		expect(killed / (killed + escaped)).toBeGreaterThan(0.4);
		expect(killed / (killed + escaped)).toBeLessThan(0.85);
	});

	test("a lair that only raises kills some, and falls in the end however long it waited", () => {
		let long = Array.from({ length: 6 }, (_, index) =>
			playGame(`balance-${index}`, PLAYERS.patient, 20),
		);
		let killed = long.reduce((total, run) => total + run.killed, 0);
		let escaped = long.reduce((total, run) => total + run.escaped, 0);
		let ether = long.reduce((total, run) => total + run.ether, 0);
		expect(killed).toBeGreaterThan(long.length);
		expect(killed / (killed + escaped)).toBeLessThan(0.4);
		expect(ether).toBeLessThan(200 * long.length * 0.6);
	});

	test("a strong lair gives time to watch what happens in it", () => {
		let { visits } = measure(PLAYERS.lair);
		expect(visits[Math.floor(visits.length / 2)]).toBeGreaterThan(55);
	});

	test("a visit lasts long enough to watch and does not drag on", () => {
		let visits = [...measure(PLAYERS.modest).visits, ...measure(PLAYERS.lair).visits].toSorted(
			(a, b) => a - b,
		);
		let middle = visits[Math.floor(visits.length / 2)] ?? 0;
		expect(middle).toBeGreaterThan(30);
		expect(middle).toBeLessThan(120);
		expect(visits.at(-1)).toBeLessThan(170);
	});
});
