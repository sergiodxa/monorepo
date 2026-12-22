/**
 * Tests for the well-run player: it serves the residents it has, keeps a year of upkeep in the
 * treasury, and grows the city past where the static grid town stops.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { DAY } from "~/app/services/simulation/calendar";
import { Simulation } from "~/app/services/simulation/engine";
import { layoutGridCity } from "~/app/services/simulation/opening";

import type { WellRunOptions } from "./player";

import { playMonth, playMonths, zoneMore } from "./player";

/** The grid town every test starts from, played for `months` by the well-run player. */
function played(months: number, options: WellRunOptions = {}) {
	let sim = Simulation.create({ seed: "well-run" }, { trackChanges: false });
	layoutGridCity(sim);
	let rejections = playMonths(sim, months, options);
	let world = sim.world;
	let account = world.data.governments[world.data.player.government]?.account ?? "";
	let owned = [...world.buildings()].filter((building) => building.owner === account);
	return { sim, world, account, owned, rejections };
}

test("the player opens a school and a clinic for the residents the grid town houses", () => {
	let { owned } = played(24);
	expect(owned.some((building) => building.type === "school")).toBe(true);
	expect(owned.some((building) => building.type === "clinic")).toBe(true);
}, 60_000);

test("the player keeps the treasury above zero while it builds", () => {
	let { world, account } = played(24);
	expect(world.balance(account)).toBeGreaterThan(0);
}, 60_000);

test("the player zones more blocks than the grid town started with", () => {
	let start = Simulation.create({ seed: "well-run" }, { trackChanges: false });
	layoutGridCity(start);
	let zonedAt = (sim: Simulation) => {
		let count = 0;
		let { zoning } = sim.world.layers;
		for (let y = 0; y < zoning.height; y++) {
			for (let x = 0; x < zoning.width; x++) if (zoning.get({ x, y }) !== 0) count++;
		}
		return count;
	};
	let { sim } = played(36);
	expect(zonedAt(sim)).toBeGreaterThan(zonedAt(start));
}, 60_000);

test("the player relays a full water main as a trunk main", () => {
	let sim = Simulation.create({ seed: "well-run" }, { trackChanges: false });
	layoutGridCity(sim);
	sim.advanceTo(sim.world.data.time + 7 * DAY);
	let segments = sim.world.data.utilities.water.segments;
	let [id] = Object.keys(segments).filter(
		(key) => segments[key]?.owner === sim.world.data.player.government,
	);
	expect(id).toBeDefined();
	let full = id ?? "";
	sim.world.report("utilities", [
		{
			utility: "water",
			solved: 1,
			components: [
				{
					network: 0,
					regional: true,
					produced: 0,
					imported: 0,
					importCapacity: 0,
					demand: 0,
					served: 1,
					losses: 0,
					full: [full],
					relay: "trunk-main",
					bridges: [],
				},
			],
		},
	]);
	expect(playMonth(sim).filter((refused) => refused.step.startsWith("relay"))).toEqual([]);
	expect(sim.world.data.utilities.water.segments[full]?.design).toBe("trunk-main");
}, 60_000);

test("the well-run player keeps the city solvent for ten years with full primary care", () => {
	let sim = Simulation.create({ seed: "well-run" }, { trackChanges: false });
	layoutGridCity(sim, { columns: 4, rows: 2, services: true });
	let account = sim.world.data.governments[sim.world.data.player.government]?.account ?? "";
	for (let year = 0; year < 10; year++) {
		playMonths(sim, 12);
		let primary = sim.world.data.stats.healthcare.byKind?.primary;

		expect(sim.world.balance(account)).toBeGreaterThan(0);
		expect(primary?.treated).toBe(primary?.need);
	}
}, 300_000);

test("a player told to skip services opens no school or clinic", () => {
	let { owned } = played(24, { services: false });
	expect(owned.some((building) => building.type === "school")).toBe(false);
	expect(owned.some((building) => building.type === "clinic")).toBe(false);
}, 60_000);

/** How many tiles of the map carry each density tier. */
function tilesByTier(sim: Simulation): Record<number, number> {
	let counts: Record<number, number> = {};
	for (let { value } of sim.world.layers.density.nonFill())
		counts[value] = (counts[value] ?? 0) + 1;
	return counts;
}

test("a city past 3,000 residents gets its new blocks at medium density", () => {
	let sim = Simulation.create({ seed: "well-run" }, { trackChanges: false });
	layoutGridCity(sim);
	sim.world.data.stats.population = 5_000;
	let before = tilesByTier(sim)[1] ?? 0;

	expect(zoneMore(sim, "residential", [])).toBe(true);

	expect(tilesByTier(sim)[1] ?? 0).toBeGreaterThan(before);
});

test("a city out of land raises its nearest block a tier instead", () => {
	let sim = Simulation.create({ seed: "well-run", width: 64, height: 48 }, { trackChanges: false });
	layoutGridCity(sim);
	let raised = false;
	for (let block = 0; block < 120 && !raised; block++) {
		let before = tilesByTier(sim)[1] ?? 0;
		if (!zoneMore(sim, "residential", [])) break;
		raised = (tilesByTier(sim)[1] ?? 0) > before;
	}

	expect(raised).toBe(true);
}, 60_000);
