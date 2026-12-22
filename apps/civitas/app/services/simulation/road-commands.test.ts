/**
 * Tests for the commands on road segments: building a chosen design, widening and narrowing a
 * segment, tolls and handing a segment to another government, each refused when the actor does
 * not own the segment.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { Command, RejectionCode } from "./commands";
import type { Simulation } from "./engine";

import { ROAD } from "./catalog";
import { toCentavos } from "./money";
import { DEFAULT_SETTINGS } from "./settings";

/** The rejection code `sim` gives `command`, or null when it is accepted. */
function rejection(sim: Simulation, command: Command): RejectionCode | null {
	let result = sim.execute(command);
	return isFailure(result) ? result.error.code : null;
}

/** A world with a five-tile road of `design` laid clear of the highway, and its segment id. */
function withRoad(design?: string): { sim: Simulation; segment: string; row: number } {
	let sim = createSmallWorld();
	let row = sim.world.data.config.height / 2 - 3;
	let built = sim.execute({
		type: "build-road",
		actor: sim.player,
		from: { x: 2, y: row },
		to: { x: 6, y: row },
		...(design === undefined ? {} : { design }),
	});
	if (!isSuccess(built)) throw new Error("The test road was refused");
	let [segment] = sim.world.network().segmentsAt({ x: 4, y: row });
	if (segment === undefined) throw new Error("The test road has no segment");
	return { sim, segment, row };
}

describe("build-road", () => {
	test("lays exactly the lines it is told, charging for those alone", () => {
		let sim = createSmallWorld();
		let row = sim.world.data.config.height / 2 - 3;
		let account = sim.world.data.governments[sim.player]?.account ?? "";
		let before = sim.world.balance(account);
		let built = sim.execute({
			type: "build-road",
			actor: sim.player,
			from: { x: 2, y: row },
			to: { x: 6, y: row },
			lines: ["electricity", "gas"],
		});
		if (!isSuccess(built)) throw new Error("The test road was refused");
		let price = sim.world.data.config.prices.road;
		expect(before - sim.world.balance(account)).toBe(toCentavos((5 * price * (22 + 6 + 8)) / 22));
		let tile = { x: 4, y: row };
		expect(sim.world.utilityLayer("electricity").get(tile)).not.toBe(0);
		expect(sim.world.utilityLayer("gas").get(tile)).not.toBe(0);
		expect(sim.world.utilityLayer("water").get(tile)).toBe(0);
		expect(sim.world.utilityLayer("internet").get(tile)).toBe(0);
	});

	test("lays no line the game has switched off, and refuses a network it does not know", () => {
		let sim = createSmallWorld({ settings: { ...DEFAULT_SETTINGS, gas: "off" } });
		let row = sim.world.data.config.height / 2 - 3;
		let road = (lines: string[]): Command => ({
			type: "build-road",
			actor: sim.player,
			from: { x: 2, y: row },
			to: { x: 6, y: row },
			lines,
		});
		expect(rejection(sim, road(["telegraph"]))).toBe("unknown-network");
		expect(rejection(sim, road(["gas", "water"]))).toBeNull();
		expect(sim.world.utilityLayer("gas").get({ x: 4, y: row })).toBe(0);
		expect(sim.world.utilityLayer("water").get({ x: 4, y: row })).not.toBe(0);
	});

	test("lays the chosen design at its price per metre against a street's", () => {
		let street = withRoad();
		let avenue = withRoad("avenue-4");
		let price = (sim: Simulation) => sim.world.data.config.prices.road;
		let spent = (sim: Simulation) =>
			toCentavos(street.sim.world.data.config.startingFunds) -
			sim.world.balance(sim.world.data.governments[sim.player]?.account ?? "");

		let lines = (sim: Simulation) => (price(sim) * (6 + 9)) / 22;
		expect(spent(street.sim)).toBe(toCentavos(5 * (price(street.sim) + lines(street.sim))));
		let avenuePerTile = (price(avenue.sim) * 48) / 22 + lines(avenue.sim);
		expect(spent(avenue.sim)).toBe(toCentavos(5 * avenuePerTile));
		expect(avenue.sim.world.layers.transport.get({ x: 4, y: avenue.row })).toBe(ROAD.avenue);
		expect(avenue.sim.world.data.roads.segments[avenue.segment]?.design).toBe("avenue-4");
	});

	test("refuses a design the catalog lacks", () => {
		let sim = createSmallWorld();
		let row = sim.world.data.config.height / 2 - 3;
		let command: Command = {
			type: "build-road",
			actor: sim.player,
			from: { x: 2, y: row },
			to: { x: 6, y: row },
			design: "maglev",
		};
		expect(rejection(sim, command)).toBe("unknown-design");
	});
});

describe("upgrade-road", () => {
	test("widens a segment for the difference in price and keeps its id", () => {
		let { sim, segment, row } = withRoad();
		let account = sim.world.data.governments[sim.player]?.account ?? "";
		let before = sim.world.balance(account);

		let result = sim.execute({
			type: "upgrade-road",
			actor: sim.player,
			segment,
			design: "avenue-4",
		});

		expect(isSuccess(result)).toBe(true);
		let price = sim.world.data.config.prices.road;
		expect(before - sim.world.balance(account)).toBe(toCentavos((5 * price * 26) / 22));
		expect(sim.world.data.roads.segments[segment]?.design).toBe("avenue-4");
		expect(sim.world.layers.transport.get({ x: 2, y: row })).toBe(ROAD.avenue);
	});

	test("narrows a segment for free", () => {
		let { sim, segment } = withRoad("avenue-4");
		let account = sim.world.data.governments[sim.player]?.account ?? "";
		let before = sim.world.balance(account);
		sim.execute({ type: "upgrade-road", actor: sim.player, segment, design: "street-2" });
		expect(sim.world.balance(account)).toBe(before);
		expect(sim.world.data.roads.segments[segment]?.design).toBe("street-2");
	});

	test("refuses a missing segment and one the actor does not own", () => {
		let sim = createSmallWorld();
		let row = sim.world.data.config.height / 2;
		let [highway] = sim.world.network().segmentsAt({ x: 3, y: row });
		let upgrade = (segment: string): Command => ({
			type: "upgrade-road",
			actor: sim.player,
			segment,
			design: "motorway-8",
		});
		expect(rejection(sim, upgrade("rs-missing"))).toBe("segment-not-found");
		expect(rejection(sim, upgrade(highway ?? ""))).toBe("not-owner");
	});
});

describe("set-road-toll", () => {
	test("sets a toll the owner collects, survives an extension, and clears it", () => {
		let { sim, segment, row } = withRoad();
		let toll = { car: 150, truck: 400 };
		expect(rejection(sim, { type: "set-road-toll", actor: sim.player, segment, toll })).toBeNull();
		let account = sim.world.data.governments[sim.player]?.account;
		expect(sim.world.data.roads.segments[segment]?.toll).toEqual({ ...toll, collector: account });

		sim.execute({
			type: "build-road",
			actor: sim.player,
			from: { x: 7, y: row },
			to: { x: 8, y: row },
		});
		expect(sim.world.data.roads.segments[segment]?.toll?.car).toBe(150);

		sim.execute({ type: "set-road-toll", actor: sim.player, segment, toll: null });
		expect(sim.world.data.roads.segments[segment]?.toll).toBeUndefined();
	});

	test("refuses a negative or fractional toll", () => {
		let { sim, segment } = withRoad();
		let toll = { car: -1, truck: 2.5 };
		expect(rejection(sim, { type: "set-road-toll", actor: sim.player, segment, toll })).toBe(
			"invalid-toll",
		);
	});
});

describe("transfer-road", () => {
	test("hands a segment over, after which the old owner can no longer change it", () => {
		let { sim, segment } = withRoad();
		let other = Object.keys(sim.world.data.governments).find((id) => id !== sim.player) ?? "";

		expect(
			rejection(sim, { type: "transfer-road", actor: sim.player, segment, to: other }),
		).toBeNull();
		expect(sim.world.data.roads.segments[segment]?.owner).toBe(other);
		expect(
			rejection(sim, { type: "upgrade-road", actor: sim.player, segment, design: "avenue-4" }),
		).toBe("not-owner");
	});
});

describe("road changes", () => {
	test("report every segment a command creates, changes or removes", () => {
		let { sim, segment, row } = withRoad();
		sim.world.changes.flush();

		let toll = { car: 100, truck: 300 };
		sim.execute({ type: "set-road-toll", actor: sim.player, segment, toll });
		let tolled = sim.world.changes.flush().find((change) => change.type === "road-segment");
		expect(tolled).toMatchObject({ segment: { id: segment, toll: { car: 100 } } });

		sim.execute({ type: "demolish", actor: sim.player, x: 4, y: row });
		let split = sim.world.changes.flush().filter((change) => change.type === "road-segment");
		expect(split).toHaveLength(2);

		sim.execute({ type: "demolish", actor: sim.player, x: 3, y: row });
		let types = sim.world.changes.flush().map((change) => change.type);
		expect(types).toContain("road-segment-removed");
		expect(types).toContain("road-node-removed");
	});
});
