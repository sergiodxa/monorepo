/**
 * The `scenario capture` command, run through the app's command line: a save becomes a pack
 * whose scenario starts exactly where the save left off, and a broken save is refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { invoke } from "@sdxc/cli/test";
import { isFailure } from "@sdxc/result";
import { beforeAll, describe, expect, test } from "vitest";

import { cli } from "~/app/initializers/cli";
import { resolveStart } from "~/app/services/content/files";
import { saveFile } from "~/app/services/engines/catalog";
import { Simulation } from "~/app/services/simulation/engine";
import { foundScenario } from "~/app/services/simulation/founding";
import { applyOpening } from "~/app/services/simulation/opening";

/** A directory holding `save.json`, a starter town two months in, and `overdrawn.json`. */
let directory = "";

/** The state `save.json` holds. */
let saved: ReturnType<Simulation["snapshot"]>;

beforeAll(async () => {
	directory = await mkdtemp(join(tmpdir(), "civitas-capture-"));
	let sim = Simulation.create({ seed: "capture", width: 64, height: 48 }, { trackChanges: false });
	applyOpening(sim, [{ type: "layout", layout: "starter" }, { type: "starter-utilities" }]);
	sim.advance(2 * 30 * 24 * 60);
	saved = sim.snapshot();
	let overdrawn = structuredClone(saved);
	let account = overdrawn.accounts["a-g-ar-caba"];
	if (account !== undefined) account.balance = -1;
	await writeFile(join(directory, "save.json"), JSON.stringify(saveFile("dev", saved)));
	await writeFile(join(directory, "overdrawn.json"), JSON.stringify(saveFile("dev", overdrawn)));
});

describe("scenario capture", () => {
	test("prints a pack whose scenario starts where the save left off", async () => {
		let run = await invoke(cli, ["scenario", "capture", "--from", "save.json", "--pack", "mine"], {
			cwd: directory,
		});
		expect(run.code).toBe(0);
		await writeFile(join(directory, "mine.json"), run.stdout);

		let start = await resolveStart({ scenario: "mine.json", cwd: directory });
		if (isFailure(start)) throw start.error;
		let founded = foundScenario({}, start.data.scenario, { trackChanges: false });
		if (isFailure(founded)) throw founded.error;

		expect(start.data.id).toBe("mine/city");
		expect(founded.data.snapshot()).toEqual(saved);
	});

	test("refuses a save that breaks an engine invariant", async () => {
		let run = await invoke(cli, ["scenario", "capture", "--from", "overdrawn.json"], {
			cwd: directory,
		});

		expect(run.code).toBe(1);
		expect(run.stderr).toContain("balances-solvent");
	});
});
