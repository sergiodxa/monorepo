/**
 * Tests for the `invariants` command: it runs the requested seeded runs, prints a line per run and
 * a total, reports JSON on request, and exits 0 only when every run kept every invariant.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { invoke } from "@sdxc/cli/test";
import { describe, expect, test } from "vitest";

import { cli } from "~/app/initializers/cli";

describe("invariants", () => {
	test("runs each seed and exits 0 when every run keeps every invariant", async () => {
		let run = await invoke(cli, ["invariants", "--seeds", "2", "--months", "1", "--prefix", "cmd"]);

		expect(run.code).toBe(0);
		expect(run.stdout).toMatch(/^cmd-1 {2}\d+ commands {2}\d+ ticks {2}ok$/m);
		expect(run.stdout).toMatch(/^cmd-2 /m);
		expect(run.stdout).toContain("2 of 2 runs kept every invariant");
	});

	test("prints every run's report as JSON", async () => {
		let run = await invoke(cli, ["invariants", "--seeds", "1", "--months", "1", "--json"]);
		let document = JSON.parse(run.stdout) as { months: number; runs: Array<{ seed: string }> };

		expect(run.code).toBe(0);
		expect(document.months).toBe(1);
		expect(document.runs.map((report) => report.seed)).toEqual(["long-1"]);
	});

	test("refuses a run count out of range", async () => {
		let run = await invoke(cli, ["invariants", "--seeds", "0"]);

		expect(run.code).toBe(2);
	});
});
