/**
 * Tests for the river's basin upstream: the region's towns foul the river before it enters, the
 * province treats their sewage once a city co-funds a basin agreement, and old games keep the
 * river entering clean.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Command } from "./commands";

import { MONTH, YEAR } from "./calendar";
import { Simulation } from "./engine";
import {
	BACKGROUND_BOD,
	enteringBod,
	TREATED_AT_START,
	TREATED_BY_AGREEMENT,
	upstreamResidents,
	upstreamTreated,
} from "./river-basin";
import { riverGrade } from "./river-quality";

/** A new game on the growth seed, its sanitation stats as a city that treats its sewage. */
function game(): Simulation {
	let sim = Simulation.create({ seed: "growth", width: 512, height: 384 });
	sim.world.data.stats.sanitation = {
		sewered: 1000,
		cesspits: 0,
		overflowing: 0,
		worst: "",
		untreated: 0,
		collected: 250,
		overloaded: 0,
	};
	return sim;
}

/** Asks the province for a basin agreement paying `share` over `years`. */
function propose(sim: Simulation, share: number, years = 5) {
	let command: Command = {
		type: "propose-agreement",
		actor: sim.player,
		kind: "river-basin",
		share,
		years,
	};
	let result = sim.execute(command);
	if (isFailure(result)) throw new Error(`refused: ${JSON.stringify(result.error)}`);
	return Object.values(sim.world.data.agreements).find((each) => each.kind === "river-basin");
}

describe("the river's basin", () => {
	test("a new game's river comes in fair over a year, fouled by the towns upstream", () => {
		let sim = game();
		let readings: number[] = [];
		for (let month = 1; month <= 12; month++) {
			sim.advanceTo(month * MONTH);
			readings.push(enteringBod(sim.world));
		}
		let mean = readings.reduce((sum, bod) => sum + bod, 0) / readings.length;
		expect(upstreamResidents(sim.world)).toBeGreaterThan(1_000);
		expect(riverGrade(mean)).toBe("fair");
		expect(Math.max(...readings)).toBeLessThan(12);
	});

	test("a game from before upstream towns keeps its river entering clean", () => {
		let sim = game();
		sim.world.data.config.upstreamTowns = undefined;
		expect(upstreamResidents(sim.world)).toBe(0);
		expect(enteringBod(sim.world)).toBe(BACKGROUND_BOD);
	});

	test("the province turns a basin agreement down below a 30% share or while the city runs raw", () => {
		let short = game();
		expect(propose(short, 0.2)?.response?.reason).toBe("basin-share-short");

		let raw = game();
		let stats = raw.world.data.stats.sanitation;
		if (stats !== undefined) stats.untreated = 100;
		expect(propose(raw, 0.5)?.response?.reason).toBe("city-discharges-raw");
	});

	test("an agreed basin cleans the incoming river as its works go up, the city paying its share", () => {
		let sim = game();
		let before = enteringBod(sim.world);
		let agreed = enteringBod(sim.world, TREATED_BY_AGREEMENT);
		expect(agreed).toBeLessThan(before);
		let account = sim.world.data.governments[sim.player]?.account ?? "";
		let agreement = propose(sim, 0.3, 2);
		if (agreement?.kind !== "river-basin") throw new Error("no basin agreement");
		expect(agreement.status).toBe("active");
		expect(isFailure(sim.preview({ ...agreementCommand(sim), share: 0.5 }))).toBe(true);

		sim.world.data.time += YEAR;
		expect(upstreamTreated(sim.world)).toBeCloseTo(
			(TREATED_AT_START + TREATED_BY_AGREEMENT) / 2,
			6,
		);
		expect(enteringBod(sim.world)).toBeLessThan(before);

		let paid = sim.world.balance(account);
		sim.world.data.time -= YEAR;
		sim.advanceTo(sim.world.data.time + 2 * YEAR + MONTH);
		expect(agreement.status).toBe("ended");
		expect(upstreamTreated(sim.world)).toBeCloseTo(TREATED_BY_AGREEMENT, 6);
		expect(enteringBod(sim.world)).toBeCloseTo(enteringBod(sim.world, TREATED_BY_AGREEMENT), 9);
		expect(agreement.monthsPaid).toBe(24);
		expect(paid).toBeGreaterThan(0);
	});
});

/** A basin agreement request from the player, for previews. */
function agreementCommand(sim: Simulation): Extract<Command, { kind: "river-basin" }> {
	return {
		type: "propose-agreement",
		actor: sim.player,
		kind: "river-basin",
		share: 0.3,
		years: 5,
	};
}
