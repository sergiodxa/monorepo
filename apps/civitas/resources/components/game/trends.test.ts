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
});

describe("the mirror's history", () => {
	test("appends each closed month from the change stream", () => {
		let { simulation, view } = runCity(2);

		expect(view.history).toEqual(simulation.snapshot().history);
		expect(view.history.length).toBeGreaterThan(0);
	});
});
