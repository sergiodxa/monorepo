/**
 * The `simulate` command, run through the app's command line as `sdxc run simulate` runs it:
 * a yearly table or JSON document of a headless run, identical for identical flags.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { invoke } from "@sdxc/cli/test";
import { describe, expect, test } from "vitest";

import type { YearReport } from "~/app/commands/simulate";

import { cli } from "~/app/initializers/cli";
import { ARGENTINA } from "~/app/services/simulation/scenario";

describe("simulate", () => {
	test("prints a heading and one row per simulated year", async () => {
		let run = await invoke(cli, ["simulate", "--years", "2", "--seed", "cli-test"]);

		expect(run.code).toBe(0);
		let lines = run.stdout.trim().split("\n");
		expect(lines[0]).toBe("Seed cli-test, starter layout");
		expect(lines[2]).toMatch(/Year\s+Population\s+Jobs/);
		expect(lines.slice(3).map((line) => line.trim().split(/\s+/)[0])).toEqual(["1", "2"]);
	});

	test("--json prints the same run as one document, the same for the same flags", async () => {
		let argv = ["simulate", "--years", "2", "--seed", "cli-test", "--json"];
		let first = await invoke(cli, argv);
		let second = await invoke(cli, argv);

		expect(first.code).toBe(0);
		let document = JSON.parse(first.stdout) as {
			seed: string;
			layout: string;
			years: YearReport[];
		};
		expect(document).toMatchObject({ seed: "cli-test", layout: "starter" });
		expect(document.years.map((row) => row.year)).toEqual([1, 2]);
		let [, last] = document.years;
		expect(last?.population).toBeGreaterThan(0);
		expect(last?.population).toBeLessThanOrEqual(last?.housingCapacity ?? 0);
		expect(last?.electricity.supply).toBeGreaterThan(last?.electricity.use ?? Infinity);
		expect(second.stdout).toBe(first.stdout);
	});

	test("--scenario founds a developed scenario file in place of the layout", async () => {
		let directory = await mkdtemp(join(tmpdir(), "civitas-simulate-"));
		let pack = {
			id: "town",
			version: "1.0.0",
			format: 1,
			name: "Town",
			requires: [{ id: "core", version: "^1.0.0" }],
			scenarios: {
				"town/starter": {
					...structuredClone(ARGENTINA),
					opening: [{ type: "layout", layout: "starter" }, { type: "starter-utilities" }],
				},
			},
		};
		await writeFile(join(directory, "town.json"), JSON.stringify(pack));

		let run = await invoke(cli, ["simulate", "--years", "1", "--scenario", "town.json", "--json"], {
			cwd: directory,
		});

		expect(run.code).toBe(0);
		let document = JSON.parse(run.stdout) as { scenario: string; layout: string | null };
		expect(document).toMatchObject({ scenario: "town/starter", layout: null });
	});

	test("refuses a number of years that is not a whole positive number", async () => {
		let run = await invoke(cli, ["simulate", "--years", "0"]);

		expect(run.code).toBe(2);
		expect(run.stderr).toContain("years");
	});

	test("refuses a layout it does not know", async () => {
		let run = await invoke(cli, ["simulate", "--layout", "metropolis"]);

		expect(run.code).toBe(2);
	});
});
