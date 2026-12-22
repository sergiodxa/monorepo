/**
 * Elections: D'Hondt against hand-computed tables, vote shares that follow approval within every
 * bloc's core vote, Buenos Aires renewing half its legislature every second October, and a save
 * restored before an election holding the same one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { Simulation } from "./engine";

import { MONTH, WEEK } from "./calendar";
import { dhondt, holdElections, voteShares } from "./elections";
import { Simulation as Engine } from "./engine";

const CITY = "g-ar-caba";

const CHAMBER = "c-ar-caba";

/** The Buenos Aires legislature of a new game. */
function legislature(sim: Simulation) {
	let chamber = sim.world.data.chambers[CHAMBER];
	if (chamber?.elections === undefined) throw new TypeError("no elected chamber");
	return { chamber, elections: chamber.elections };
}

/** Each bloc's seats, in the chamber's order. */
function seats(sim: Simulation) {
	return legislature(sim).chamber.blocs.map((bloc) => bloc.seats);
}

describe("D'Hondt", () => {
	test("allocates seats as the quotient table does", () => {
		let votes: Array<[string, number]> = [
			["a", 100_000],
			["b", 80_000],
			["c", 30_000],
			["d", 20_000],
		];

		expect([...dhondt(votes, 8)]).toEqual([
			["a", 4],
			["b", 3],
			["c", 1],
			["d", 0],
		]);
	});

	test("renews Buenos Aires's half legislature by its shares", () => {
		let shares: Array<[string, number]> = [
			["governing", 0.5],
			["moderate-opposition", 0.28],
			["hard-opposition", 0.22],
		];

		expect([...dhondt(shares, 30).values()]).toEqual([15, 8, 7]);
	});
});

describe("vote shares", () => {
	test("the executive's bloc takes its approval and the opposition splits the rest", () => {
		let { chamber, elections } = legislature(createSmallWorld({}, { trackChanges: false }));

		let shares = [...voteShares(chamber, elections.voteWeights, 0.5).values()];

		expect(shares[0]).toBeCloseTo(0.5);
		expect(shares[1]).toBeCloseTo(0.28);
		expect(shares[2]).toBeCloseTo(0.22);
	});

	test("every bloc keeps its core vote however approval moves", () => {
		let { chamber, elections } = legislature(createSmallWorld({}, { trackChanges: false }));

		expect(voteShares(chamber, elections.voteWeights, 0.02).get("governing")).toBeCloseTo(0.1);
		let landslide = voteShares(chamber, elections.voteWeights, 0.97);
		expect(landslide.get("governing")).toBeCloseTo(0.8);
		expect(landslide.get("hard-opposition")).toBeCloseTo(0.1);
	});
});

describe("elections", () => {
	test("a Buenos Aires game founded in 2025 elects half its legislature that October", () => {
		let { elections } = legislature(createSmallWorld({}, { trackChanges: false }));

		expect(elections.nextAt).toBe(9 * MONTH);
		expect(elections.classes.map((seatClass) => seatClass.endsAt)).toEqual([9 * MONTH, 33 * MONTH]);
		expect(elections.projection).toMatchObject({ at: 9 * MONTH, renewed: 30 });
		expect(elections.last).toBeNull();
	});

	test("a held election renews the class, records why seats moved, and schedules the next", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		sim.world.data.time = 9 * MONTH;
		sim.world.data.opinion.governments[CITY] = { approval: 0.5, components: {} };

		holdElections(sim.world);

		let { elections } = legislature(sim);
		expect(seats(sim)).toEqual([27, 18, 15]);
		expect(elections.last?.blocs[0]).toMatchObject({
			bloc: "governing",
			won: 15,
			lost: 12,
			seats: 27,
		});
		expect(elections.nextAt).toBe(33 * MONTH);
		expect(elections.classes.map((seatClass) => seatClass.endsAt)).toEqual([
			33 * MONTH,
			57 * MONTH,
		]);
		expect(elections.projection.at).toBe(33 * MONTH);
	});

	test("a government with low approval loses seats to the opposition", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		sim.world.data.time = 9 * MONTH;
		sim.world.data.opinion.governments[CITY] = { approval: 0.2, components: {} };

		holdElections(sim.world);

		expect(seats(sim)).toEqual([18, 24, 18]);
	});

	test("the projection follows approval before the election", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		sim.world.data.opinion.governments[CITY] = { approval: 0.2, components: {} };

		holdElections(sim.world);

		expect(legislature(sim).elections.projection.blocs.map((bloc) => bloc.seats)).toEqual([
			18, 24, 18,
		]);
		expect(seats(sim)).toEqual([24, 20, 16]);
	});

	test("a save restored before an election holds the same one", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		legislature(sim).elections.nextAt = WEEK;
		let restored = Engine.restore(sim.snapshot(), { trackChanges: false });

		sim.advanceTo(2 * WEEK);
		restored.advanceTo(2 * WEEK);

		expect(restored.world.data.chambers).toEqual(sim.world.data.chambers);
		expect(legislature(sim).elections.last).not.toBeNull();
	});
});
