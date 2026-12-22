/**
 * Tests for grid contracts: a contract substation supplies its network before diesel, bills its
 * owner each kWh at the contract's price, feeds every line along its edge, and opens only for a
 * large enough city or in the era that brings its interconnection.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { Simulation } from "../engine";

import { DAY, MONTH } from "../calendar";
import { edgeNodesOf } from "../utility-components";

/** Places `building` on the starter city's third block, answering the command's result. */
function placeOnBlock(sim: Simulation, building: string) {
	let area = layoutStarterCity(sim).blocks[2]!.area;
	return sim.execute({ type: "place-building", actor: sim.player, building, ...area });
}

/** The rejection code of a failed command, or null when it succeeded. */
function rejection(result: ReturnType<Simulation["execute"]>): string | null {
	return isFailure(result) ? result.error.code : null;
}

describe("grid contracts", () => {
	test("a contract supplies its network before diesel and bills its owner at its price", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let layout = layoutStarterCity(sim);
		buildStarterUtilities(sim, layout);
		let area = layout.blocks[2]!.area;
		expect(
			isSuccess(
				sim.execute({
					type: "place-building",
					actor: sim.player,
					building: "gridContractSmall",
					...area,
				}),
			),
		).toBe(true);
		let contract = sim.world.buildings().find((each) => each.type === "gridContractSmall")!;
		sim.advanceTo(MONTH + 5 * DAY);
		expect(contract.status).toBe("operating");

		let meter = sim.world.data.meter.current;
		let delivered = sim.world.data.stats.electricity.demand;
		expect(delivered).toBeGreaterThan(0);
		expect(meter.dieselLitres?.[contract.owner] ?? 0).toBe(0);
		expect(meter.importedKWh).toBe(0);
		expect(meter.contractCharges?.[contract.owner]).toBeGreaterThan(0);

		let charged = meter.contractCharges?.[contract.owner] ?? 0;
		let consumed = Object.values(meter.electricityByAccount).reduce((a, b) => a + b, 0);
		expect(charged / consumed).toBeGreaterThan(0.14);
		expect(charged / consumed).toBeLessThan(0.15);
	});

	test("the month's bill pays the region for what the contract delivered", () => {
		let sim = createSmallWorld({}, { trackChanges: true });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		expect(isSuccess(placeOnBlock(sim, "gridContractSmall"))).toBe(true);
		sim.advanceTo(3 * MONTH);
		let contract = sim.world.buildings().find((each) => each.type === "gridContractSmall")!;
		let paid = sim.world.data.ledger.previous[contract.owner]?.["electricity-contracts"] ?? 0;
		expect(paid).toBeLessThan(0);
	});

	test("a contract feeds every line node along its edge", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		expect(isSuccess(placeOnBlock(sim, "gridContractSmall"))).toBe(true);
		let contract = sim.world.buildings().find((each) => each.type === "gridContractSmall")!;
		let graph = sim.world.utilityNetwork("electricity");
		let nodes = edgeNodesOf(graph, sim.world.data.utilities.electricity, contract);
		expect(nodes.length).toBeGreaterThan(1);
	});

	test("contract M waits for a city of 30,000 and contract L for its era", () => {
		let small = createSmallWorld({}, { trackChanges: false });
		expect(rejection(placeOnBlock(small, "gridContractMedium"))).toBe("city-too-small");
		let large = createSmallWorld({}, { trackChanges: false });
		expect(rejection(placeOnBlock(large, "gridContractLarge"))).toBe("technology-unavailable");

		let grown = createSmallWorld({}, { trackChanges: false });
		grown.world.data.stats.population = 30_000;
		expect(rejection(placeOnBlock(grown, "gridContractMedium"))).not.toBe("city-too-small");
	});
});
