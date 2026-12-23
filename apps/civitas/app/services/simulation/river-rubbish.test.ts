/**
 * Tests for rubbish in the river: streets beside it litter a little, uncollected waste washes in
 * far more, a barrier's crew lifts it out, and strewn banks lose value.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { layoutStarterCity } from "~/app/test/simulation";

import { MONTH } from "./calendar";
import { shoreSiteNear } from "./commands";
import { Simulation } from "./engine";
import { landValueAt } from "./land-value";
import { buildStarterUtilities } from "./layouts";
import { riverCourse, riverDay, riverReaches } from "./river-quality";
import { NOTICED_KG, rubbishAt, rubbishDay, rubbishLevel, STREWN_KG } from "./river-rubbish";
import { DEFAULT_SETTINGS } from "./settings";
import { startWaste } from "./waste";
import { districtOf } from "./zones";

/** The growth seed's starter town on an open map, three months in, with its river kept. */
function town(): Simulation {
	let settings = { ...DEFAULT_SETTINGS, cityLimits: "open" as const };
	let sim = Simulation.create({ seed: "growth", width: 512, height: 384, settings });
	buildStarterUtilities(sim, layoutStarterCity(sim));
	sim.advanceTo(3 * MONTH);
	riverDay(sim.world);
	return sim;
}

/** Runs `days` of the river's rubbish, returning the most on any stretch. */
function days(sim: Simulation, count: number): number {
	for (let day = 0; day < count; day++) rubbishDay(sim.world);
	return Math.max(0, ...(sim.world.data.riverQuality?.rubbish ?? []));
}

/** Leaves `tonnes` of waste waiting in the district around the river's tile at column `x`. */
function pileUp(sim: Simulation, x: number, tonnes: number): number {
	let tile = riverCourse(sim.world).tiles.find((each) => each.x === x);
	if (tile === undefined) throw new Error(`no river at column ${x}`);
	let waste = startWaste(sim.world.data.time);
	let district = districtOf(sim.world, tile);
	waste.backlog[String(district)] = tonnes;
	sim.world.data.waste = waste;
	return Math.floor((x - riverCourse(sim.world).start) / riverCourse(sim.world).span);
}

describe("rubbish in the river", () => {
	test("reads clean, littered or strewn by the kg on a stretch", () => {
		expect(rubbishLevel(0)).toBe("clean");
		expect(rubbishLevel(NOTICED_KG)).toBe("littered");
		expect(rubbishLevel(STREWN_KG)).toBe("strewn");
	});

	test("uncollected waste beside the river strews its banks within weeks", () => {
		let sim = town();
		let clean = days(sim, 60);
		let reach = pileUp(sim, 300, 40);
		days(sim, 30);

		let reaches = riverReaches(sim.world);
		expect(rubbishLevel(clean)).not.toBe("strewn");
		expect(rubbishLevel(reaches[reach]?.rubbish ?? 0)).toBe("strewn");
		expect(reaches[reach]?.rubbish).toBe(rubbishAt(sim.world, 300));
	});

	test("a staffed barrier lifts most of the rubbish on the stretches it tends", () => {
		let strewn = (barrier: boolean) => {
			let sim = town();
			let reach = pileUp(sim, 300, 40);
			if (barrier) {
				let top = Math.min(
					...riverCourse(sim.world)
						.tiles.filter((tile) => tile.x === 300)
						.map((tile) => tile.y),
				);
				let spot = shoreSiteNear(sim.world, sim.player, "riverBarrier", { x: 300, y: top - 2 });
				if (spot === null) throw new Error("no bank for the barrier");
				sim.world.addBuilding({
					id: "barrier",
					type: "riverBarrier",
					...spot,
					width: 2,
					height: 2,
					owner: "a-test",
					status: "operating",
					network: null,
					connected: false,
					service: { electricity: 1, water: 1 },
					residents: 0,
					workers: 2,
				});
			}
			days(sim, 30);
			return sim.world.data.riverQuality?.rubbish?.[reach] ?? 0;
		};
		expect(strewn(true)).toBeLessThan(strewn(false) / 5);
	});

	test("banks strewn with rubbish are worth less than clean ones beside the same water", () => {
		let sim = town();
		let bank = riverCourse(sim.world).tiles.find((tile) => tile.x === 300);
		let quality = sim.world.data.riverQuality;
		if (bank === undefined || quality === undefined) throw new Error("no river at column 300");
		let worth = (kg: number) => {
			quality.rubbish = quality.bod.map(() => kg);
			return landValueAt(sim.world, bank, "homes")
				.effects.filter((each) => each.kind === "river")
				.reduce((sum, each) => sum + each.amount, 0);
		};
		expect(worth(STREWN_KG)).toBeCloseTo(worth(0) - 0.05, 9);
		expect(worth(NOTICED_KG)).toBeCloseTo(worth(0), 9);
	});
});
