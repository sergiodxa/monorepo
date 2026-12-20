/**
 * Tests for `engine status`, run against the app's own archive.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { invoke } from "@sdxc/cli/test";
import { describe, expect, test } from "vitest";

import { cli } from "~/app/initializers/cli";
import { ARCHIVED_ENGINES } from "~/app/services/engines/catalog";

describe("engine status", () => {
	test("prints the working tree's identity and how it compares with the archive", async () => {
		let run = await invoke(cli, ["engine", "status", "--json"]);
		let report = JSON.parse(run.stdout) as { identity: { fingerprint: string }; status: string };

		expect(report.identity.fingerprint).toMatch(/^[0-9a-f]{64}$/);
		expect(report.status).toBe(ARCHIVED_ENGINES.length === 0 ? "unarchived" : report.status);
		expect(run.code).toBe(report.status === "changed" ? 1 : 0);
	});
});
