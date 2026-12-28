/**
 * Whole games played by scripted players: the same seed replays the same game, long games keep the world in
 * order, and a player who never stops changing the dungeon traps nobody.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { Player } from "~/app/test/simulation-players";

import { createInspector } from "~/app/test/simulation-inspector";
import { drawOrder, PLAYERS, playGame } from "~/app/test/simulation-players";

import { Simulation } from "./simulation";
import { STEPS_PER_SECOND } from "./types";

/** Milliseconds a test may take: each plays an hour of the game, on a machine that may be busy. */
const PATIENCE = 30_000;

describe("determinism", { timeout: PATIENCE }, () => {
	test("the same seed and orders play the same game, and another seed plays another", () => {
		let record = (seed: string) => {
			let lines: string[] = [];
			playGame(seed, PLAYERS.lair, 4, (world, events) => {
				for (let event of events) lines.push(`${world.step} ${JSON.stringify(event)}`);
				if (world.step % 600 === 0) lines.push(JSON.stringify(world));
			});
			return lines.join("\n");
		};
		expect(record("one")).toBe(record("one"));
		expect(record("one")).not.toBe(record("two"));
	});
});

/** The players who never go down. */
const ONE_FLOOR = Object.values<Player>(PLAYERS).filter((player) => !player.descents);

describe("a long game", { timeout: PATIENCE }, () => {
	test.each(["soak-1", "soak-2", "soak-3", "soak-4"])(
		"keeps the world in order with seed %s",
		(seed) => {
			for (let player of ONE_FLOOR) {
				let outcome = playGame(seed, player, 15, createInspector());
				expect(outcome.visits.length).toBeGreaterThan(8);
				expect(outcome.people - outcome.killed - outcome.escaped).toBeLessThanOrEqual(12);
			}
		},
	);
});

describe("a player who never stops changing the dungeon", () => {
	test.each(["chaos-1", "chaos-2", "chaos-3", "chaos-4", "chaos-5"])(
		"traps nobody with seed %s",
		(seed) => {
			let random = createRandom(seed);
			let simulation = new Simulation(seed);
			let inspect = createInspector();
			for (let x = 1; x < simulation.world.core.x; x++) simulation.order({ do: "dig", x, y: 12 });
			for (let step = 0; step < 8 * 60 * STEPS_PER_SECOND; step++) {
				if (step % 20 === 0) {
					let order = drawOrder(random, simulation.world.floors);
					let answer = simulation.check(order);
					expect(simulation.order(order)).toBe(answer);
				}
				simulation.step();
				inspect(simulation.world);
			}
			expect(simulation.world.tally.groups).toBeGreaterThan(3);
		},
	);
});
