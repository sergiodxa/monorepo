/**
 * Tests for splitting a network for the flow and for crossings: each segment carries its
 * design's capacity and loss over its length, and a node where two owners' lines meet is a
 * crossing a service contract could use.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import { componentParts, crossings } from "./utility-components";

describe("componentParts", () => {
	test("a segment carries its design's capacity and loses its loss per km over its length", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let row = sim.world.data.config.height / 2 - 4;
		let built = sim.execute({
			type: "build-line",
			actor: sim.player,
			network: "electricity",
			from: { x: 2, y: row },
			to: { x: 12, y: row },
		});
		if (!isSuccess(built)) throw new Error("The test line was refused");
		let graph = sim.world.utilityNetwork("electricity");
		let parts = componentParts(
			"electricity",
			graph,
			sim.world.data.utilities.electricity,
			sim.world.data.config.tileSizeMeters,
		);
		let component = graph.componentOf({ x: 5, y: row });
		let [segment] = parts.get(component ?? -1)?.segments ?? [];
		let km = (10 * sim.world.data.config.tileSizeMeters) / 1_000;
		expect(segment).toMatchObject({ capacity: 100_000 });
		expect(segment?.loss).toBeCloseTo(0.01 * km);
		expect(parts.get(component ?? -1)?.nodes).toHaveLength(2);
	});
});

describe("crossings", () => {
	test("where the city's line meets the province's, either could supply the other", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let highway = sim.world.data.config.height / 2;
		let built = sim.execute({
			type: "build-line",
			actor: sim.player,
			network: "electricity",
			from: { x: 6, y: highway - 4 },
			to: { x: 6, y: highway },
		});
		if (!isSuccess(built)) throw new Error("The test line was refused");
		let found = crossings(sim.world, "electricity");
		let ours = found.filter((crossing) => [crossing.from, crossing.to].includes(sim.player));
		expect(ours).toHaveLength(1);
		expect(ours[0]?.capacity).toBe(100_000);
		expect(ours[0]?.component).toBe(
			sim.world.utilityNetwork("electricity").componentOf({ x: 6, y: highway }),
		);
	});
});
