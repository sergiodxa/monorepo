/**
 * Tests for gas power plants: a gas plant runs before diesel, its owner buys the gas it burned
 * for what it delivered at the gas price, and no game with gas turned off can build one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { Simulation } from "../engine";
import type { GameSettings } from "../settings";

import { MONTH } from "../calendar";
import { BASE_WHOLESALE, gasPrice } from "../fuel";
import { toCentavos } from "../money";
import { DEFAULT_SETTINGS } from "../settings";

/** The default game with the oil price held at its base, so the gas price is known. */
const STEADY: GameSettings = { ...DEFAULT_SETTINGS, oilMarket: "steady" };

/** A starter city on a map with room for a gas turbine, its government funded to build one. */
function cityWithRoom(settings: GameSettings = STEADY): Simulation {
	let sim = createSmallWorld({ width: 64, height: 48, settings }, { trackChanges: false });
	buildStarterUtilities(sim, layoutStarterCity(sim));
	let account = sim.world.data.governments[sim.player]?.account ?? "";
	sim.world.transfer(sim.world.data.city.external, account, toCentavos(1_000_000_000), "grant");
	return sim;
}

/** Places a gas turbine at the first site, row by row, that the government may build on and lines reach. */
function placeTurbine(sim: Simulation): boolean {
	let graph = sim.world.utilityNetwork("electricity");
	let { width, height } = sim.world.data.config;
	for (let y = 0; y + 12 <= height; y++) {
		for (let x = 0; x + 12 <= width; x++) {
			if (graph.accessOf({ x, y, width: 12, height: 12 }) === null) continue;
			let command = {
				type: "place-building" as const,
				actor: sim.player,
				building: "gasTurbine",
				x,
				y,
			};
			if (isSuccess(sim.preview(command))) return isSuccess(sim.execute(command));
		}
	}
	return false;
}

describe("gas plants", () => {
	test("a gas turbine runs before diesel and its owner buys the gas it burned", () => {
		let sim = cityWithRoom();
		expect(placeTurbine(sim)).toBe(true);
		let turbine = sim.world.buildings().find((each) => each.type === "gasTurbine")!;
		sim.advanceTo(7 * MONTH);
		expect(turbine.status).toBe("operating");

		let meter = sim.world.data.meter.closed;
		let consumed = Object.values(meter.electricityByAccount).reduce((a, b) => a + b, 0);
		expect(consumed).toBeGreaterThan(0);
		expect(meter.dieselLitres?.[turbine.owner] ?? 0).toBe(0);
		expect(meter.importedKWh).toBe(0);
		let burned = meter.gasBurned?.[turbine.owner] ?? 0;
		expect(burned / consumed).toBeGreaterThan(0.276);
		expect(burned / consumed).toBeLessThan(0.3);
		expect(sim.world.data.ledger.previous[turbine.owner]?.["generation-gas"]).toBe(
			-toCentavos(burned * gasPrice()),
		);
	});

	test("gas follows the local fuel price in proportion", () => {
		expect(gasPrice()).toBeCloseTo(0.3, 10);
		expect(gasPrice(2 * BASE_WHOLESALE)).toBeCloseTo(0.6, 10);
	});

	test("a game with gas turned off cannot build a gas plant", () => {
		let sim = cityWithRoom({ ...STEADY, gas: "off" });
		expect(placeTurbine(sim)).toBe(false);
		let result = sim.preview({
			type: "place-building",
			actor: sim.player,
			building: "combinedCyclePlant",
			x: 0,
			y: 0,
		});
		expect(isSuccess(result) ? null : result.error.code).toBe("gas-off");
	});
});
