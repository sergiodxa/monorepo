/**
 * Tests the demo Worker's burst cron: a missing analytics token skips the read and
 * leaves the block flag alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createLogger } from "@sdxc/logger";
import { beforeEach, describe, expect, test, vi } from "vitest";

/** The records the cron's logger wrote during the current test. */
let records: Record<string, unknown>[] = [];

vi.doMock("~/app/initializers/logger", () => ({
	logger: createLogger({ service: "sdxc-demos", sink: (record) => void records.push(record) }),
}));

let { default: worker } = await import("./worker");

beforeEach(() => {
	records = [];
});

describe("scheduled", () => {
	test("skips the burst read when the worker has no analytics token", async () => {
		await worker.scheduled({} as ScheduledController, {} as Cloudflare.Env);

		expect(records).toHaveLength(1);
		expect(records[0]).toMatchObject({ kind: "cron", skipped: "missing_token" });
	});
});
