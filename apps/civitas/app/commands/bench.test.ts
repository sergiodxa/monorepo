/**
 * The `bench` command, run through the app's command line as `sdxc run bench` runs it, on the
 * quick workloads: it checks the report's shape, never a timing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { invoke } from "@sdxc/cli/test";
import { describe, expect, test } from "vitest";

import type { BenchReport } from "~/app/services/experiments/benchmark";

import { cli } from "~/app/initializers/cli";

describe("bench", () => {
	test("prints the throughput, per-system and persistence tables", async () => {
		let run = await invoke(cli, ["bench", "--quick", "--only", "empty-year"]);

		expect(run.code).toBe(0);
		expect(run.stdout).toContain("Civitas engine benchmark on");
		expect(run.stdout).toMatch(/Workload\s+Map\s+Days\s+Days\/s/);
		expect(run.stdout).toMatch(/System\s+empty-year/);
		expect(run.stdout).toMatch(/Workload\s+Save KB/);
	});

	test("--json prints the report as one document", async () => {
		let run = await invoke(cli, ["bench", "--quick", "--only", "empty-year", "--json"]);

		expect(run.code).toBe(0);
		let report = JSON.parse(run.stdout) as BenchReport;
		expect(report.quick).toBe(true);
		expect(report.workloads.map((workload) => workload.name)).toEqual(["empty-year"]);
		expect(report.workloads[0]?.systems.length).toBeGreaterThan(0);
	});

	test("refuses a workload it does not know", async () => {
		let run = await invoke(cli, ["bench", "--only", "city-1000y"]);

		expect(run.code).toBe(2);
	});
});
