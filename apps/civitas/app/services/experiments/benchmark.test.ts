/**
 * The benchmark harness, run on a tiny workload: it proves the harness measures every tick and
 * system and leaves the engine as it found it. It asserts the shape of a result, never a speed,
 * since timings differ between machines.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { coreContent } from "~/app/services/content/core";
import { DAY } from "~/app/services/simulation/calendar";
import { SYSTEMS } from "~/app/services/simulation/engine";
import { ARGENTINA } from "~/app/services/simulation/scenario";

import {
	BENCH_WORKLOADS,
	formatBenchReport,
	overCeiling,
	percentile,
	runBench,
	runWorkload,
	selectWorkloads,
} from "./benchmark";

describe("runWorkload", () => {
	test("measures every tick, every system and the save of a tiny world", () => {
		let run = runWorkload({
			name: "tiny",
			description: "A small city for two days",
			config: { seed: "bench-test", width: 64, height: 48 },
			city: true,
			minutes: 2 * DAY,
			changeDays: 1,
			heapCeilingMB: 1_000,
		});
		if (isFailure(run)) throw run.error;
		let result = run.data;

		expect(result).toMatchObject({ name: "tiny", map: { width: 64, height: 48 } });
		expect(result.simulatedDays).toBe(2);
		expect(result.ticks).toBe(48);
		expect(result.daysPerSecond).toBeGreaterThan(0);
		expect(result.tickMs.p95).toBeGreaterThanOrEqual(result.tickMs.p50);
		expect(result.systems.map((system) => system.name)).toEqual(
			SYSTEMS.map((system) => system.name),
		);
		let census = result.systems.find((system) => system.name === "census");
		expect(census?.runs).toBe(2);
		expect(result.peakHeapBytes).toBeGreaterThan(0);
		expect(result.persistence.saveBytes).toBeGreaterThan(0);
		expect(result.persistence.changeBytesPerDay.mean).toBeGreaterThan(0);
		expect(result.rejections).toEqual([]);
	});

	test("leaves every system's handlers as they were", () => {
		let handlers = SYSTEMS.map((system) => ({ ...system.phases }));
		runWorkload({
			name: "empty",
			description: "An empty world for a day",
			config: { seed: "bench-test", width: 32, height: 24 },
			city: false,
			minutes: DAY,
			changeDays: 1,
			heapCeilingMB: 1_000,
		});

		expect(SYSTEMS.map((system) => ({ ...system.phases }))).toEqual(handlers);
	});
});

describe("overCeiling", () => {
	test("flags a run whose heap rose past its workload's ceiling, and the report marks it", () => {
		let run = runWorkload({
			name: "tight",
			description: "A small city allowed almost no heap",
			config: { seed: "bench-test", width: 64, height: 48 },
			city: true,
			minutes: DAY,
			changeDays: 1,
			heapCeilingMB: 0.001,
		});
		if (isFailure(run)) throw run.error;

		expect(overCeiling(run.data)).toBe(true);
		expect(overCeiling({ ...run.data, heapCeilingMB: 1_000_000 })).toBe(false);
		expect(formatBenchReport({ runtime: "test", quick: false, workloads: [run.data] })).toContain(
			"0.001 (over)",
		);
	});
});

describe("runWorkload from a scenario", () => {
	test("founds a developed scenario's opening in place of the grid city", () => {
		let content = coreContent();
		let scenario = {
			...structuredClone(ARGENTINA),
			opening: [{ type: "layout" as const, layout: "starter" as const }],
		};
		let saveBytes = (city: boolean, developed: boolean) => {
			let workload = {
				name: "town",
				description: "A town for a day",
				config: { seed: "bench-test", width: 64, height: 48 },
				city,
				minutes: DAY,
				changeDays: 1,
				heapCeilingMB: 1_000,
			};
			let run = developed
				? runWorkload(workload, { content, id: "town", scenario })
				: runWorkload(workload);
			if (isFailure(run)) throw run.error;
			return run.data.persistence.saveBytes;
		};

		expect(saveBytes(true, true)).toBe(saveBytes(false, true));
		expect(saveBytes(false, true)).toBeGreaterThan(saveBytes(false, false));
	});
});

describe("runBench", () => {
	test("runs only the named workloads, and the report lists each with its scaling table", () => {
		let run = runBench({ quick: true, only: ["empty-year"] });
		if (isFailure(run)) throw run.error;
		let report = run.data;

		expect(report.workloads.map((workload) => workload.name)).toEqual(["empty-year"]);
		expect(report.runtime).toMatch(/^(bun|node) /);
		let text = formatBenchReport(report);
		expect(text).toContain("empty-year");
		expect(text).toContain("Days/s");
	});

	test("names every workload the task lists", () => {
		expect(BENCH_WORKLOADS).toEqual([
			"empty-year",
			"city-20y",
			"city-128x96",
			"city-256x192",
			"city-512x384",
			"metropolis-1m",
			"metropolis-4m",
			"metropolis-10m",
		]);
	});

	test("runs the metropolis workloads only when named", () => {
		let names = (only?: string[]) => selectWorkloads(true, only).map((workload) => workload.name);
		expect(names()).not.toContain("metropolis-1m");
		expect(names()).not.toContain("metropolis-4m");
		expect(names()).not.toContain("metropolis-10m");
		expect(names(["metropolis-4m"])).toEqual(["metropolis-4m"]);
	});
});

describe("percentile", () => {
	test("takes the nearest rank of the sorted values", () => {
		expect(percentile([5, 1, 3, 2, 4], 0.5)).toBe(3);
		expect(percentile([5, 1, 3, 2, 4], 0.95)).toBe(5);
		expect(percentile([], 0.5)).toBe(0);
	});
});
