/**
 * Tests for laying, relaying and lifting utility lines by hand: a line keeps its design and owner
 * through later edits, buried designs stop at water, and each command is refused for a network,
 * design or segment the actor may not use.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import type { Command, RejectionCode } from "./commands";
import type { Simulation } from "./engine";
import type { Point } from "./geometry";

import { ROAD, TERRAIN } from "./catalog";
import { toCentavos } from "./money";

/** The rejection code `sim` gives `command`, or null when it is accepted. */
function rejection(sim: Simulation, command: Command): RejectionCode | null {
	let result = sim.execute(command);
	return isFailure(result) ? result.error.code : null;
}

/** What the player has spent since founding, in centavos. */
function spent(sim: Simulation): number {
	let account = sim.world.data.governments[sim.player]?.account ?? "";
	return toCentavos(sim.world.data.config.startingFunds) - sim.world.balance(account);
}

/** The electricity segment through `tile`, which the test expects to exist. */
function feederAt(sim: Simulation, tile: Point) {
	let [id] = sim.world.utilityNetwork("electricity").segmentsAt(tile);
	let segment = sim.world.data.utilities.electricity.segments[id ?? ""];
	if (segment === undefined) throw new Error(`No electricity line at ${tile.x},${tile.y}`);
	return segment;
}

/** A world with a five-tile feeder laid by hand on open land, clear of the highway. */
function withFeeder() {
	let sim = createSmallWorld();
	let row = sim.world.data.config.height / 2 - 4;
	let built = sim.execute({
		type: "build-line",
		actor: sim.player,
		network: "electricity",
		from: { x: 2, y: row },
		to: { x: 6, y: row },
	});
	if (!isSuccess(built)) throw new Error("The test line was refused");
	return { sim, row };
}

describe("build-line", () => {
	test("lays the network's first design on open land, owned by the builder, at its price", () => {
		let { sim, row } = withFeeder();
		let price = sim.world.data.config.prices.road;
		expect(spent(sim)).toBe(toCentavos((5 * price * 6) / 22));
		expect(sim.world.layers.transport.get({ x: 4, y: row })).toBe(ROAD.none);
		let segment = feederAt(sim, { x: 4, y: row });
		expect(segment).toMatchObject({ design: "feeder", placement: "buried", owner: sim.player });
		expect(sim.world.isFree({ x: 4, y: row, width: 1, height: 1 })).toBe(false);
	});

	test("a buried line stops at water and an overhead one crosses it", () => {
		let sim = createSmallWorld();
		let row = sim.world.data.config.height / 2 - 4;
		sim.world.setTile("terrain", { x: 4, y: row }, TERRAIN.water);
		let line = (design: string): Command => ({
			type: "build-line",
			actor: sim.player,
			network: "electricity",
			design,
			from: { x: 2, y: row },
			to: { x: 6, y: row },
		});
		expect(rejection(sim, line("feeder"))).toBe("unbuildable-terrain");
		expect(rejection(sim, line("transmission-line"))).toBeNull();
		expect(feederAt(sim, { x: 4, y: row })).toMatchObject({
			design: "transmission-line",
			placement: "overhead",
		});
	});

	test("a line drawn to a street joins the one under it without paying for its tiles", () => {
		let sim = createSmallWorld();
		let highway = sim.world.data.config.height / 2;
		let before = spent(sim);
		let built = sim.execute({
			type: "build-line",
			actor: sim.player,
			network: "electricity",
			from: { x: 4, y: highway - 4 },
			to: { x: 4, y: highway },
		});
		if (!isSuccess(built)) throw new Error("The test line was refused");
		let price = sim.world.data.config.prices.road;
		expect(spent(sim) - before).toBe(toCentavos((4 * price * 6) / 22));
		let graph = sim.world.utilityNetwork("electricity");
		expect(graph.componentOf({ x: 4, y: highway - 4 })).toBe(
			graph.componentOf({ x: 9, y: highway }),
		);
	});

	test("refuses a network or design the catalog lacks, and a building in the way", () => {
		let sim = createSmallWorld();
		let row = sim.world.data.config.height / 2 - 4;
		let line = {
			type: "build-line",
			actor: sim.player,
			from: { x: 2, y: row },
			to: { x: 6, y: row },
		};
		expect(rejection(sim, { ...line, network: "telegraph" } as Command)).toBe("unknown-network");
		expect(
			rejection(sim, { ...line, network: "electricity", design: "water-main" } as Command),
		).toBe("unknown-design");
		expect(
			rejection(sim, { type: "place-building", actor: sim.player, building: "park", x: 4, y: row }),
		).toBeNull();
		expect(rejection(sim, { ...line, network: "electricity" } as Command)).toBe("occupied");
	});
});

describe("upgrade-line", () => {
	test("relays a segment in a dearer design for the difference, and the design outlives later edits", () => {
		let { sim, row } = withFeeder();
		let segment = feederAt(sim, { x: 4, y: row });
		let before = spent(sim);
		let upgraded = sim.execute({
			type: "upgrade-line",
			actor: sim.player,
			network: "electricity",
			segment: segment.id,
			design: "transmission-line",
		});
		if (!isSuccess(upgraded)) throw new Error("The upgrade was refused");
		let price = sim.world.data.config.prices.road;
		expect(spent(sim) - before).toBe(toCentavos((5 * price * (40 - 6)) / 22));
		expect(feederAt(sim, { x: 4, y: row })).toMatchObject({
			design: "transmission-line",
			owner: sim.player,
		});

		let extended = sim.execute({
			type: "build-line",
			actor: sim.player,
			network: "electricity",
			from: { x: 7, y: row },
			to: { x: 9, y: row },
		});
		if (!isSuccess(extended)) throw new Error("The extension was refused");
		expect(feederAt(sim, { x: 4, y: row }).design).toBe("transmission-line");
		expect(feederAt(sim, { x: 8, y: row }).design).toBe("feeder");
	});

	test("refuses a segment the actor does not own, a missing one and another network's design", () => {
		let { sim, row } = withFeeder();
		let segment = feederAt(sim, { x: 4, y: row }).id;
		let upgrade = (fields: Partial<Extract<Command, { type: "upgrade-line" }>>): Command => ({
			type: "upgrade-line",
			actor: sim.player,
			network: "electricity",
			segment,
			design: "transmission-line",
			...fields,
		});
		expect(rejection(sim, upgrade({ actor: "g-ar" }))).toBe("not-owner");
		expect(rejection(sim, upgrade({ segment: "es-missing" }))).toBe("segment-not-found");
		expect(rejection(sim, upgrade({ design: "trunk-main" }))).toBe("unknown-design");
	});
});

describe("demolish with a network", () => {
	test("lifts only that network's line under a street, leaving the road and the other lines", () => {
		let sim = createSmallWorld();
		let row = sim.world.data.config.height / 2 - 3;
		let built = sim.execute({
			type: "build-road",
			actor: sim.player,
			from: { x: 2, y: row },
			to: { x: 6, y: row },
		});
		if (!isSuccess(built)) throw new Error("The test road was refused");
		let tile = { x: 6, y: row };
		let lifted = sim.execute({ type: "demolish", actor: sim.player, ...tile, network: "water" });
		if (!isSuccess(lifted)) throw new Error("The water line was not lifted");
		expect(sim.world.layers.transport.get(tile)).not.toBe(ROAD.none);
		expect(sim.world.utilityLayer("water").get(tile)).toBe(0);
		expect(sim.world.utilityLayer("electricity").get(tile)).not.toBe(0);
		expect(rejection(sim, { type: "demolish", actor: sim.player, ...tile, network: "water" })).toBe(
			"nothing-to-demolish",
		);
		expect(
			rejection(sim, { type: "demolish", actor: sim.player, ...tile, network: "telegraph" }),
		).toBe("unknown-network");
	});
});
