/**
 * The erasure job: it erases the person its payload names, and asks to be run again when a step
 * fails. What erasing takes is covered over the real bindings beside the endpoint that asks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, describe, expect, test, vi } from "vitest";

/** Who was erased in the current test, and the failure the erasure meets. */
let erasure = vi.hoisted(() => ({ erased: [] as string[], error: null as Error | null }));

vi.doMock("~/app/services/account-erasure", () => ({
	async eraseAccount(subject: string) {
		if (erasure.error) throw erasure.error;
		erasure.erased.push(subject);
	},
}));

let { createJobContext, Job } = await import("@sdxc/jobs");
let jobs = (await import("~/app/jobs")).default;
let erase = (await import("~/app/jobs/accounts/erase")).default;

/** The context one delivery of the job receives. */
function context() {
	return createJobContext(jobs.accounts.erase, {
		id: "message-1",
		attempts: 1,
		input: { subject: "person-1" },
	});
}

beforeEach(() => {
	erasure.erased = [];
	erasure.error = null;
});

describe("accounts.erase", () => {
	test("erases the person the payload names", async () => {
		await erase(context());

		expect(erasure.erased).toEqual(["person-1"]);
	});

	test("is run again when a step failed", async () => {
		erasure.error = new Error("the platform is down");

		await expect(erase(context())).rejects.toBeInstanceOf(Job.Retry);
	});
});
