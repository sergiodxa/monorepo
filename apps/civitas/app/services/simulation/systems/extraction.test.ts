/**
 * Tests for deposits in play: extractors draw a deposit down by whole units each day and sell what
 * they take, stop when it is empty, and may only be placed over a deposit the game has revealed;
 * a survey reveals what lies under an area for a price per hectare.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { Simulation } from "../engine";
import type { Building } from "../types";

import { DAY } from "../calendar";
import { checkDeposit } from "../commands";
import { toCentavos } from "../money";
import { RESOURCES, SURVEY_PRICE_PER_HECTARE, unitCost } from "../resources";
import { DEFAULT_SETTINGS } from "../settings";

/** The starter city with its pump turned into a quarry over a surveyed tosca deposit. */
function quarryCity(remaining: number): { sim: Simulation; quarry: Building } {
	let sim = createSmallWorld({}, { trackChanges: false });
	buildStarterUtilities(sim, layoutStarterCity(sim));
	let quarry = sim.world.buildings().find((building) => building.type === "waterPump");
	if (quarry === undefined) throw new Error("no pump in the starter city");
	quarry.type = "quarry";
	let { x, y, width, height } = quarry;
	sim.world.data.deposits = [
		{
			id: "dep-test",
			resource: "tosca",
			extent: [{ x, y, width, height }],
			depth: 6,
			remaining,
			grade: 0.7,
			surveyed: true,
		},
	];
	return { sim, quarry };
}

/** The test deposit's remaining stock. */
function remainingOf(sim: Simulation): number {
	return sim.world.data.deposits.find((deposit) => deposit.id === "dep-test")?.remaining ?? -1;
}

describe("extraction", () => {
	test("a quarry takes whole tonnes each day and its owner books the margin", () => {
		let { sim, quarry } = quarryCity(1_000_000);
		sim.advanceTo(10 * DAY);

		let taken = 1_000_000 - remainingOf(sim);
		expect(taken).toBeGreaterThan(0);
		expect(taken).toBeLessThanOrEqual(10 * 120);
		expect(Number.isInteger(taken)).toBe(true);
		let tosca = RESOURCES.tosca;
		if (tosca === undefined) throw new Error("no tosca");
		let deposit = { ...sim.world.data.deposits[0]!, depth: 6 };
		let margin = tosca.price * 0.7 - unitCost(tosca, deposit);
		let booked = sim.world.data.ledger.current[quarry.owner]?.extraction ?? 0;
		expect(Math.abs(booked - toCentavos(taken * margin))).toBeLessThanOrEqual(10);
	});

	test("a deposit runs out and yields nothing more", () => {
		let { sim } = quarryCity(150);
		sim.advanceTo(5 * DAY);

		expect(remainingOf(sim)).toBe(0);
		sim.advanceTo(6 * DAY);
		expect(remainingOf(sim)).toBe(0);
	});

	test("an extractor may stand only over a revealed deposit of its resource", () => {
		let sim = createSmallWorld({ settings: { ...DEFAULT_SETTINGS, resourceDiscovery: "survey" } });
		let quarry = sim.world.content.buildings.quarry;
		if (quarry === undefined) throw new Error("no quarry type");
		let tosca = sim.world.data.deposits.find((deposit) => deposit.resource === "tosca");
		if (tosca === undefined) throw new Error("no tosca deposit");
		let [area] = tosca.extent;
		if (area === undefined) throw new Error("tosca has no extent");
		let footprint = { x: area.x, y: area.y, width: 2, height: 2 };

		let hidden = checkDeposit(sim.world, quarry, footprint);
		expect(isFailure(hidden) && hidden.error.code).toBe("no-deposit");
		expect(isSuccess(sim.execute({ type: "survey", actor: sim.player, area: footprint }))).toBe(
			true,
		);
		expect(isSuccess(checkDeposit(sim.world, quarry, footprint))).toBe(true);
	});

	test("a survey charges per hectare and reveals only what lies under it", () => {
		let sim = createSmallWorld({ settings: { ...DEFAULT_SETTINGS, resourceDiscovery: "survey" } });
		let tosca = sim.world.data.deposits.find((deposit) => deposit.resource === "tosca");
		let clay = sim.world.data.deposits.find((deposit) => deposit.resource === "clay");
		let area = tosca?.extent[0];
		if (area === undefined || clay === undefined) throw new Error("missing deposits");
		let survey = { x: area.x, y: area.y, width: 2, height: 2 };
		let account = sim.world.data.governments[sim.player]?.account ?? "";
		let before = sim.world.balance(account);

		sim.execute({ type: "survey", actor: sim.player, area: survey });

		let hectares = (4 * sim.world.data.config.tileSizeMeters ** 2) / 10_000;
		expect(before - sim.world.balance(account)).toBe(
			toCentavos(hectares * SURVEY_PRICE_PER_HECTARE),
		);
		let after = (id: string) => sim.world.data.deposits.find((deposit) => deposit.id === id);
		expect(after(tosca!.id)?.surveyed).toBe(true);
		expect(after(clay.id)?.surveyed).toBe(false);
	});
});
