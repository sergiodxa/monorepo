/**
 * The `scenario validate` command, run through the app's command line: a scenario file founds
 * the city it describes, or the command names the first reason it cannot.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { invoke } from "@sdxc/cli/test";
import { beforeAll, describe, expect, test } from "vitest";

import type { ScenarioSummary } from "~/app/commands/scenario/validate";

import { cli } from "~/app/initializers/cli";
import { ARGENTINA } from "~/app/services/simulation/scenario";

/** A directory holding `town.json`, a developed starter town, and `castle.json`, a broken one. */
let directory = "";

/** A pack holding one scenario that opens with `opening`. */
function townPack(opening: unknown[]) {
	return {
		id: "town",
		version: "1.0.0",
		format: 1,
		name: "Town",
		requires: [{ id: "core", version: "^1.0.0" }],
		scenarios: {
			"town/starter": {
				...structuredClone(ARGENTINA),
				name: "Starter town",
				opening,
				balances: { "g-ar-caba": 250_000 },
			},
		},
	};
}

beforeAll(async () => {
	directory = await mkdtemp(join(tmpdir(), "civitas-scenario-"));
	let starter = [{ type: "layout", layout: "starter" }, { type: "starter-utilities" }];
	let castle = [{ type: "place-building", building: "castle", at: { x: 1, y: 1 } }];
	await writeFile(join(directory, "town.json"), JSON.stringify(townPack(starter)));
	await writeFile(join(directory, "castle.json"), JSON.stringify(townPack(castle)));
});

describe("scenario validate", () => {
	test("founds a valid scenario and reports the city it builds", async () => {
		let run = await invoke(cli, ["scenario", "validate", "town.json", "--json"], {
			cwd: directory,
		});

		expect(run.code).toBe(0);
		let summary = JSON.parse(run.stdout) as ScenarioSummary;
		expect(summary).toMatchObject({ id: "town/starter", name: "Starter town", treasury: 250_000 });
		expect(summary.buildings).toBeGreaterThan(0);
	});

	test("names the opening step a scenario cannot build", async () => {
		let run = await invoke(cli, ["scenario", "validate", "castle.json"], { cwd: directory });

		expect(run.code).toBe(1);
		expect(run.stderr).toContain("castle");
	});

	test("refuses a file it cannot read", async () => {
		let run = await invoke(cli, ["scenario", "validate", "missing.json"], { cwd: directory });

		expect(run.code).toBe(1);
		expect(run.stderr).toContain("Cannot read");
	});
});
