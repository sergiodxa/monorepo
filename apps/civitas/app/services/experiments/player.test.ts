/**
 * Tests for the well-run player: it serves the residents it has, keeps a year of upkeep in the
 * treasury, and grows the city past where the static grid town stops.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { Simulation } from "~/app/services/simulation/engine";
import { layoutGridCity } from "~/app/services/simulation/opening";

import { playMonths } from "./player";

/** The grid town every test starts from, played for `months` by the well-run player. */
function played(months: number) {
	let sim = Simulation.create({ seed: "well-run" }, { trackChanges: false });
	layoutGridCity(sim);
	let rejections = playMonths(sim, months);
	let world = sim.world;
	let account = world.data.governments[world.data.player.government]?.account ?? "";
	let owned = [...world.buildings()].filter((building) => building.owner === account);
	return { sim, world, account, owned, rejections };
}

test("the player opens a school and a clinic for the residents the grid town houses", () => {
	let { owned } = played(24);
	expect(owned.some((building) => building.type === "school")).toBe(true);
	expect(owned.some((building) => building.type === "clinic")).toBe(true);
});

test("the player keeps the treasury above zero while it builds", () => {
	let { world, account } = played(24);
	expect(world.balance(account)).toBeGreaterThan(0);
});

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
});
