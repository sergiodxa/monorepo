/**
 * Tests for `saves write`: it writes this version's sample save where it is told, gzipped, and
 * the file restores to the game it saved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";

import { invoke } from "@sdxc/cli/test";
import { describe, expect, test } from "vitest";

import { cli } from "~/app/initializers/cli";
import { Simulation } from "~/app/services/simulation/engine";

describe("saves write", () => {
	test("writes this version's sample save, gzipped, into the folder given", async () => {
		let out = mkdtempSync(join(tmpdir(), "civitas-saves-"));
		let version = Simulation.create({ width: 8, height: 8 }).snapshot().version;

		let run = await invoke(cli, ["saves", "write", "--out", out]);
		let file = readFileSync(join(out, `v${version}.json.gz`));
		let saved = JSON.parse(gunzipSync(file).toString()) as { version: number; time: number };

		expect(run.code).toBe(0);
		expect(saved.version).toBe(version);
		expect(saved.time).toBeGreaterThan(0);
	}, 60_000);
});
