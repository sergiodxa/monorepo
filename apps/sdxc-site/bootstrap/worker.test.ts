/**
 * Tests the Worker's `scheduled` handler: a worker deployed without `GITHUB_TOKEN`
 * records the skip and leaves the cached sponsor list alone, and a worker with a
 * token refreshes the list with it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createLogger } from "@sdxc/logger";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { DEMO_SHED_LIMIT, resetDemoShed, shedDemoRequest } from "~/app/http/middleware/demo-shed";

/** The records the cron's logger wrote during the current test. */
let records: Record<string, unknown>[] = [];

/** Stands in for the GitHub read so the test observes which token it receives. */
let refreshSponsors = vi.fn(async (_cache: unknown, _token: string) => ({ current: [], past: [] }));

vi.doMock("~/app/initializers/logger", () => ({
	logger: createLogger({ service: "sdxc", sink: (record) => void records.push(record) }),
}));
vi.doMock("~/app/services/sponsors", () => ({ refreshSponsors }));

let { default: worker } = await import("./worker");

beforeEach(() => {
	records = [];
	refreshSponsors.mockClear();
	resetDemoShed();
});

describe("scheduled", () => {
	test("skips the sponsor refresh when the worker has no GitHub token", async () => {
		let env = {} as Cloudflare.Env;

		await worker.scheduled({} as ScheduledController, env);

		expect(refreshSponsors).not.toHaveBeenCalled();
		expect(records).toHaveLength(1);
		expect(records[0]).toMatchObject({ kind: "cron", skipped: "missing_token" });
	});

	test("refreshes the sponsors with the worker's GitHub token", async () => {
		let env = { GITHUB_TOKEN: "token" } as Cloudflare.Env;

		await worker.scheduled({} as ScheduledController, env);

		expect(refreshSponsors).toHaveBeenCalledWith(expect.anything(), "token");
		expect(records[0]).toMatchObject({ kind: "cron", current: 0, past: 0 });
	});
});

describe("fetch", () => {
	test("refuses a demo request with 503 once this isolate is shedding, and still serves the site", async () => {
		let now = Date.now();
		for (let index = 0; index <= DEMO_SHED_LIMIT; index += 1) {
			shedDemoRequest(new Request("https://sdxc.dev/showcase/wayfern/demo"), now);
		}

		let refused = await worker.fetch(new Request("https://sdxc.dev/showcase/wayfern/demo"));
		expect(refused.status).toBe(503);
		expect(Number(refused.headers.get("retry-after"))).toBeGreaterThan(0);

		let home = await worker.fetch(new Request("https://sdxc.dev/llms.txt"));
		expect(home.status).toBe(200);
	});
});
