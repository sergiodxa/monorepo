/**
 * The `experiment` command, run through the app's command line as `sdxc run experiment` runs
 * it, on a short JSON definition written for the test: each output format, and the refusals.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { invoke } from "@sdxc/cli/test";
import { beforeAll, describe, expect, test } from "vitest";

import type { ExperimentResult } from "~/app/services/experiments/experiment";

import { cli } from "~/app/initializers/cli";

/** A directory holding `short.json`, a two-month experiment on a small map. */
let directory = "";

beforeAll(async () => {
	directory = await mkdtemp(join(tmpdir(), "civitas-experiment-"));
	let definition = {
		name: "short",
		description: "Two tax rates on a small town",
		base: {
			seed: "cli-test",
			config: { width: 64, height: 48 },
			script: [{ type: "layout", layout: "starter" }, { type: "starter-utilities" }],
		},
		variants: [
			{
				name: "low",
				changes: [{ commands: [{ type: "set-tax-rate", tax: "income", rate: 0.1 }] }],
			},
			{
				name: "high",
				changes: [{ commands: [{ type: "set-tax-rate", tax: "income", rate: 0.25 }] }],
			},
		],
		duration: { months: 2 },
		sampleEvery: { months: 1 },
	};
	await writeFile(join(directory, "short.json"), JSON.stringify(definition));
	await writeFile(join(directory, "broken.json"), "{ not json");
});

describe("experiment", () => {
	test("prints the comparison at the end, labelled as model output", async () => {
		let run = await invoke(cli, ["experiment", "short.json"], { cwd: directory });

		expect(run.code).toBe(0);
		expect(run.stdout).toContain("Experiment short: Two tax rates on a small town");
		expect(run.stdout).toMatch(/model output/i);
		expect(run.stdout).toMatch(/Metric\s+low\s+high\s+high − low/);
	});

	test("--json and --csv print the same run in their stable shapes", async () => {
		let json = await invoke(cli, ["experiment", "short.json", "--json"], { cwd: directory });
		let csv = await invoke(cli, ["experiment", "short.json", "--csv"], { cwd: directory });

		expect(json.code).toBe(0);
		let result = JSON.parse(json.stdout) as ExperimentResult;
		expect(result.variants.map((variant) => variant.name)).toEqual(["low", "high"]);
		expect(csv.stdout.split("\n")[0]).toBe("seed,variant,minute,metric,value");
		expect(csv.stdout.trimEnd().split("\n")).toHaveLength(
			1 + result.samples.reduce((sum, sample) => sum + Object.keys(sample.metrics).length, 0),
		);
	});

	test("--replicates runs each seed and prints the spread", async () => {
		let run = await invoke(cli, ["experiment", "short.json", "--replicates", "2"], {
			cwd: directory,
		});

		expect(run.code).toBe(0);
		expect(run.stdout).toContain("cli-test, cli-test#2");
		expect(run.stdout).toContain("±");
	});

	test("refuses --json with --csv, an unreadable file and an unknown example", async () => {
		let both = await invoke(cli, ["experiment", "short.json", "--json", "--csv"], {
			cwd: directory,
		});
		let broken = await invoke(cli, ["experiment", "broken.json"], { cwd: directory });
		let unknown = await invoke(cli, ["experiment", "metropolis"], { cwd: directory });

		expect(both.code).toBe(2);
		expect(broken.code).toBe(1);
		expect(broken.stderr).toContain("not valid JSON");
		expect(unknown.code).toBe(1);
	});
});
