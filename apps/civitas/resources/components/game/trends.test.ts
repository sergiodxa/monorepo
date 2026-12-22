/**
 * The trend lines read from the monthly history, and the mirror keeping that history from the
 * change stream alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { MONTH } from "~/app/services/simulation/calendar";
import { Simulation } from "~/app/services/simulation/engine";
import { toUnits } from "~/app/services/simulation/money";

import { localeFor } from "./language";
import { trends } from "./trends";
import { applyChanges, createView } from "./view";

const ENGLISH = localeFor("en");

/** Minutes in an hour, since the simulation advances in hours. */
const HOUR = 60;

/** A city run for `months` closed months, with a mirror fed only by its changes. */
function runCity(months: number) {
	let simulation = Simulation.create({ seed: "trends-test", width: 48, height: 32 });
	let view = createView(simulation.snapshot());
	simulation.advance((MONTH / HOUR) * months + 24);
	applyChanges(view, simulation.takeChanges());
	return { simulation, view };
}

describe("trends", () => {
	test("say no month has closed before the first record", () => {
		let lines = trends(ENGLISH, []);

		expect(lines.map((line) => line.id)).toEqual([
			"population",
			"jobs",
			"treasury",
			"electricity",
			"water",
		]);
		expect(lines.every((line) => line.values.length === 0)).toBe(true);
		expect(lines[0]?.latest).toBe("No month has closed yet");
	});

	test("read one sample per month, the treasury in currency units", () => {
		let { simulation } = runCity(2);
		let history = simulation.snapshot().history;

		let lines = trends(ENGLISH, history);
		let treasury = lines.find((line) => line.id === "treasury");

		expect(treasury?.values).toEqual(history.map((record) => toUnits(record.treasury)));
		expect(lines.find((line) => line.id === "population")?.values).toHaveLength(history.length);
	});

	test("draw a utility's use and supply on one scale from zero", () => {
		let { simulation } = runCity(1);
		let electricity = trends(ENGLISH, simulation.snapshot().history).find(
			(line) => line.id === "electricity",
		);

		expect(electricity?.domain?.[0]).toBe(0);
		expect(electricity?.supply).toHaveLength(electricity?.values.length ?? -1);
		expect(electricity?.latest).toMatch(/^\d[\d,]* of \d[\d,]* kW$/);
	});

	test("add the fuel market from the first month with fuel priced, and say who paid", () => {
		let { simulation } = runCity(1);
		let [month] = simulation.snapshot().history;
		let unpriced = { ...month!, fuel: undefined };
		let priced = (oil: number, households: number) => ({
			...month!,
			fuel: {
				oil,
				pump: 1.25,
				electricShare: 0.1,
				spending: { households, businesses: 50_000, treasury: 25_000 },
			},
		});

		let lines = trends(ENGLISH, [unpriced, priced(70, 100_000), priced(84, 200_000)]);
		let byId = (id: string) => lines.find((line) => line.id === id);

		expect(byId("oil")?.values).toEqual([70, 84]);
		expect(byId("pump")?.latest).toBe("$1.25 a litre");
		expect(byId("fuelSpending")?.values).toEqual([1_750, 2_750]);
		expect(byId("fuelSpending")?.detail).toBe("Households $2,000 · shops $500 · city $250");
		expect(byId("electricShare")).toMatchObject({ domain: [0, 1], latest: "10%" });
	});

	test("leave the fuel market out of a city that never priced fuel", () => {
		let { simulation } = runCity(1);
		let history = simulation.snapshot().history.map((record) => ({ ...record, fuel: undefined }));

		expect(trends(ENGLISH, history).map((line) => line.id)).not.toContain("oil");
	});
});

describe("the mirror's history", () => {
	test("appends each closed month from the change stream", () => {
		let { simulation, view } = runCity(2);

		expect(view.history).toEqual(simulation.snapshot().history);
		expect(view.history.length).toBeGreaterThan(0);
	});
});
