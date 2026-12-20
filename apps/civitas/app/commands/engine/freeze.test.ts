/**
 * Tests for `engine freeze`, freezing into a scratch archive so the app's own stays untouched.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { existsSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { invoke } from "@sdxc/cli/test";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

import { cli } from "~/app/initializers/cli";
import { readArchive } from "~/app/services/engines/archive";

describe("engine freeze", () => {
	let root = "";

	beforeAll(async () => {
		root = await mkdtemp(join(tmpdir(), "civitas-freeze-"));
		await mkdir(join(root, "config"));
		await writeFile(join(root, "config/engines.json"), '{ "engines": [] }\n');
	});

	afterAll(async () => {
		await rm(root, { recursive: true, force: true });
	});

	test("archives the working tree's engine, then refuses to archive it again", async () => {
		let first = await invoke(cli, ["engine", "freeze", "--root", root]);
		let [engine] = await readArchive(root);

		expect(first.code).toBe(0);
		expect(first.stdout).toContain(`Froze engine ${engine?.version} at ${engine?.worker}`);
		expect(existsSync(join(root, "public", engine?.worker ?? ""))).toBe(true);

		let second = await invoke(cli, ["engine", "freeze", "--root", root]);

		expect(second.code).toBe(1);
		expect(second.stderr).toContain(`already archived as ${engine?.version}`);
	});
});
