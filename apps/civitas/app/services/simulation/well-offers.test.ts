/**
 * The wells a town is offered: near its homes and on the richest ground it reaches, priced in
 * full and yielding what the ground there gives, so a riverless start is never a trap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Building } from "./types";

import { Simulation } from "./engine";
import { MIN_GROUNDWATER_YIELD } from "./groundwater";
import { wellAquifer } from "./hydrology";
import { toCentavos } from "./money";
import { waterSources } from "./water-sources";
import { wellOptions } from "./well-offers";

/** A new game, its player's government and its deep aquifer. */
function newGame(seed: string) {
	let sim = Simulation.create({ seed });
	let government = sim.world.data.governments[sim.player];
	let aquifer = wellAquifer(sim.world.data.aquifers);
	if (government === undefined || aquifer === undefined) throw new Error("no government");
	return { sim, government, aquifer };
}

test("offers each well near the homes and on the richest ground, cheapest per m³ first", () => {
	let { sim, government } = newGame("well-offers");
	let options = wellOptions(sim.world, government);
	let field = (choice: string) =>
		options.find((option) => option.building === "wellField" && option.choice === choice);

	expect(field("near")).toBeDefined();
	expect(field("richest")?.yield).toBeGreaterThanOrEqual(field("near")?.yield ?? Infinity);
	for (let option of options) {
		expect(option.cost).toBe(option.construction + option.main);
		expect(option.tenYears).toBe(option.cost + option.monthly * 120);
		expect(option.capacity).toBeCloseTo((option.building === "well" ? 80 : 1_000) * option.yield);
	}
	let perCubicMetre = options.map((option) => option.tenYears / option.capacity);
	expect(perCubicMetre).toEqual([...perCubicMetre].sort((a, b) => a - b));
});

test("a town on the poorest ground still affords its first water", () => {
	let { sim, government, aquifer } = newGame("well-offers");
	let map = aquifer.yields;
	if (map === undefined) return expect.fail("no yield grid");
	map.yields = map.yields.map((share) => (share > 0 ? MIN_GROUNDWATER_YIELD : 0));
	let treasury = sim.world.balance(government.account);
	let options = wellOptions(sim.world, government);
	let well = options.find((option) => option.building === "well" && option.choice === "near");

	expect(well?.capacity).toBeGreaterThan(0);
	expect(well?.cost).toBeLessThan(treasury * 0.05);
	let field = options.find((option) => option.building === "wellField");
	expect(field?.cost).toBeLessThan(treasury);
	expect(field?.cost).toBeLessThan(toCentavos(300_000));
});

test("a well draws the share its ground gives, and an older save's all draw alike", () => {
	let { sim, aquifer } = newGame("well-offers");
	let map = aquifer.yields;
	if (map === undefined) return expect.fail("no yield grid");
	map.yields = map.yields.map((share, index) => {
		if (share === 0) return 0;
		return index % 2 === 0 ? 1 : 0.5;
	});
	let rich = { x: map.cell / 2, y: map.cell / 2 };
	let poor = { x: map.cell * 1.5, y: map.cell / 2 };
	let place = (id: string, at: { x: number; y: number }) => {
		let building: Building = {
			id,
			type: "well",
			x: Math.floor(at.x),
			y: Math.floor(at.y),
			width: 1,
			height: 1,
			owner: "a-test",
			status: "operating",
			network: null,
			connected: false,
			service: { electricity: 1, water: 1 },
			residents: 0,
			workers: 0,
		};
		sim.world.addBuilding(building);
		return building;
	};
	let one = place("well-rich", rich);
	let two = place("well-poor", poor);
	let share = waterSources(sim.world).factor;

	expect(share(one).share / share(two).share).toBeCloseTo(2, 1);
	delete aquifer.yields;
	expect(waterSources(sim.world).factor(one).share).toBe(waterSources(sim.world).factor(two).share);
});
