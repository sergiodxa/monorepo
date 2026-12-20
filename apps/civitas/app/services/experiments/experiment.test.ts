/**
 * The experiment runner: every variant starts from the same cloned world, one definition always
 * gives the same result, a variant that changes nothing differs by zero, and the CSV and JSON
 * documents keep one shape a script can rely on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { DAY } from "~/app/services/simulation/calendar";

import type { ExperimentDefinition } from "./definition";

import { parseDefinition } from "./definition";
import {
	CSV_COLUMNS,
	cloneStart,
	foundStart,
	formatExperiment,
	runExperiment,
	toCSV,
} from "./experiment";

/** A small town on a small map, run for two months: quick enough to run several times. */
function definition(overrides: Partial<ExperimentDefinition> = {}): ExperimentDefinition {
	return {
		name: "test",
		description: "Two arms on a small town",
		base: {
			seed: "experiment-test",
			config: { width: 64, height: 48 },
			script: [{ type: "layout", layout: "starter" }, { type: "starter-utilities" }],
		},
		variants: [
			{ name: "control" },
			{
				name: "high-tax",
				changes: [
					{ at: { months: 1 }, commands: [{ type: "set-tax-rate", tax: "business", rate: 0.45 }] },
				],
			},
		],
		duration: { months: 2 },
		sampleEvery: { months: 1 },
		...overrides,
	};
}

describe("foundStart and cloneStart", () => {
	test("every clone is the start itself, and they stay equal as they run", () => {
		let start = foundStart(definition(), "experiment-test");
		expect(isSuccess(start)).toBe(true);
		if (isFailure(start)) return;

		let first = cloneStart(start.data.state);
		let second = cloneStart(start.data.state);
		expect(first.snapshot()).toEqual(JSON.parse(start.data.state));
		expect(second.snapshot()).toEqual(first.snapshot());

		first.advanceTo(first.time + 3 * DAY);
		second.advanceTo(second.time + 3 * DAY);
		expect(second.snapshot()).toEqual(first.snapshot());
	});
});

describe("runExperiment", () => {
	test("the same definition gives the same result", async () => {
		let first = runExperiment(definition());
		let second = runExperiment(definition());

		expect(isSuccess(first)).toBe(true);
		expect(second).toEqual(first);
	});

	test("a variant that changes nothing differs from the control by exactly zero", async () => {
		let run = runExperiment(
			definition({ variants: [{ name: "control" }, { name: "same", changes: [] }] }),
		);
		if (isFailure(run)) throw run.error;

		let differences = run.data.comparisons.flatMap((comparison) =>
			comparison.rows.flatMap((row) => row.differences.map((difference) => difference.mean)),
		);
		expect(differences.length).toBeGreaterThan(0);
		expect(differences.every((difference) => difference === 0)).toBe(true);
	});

	test("a variant's change shows as a difference from the moment it applies", async () => {
		let run = runExperiment(definition());
		if (isFailure(run)) throw run.error;

		let end = run.data.comparisons.at(-1);
		let taxes = end?.rows.filter((row) => row.metric.endsWith(".business-tax")) ?? [];
		expect(taxes.some((row) => row.differences[0]?.mean !== 0)).toBe(true);
		let start = run.data.samples.filter((sample) => sample.minute === 0);
		expect(start.map((sample) => sample.variant)).toEqual(["control", "high-tax"]);
		expect(start[1]?.metrics).toEqual(start[0]?.metrics);
	});

	test("samples at the start, every interval and each checkpoint, and compares at the end", async () => {
		let run = runExperiment(definition({ checkpoints: [{ days: 45 }] }));
		if (isFailure(run)) throw run.error;

		let minutes = [...new Set(run.data.samples.map((sample) => sample.minute))];
		expect(minutes).toEqual([0, 30 * DAY, 45 * DAY, 60 * DAY]);
		expect(run.data.comparisons.map((comparison) => comparison.minute)).toEqual([
			45 * DAY,
			60 * DAY,
		]);
		expect(run.data.comparisons.map((comparison) => comparison.final)).toEqual([false, true]);
	});

	test("replicates run every variant on each seed and report the spread", async () => {
		let run = runExperiment(definition(), { replicates: 2 });
		if (isFailure(run)) throw run.error;

		expect(run.data.seeds).toEqual(["experiment-test", "experiment-test#2"]);
		let population = run.data.comparisons.at(-1)?.rows.find((row) => row.metric === "population");
		expect(population?.variants.map((stat) => stat.n)).toEqual([2, 2]);
		expect(population?.variants[0]?.sd).toBeGreaterThanOrEqual(0);
	});

	test("a migration change applies to its variant alone, from its moment on", () => {
		let run = runExperiment(
			definition({
				variants: [
					{ name: "control" },
					{ name: "costly-move", changes: [{ config: { migration: { movingCost: 50_000 } } }] },
				],
			}),
		);
		if (isFailure(run)) throw run.error;

		expect(run.data.rejections).toEqual([]);
		let start = run.data.samples.filter((sample) => sample.minute === 0);
		expect(start[1]?.metrics).toEqual(start[0]?.metrics);
	});

	test("reports a refused command with its variant, minute and code, and keeps running", async () => {
		let run = runExperiment(
			definition({
				variants: [
					{ name: "control" },
					{
						name: "bad",
						changes: [{ commands: [{ type: "set-tax-rate", tax: "business", rate: 0.9 }] }],
					},
				],
			}),
		);
		if (isFailure(run)) throw run.error;

		expect(run.data.rejections).toEqual([
			expect.objectContaining({ variant: "bad", minute: 0, code: "invalid-rate" }),
		]);
	});

	test("fails before running when the base script is refused", async () => {
		let run = runExperiment(
			definition({
				base: {
					seed: "experiment-test",
					config: { width: 64, height: 48 },
					script: [{ type: "place-building", building: "castle", x: 1, y: 1 }],
				},
			}),
		);

		expect(isFailure(run)).toBe(true);
	});
});

describe("output", () => {
	test("the CSV has one stable header and one row per seed, variant, minute and metric", async () => {
		let run = runExperiment(definition());
		if (isFailure(run)) throw run.error;

		let [header, ...rows] = toCSV(run.data).trimEnd().split("\n");
		expect(header).toBe("seed,variant,minute,metric,value");
		expect(CSV_COLUMNS).toEqual(["seed", "variant", "minute", "metric", "value"]);
		let metricCount = run.data.samples.reduce(
			(sum, sample) => sum + Object.keys(sample.metrics).length,
			0,
		);
		expect(rows).toHaveLength(metricCount);
		expect(rows.every((row) => row.split(",").length === 5)).toBe(true);
		expect(rows[0]).toMatch(/^experiment-test,control,0,population,\d+/);
	});

	test("the JSON document keeps its top-level shape and labels the figures as model output", async () => {
		let run = runExperiment(definition());
		if (isFailure(run)) throw run.error;

		let document = JSON.parse(JSON.stringify(run.data)) as Record<string, unknown>;
		expect(Object.keys(document)).toEqual([
			"experiment",
			"disclaimer",
			"seeds",
			"variants",
			"rejections",
			"samples",
			"comparisons",
		]);
		expect(document.disclaimer).toMatch(/model output/i);
	});

	test("the text report labels its figures as model output and names each difference", async () => {
		let run = runExperiment(definition());
		if (isFailure(run)) throw run.error;

		let text = formatExperiment(run.data);
		expect(text).toMatch(/model output/i);
		expect(text).toContain("high-tax − control");
		expect(text).toMatch(/population\s/);
	});
});

describe("parseDefinition", () => {
	test("accepts a JSON definition with two variants", async () => {
		let parsed = await parseDefinition(JSON.parse(JSON.stringify(definition())));

		expect(isSuccess(parsed)).toBe(true);
	});

	test("accepts a variant that changes how households weigh a move", async () => {
		let parsed = await parseDefinition({
			...definition(),
			variants: [
				{ name: "control" },
				{ name: "costly-move", changes: [{ config: { migration: { movingCost: 5_000 } } }] },
			],
		});

		expect(isSuccess(parsed)).toBe(true);
	});

	test("refuses a tick length that does not divide an hour", async () => {
		let parsed = await parseDefinition({
			...definition(),
			base: { ...definition().base, config: { minutesPerTick: 45 } },
		});

		expect(isFailure(parsed)).toBe(true);
	});

	test("refuses a definition with one variant or an unknown step", async () => {
		let single = await parseDefinition({ ...definition(), variants: [{ name: "only" }] });
		let unknown = await parseDefinition({
			...definition(),
			base: { seed: "x", script: [{ type: "teleport" }] },
		});

		expect(isFailure(single)).toBe(true);
		expect(isFailure(unknown)).toBe(true);
	});
});
