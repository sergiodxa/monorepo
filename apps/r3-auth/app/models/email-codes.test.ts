/**
 * Tests for the email-codes model: issuing and replacing a code, both send budgets, the
 * wrong-attempt countdown, spending a code exactly once, and the stale-row sweep.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { toMs } from "@sdxc/duration";
import { beforeEach, describe, expect, test } from "vitest";

import type { AuthModels } from "~/app/models";
import type { SelectEmailCode } from "~/database/schema";

import { EMAIL_CODE_ATTEMPTS, EMAIL_CODE_TTL } from "~/app/models/email-codes";
import { createTestModels } from "~/app/test/models";

const ADDRESS = "jane@example.com";
const NOW = Date.UTC(2026, 11, 15, 12);

let models: AuthModels;

beforeEach(() => {
	models = createTestModels().models;
});

/** The row for {@link ADDRESS}, failing the test when there is none. */
async function readRow(): Promise<SelectEmailCode> {
	let row = await models.emailCodes.findByAddress(ADDRESS);
	if (!row) throw new Error("No email code row was stored");
	return row;
}

describe("issue", () => {
	test("stores the first code for an address with a fresh budget", async () => {
		expect(await models.emailCodes.issue(ADDRESS, "hash-1", NOW)).toBe("issued");

		let row = await readRow();
		expect(row.code_hash).toBe("hash-1");
		expect(row.attempts).toBe(0);
		expect(row.expires_at).toBe(NOW + EMAIL_CODE_TTL);
		expect(row.burst_count).toBe(1);
		expect(row.day_count).toBe(1);
	});

	test("replaces the outstanding code and resets its attempts", async () => {
		await models.emailCodes.issue(ADDRESS, "hash-1", NOW);
		await models.emailCodes.recordWrongAttempt(await readRow());

		expect(await models.emailCodes.issue(ADDRESS, "hash-2", NOW + 1000)).toBe("issued");

		let row = await readRow();
		expect(row.code_hash).toBe("hash-2");
		expect(row.attempts).toBe(0);
	});

	test("refuses a fourth code inside 15 minutes and allows one once the window passes", async () => {
		for (let index = 0; index < 3; index++) {
			expect(await models.emailCodes.issue(ADDRESS, `hash-${index}`, NOW + index)).toBe("issued");
		}

		expect(await models.emailCodes.issue(ADDRESS, "hash-4", NOW + toMs("14 minutes"))).toBe(
			"limited",
		);
		expect((await readRow()).code_hash).toBe("hash-2");

		expect(await models.emailCodes.issue(ADDRESS, "hash-5", NOW + toMs("15 minutes"))).toBe(
			"issued",
		);
	});

	test("refuses an eleventh code inside a day even when every short window had room", async () => {
		for (let index = 0; index < 10; index++) {
			let at = NOW + index * toMs("16 minutes");
			expect(await models.emailCodes.issue(ADDRESS, `hash-${index}`, at)).toBe("issued");
		}

		expect(await models.emailCodes.issue(ADDRESS, "hash-11", NOW + toMs("4 hours"))).toBe(
			"limited",
		);
		expect(await models.emailCodes.issue(ADDRESS, "hash-12", NOW + toMs("1 day"))).toBe("issued");
	});

	test("keeps each address's budget apart", async () => {
		for (let index = 0; index < 3; index++) {
			await models.emailCodes.issue(ADDRESS, `hash-${index}`, NOW + index);
		}

		expect(await models.emailCodes.issue("john@example.com", "hash-j", NOW + 10)).toBe("issued");
	});
});

describe("recordWrongAttempt", () => {
	test("counts down and burns the code on the last allowed attempt", async () => {
		await models.emailCodes.issue(ADDRESS, "hash-1", NOW);

		for (let left = EMAIL_CODE_ATTEMPTS - 1; left >= 0; left--) {
			expect(await models.emailCodes.recordWrongAttempt(await readRow())).toBe(left);
		}

		expect((await readRow()).code_hash).toBeNull();
	});

	test("answers no attempts left for a row another request changed first", async () => {
		await models.emailCodes.issue(ADDRESS, "hash-1", NOW);
		let stale = await readRow();
		await models.emailCodes.recordWrongAttempt(stale);

		expect(await models.emailCodes.recordWrongAttempt(stale)).toBe(0);
		expect((await readRow()).attempts).toBe(1);
	});
});

describe("consume", () => {
	test("spends a code once: the second spend from the same read loses", async () => {
		await models.emailCodes.issue(ADDRESS, "hash-1", NOW);
		let row = await readRow();

		let outcomes = await Promise.all([
			models.emailCodes.consume(row),
			models.emailCodes.consume(row),
		]);

		expect(outcomes.filter(Boolean)).toHaveLength(1);
		expect((await readRow()).code_hash).toBeNull();
	});

	test("refuses a code replaced since it was read", async () => {
		await models.emailCodes.issue(ADDRESS, "hash-1", NOW);
		let stale = await readRow();
		await models.emailCodes.issue(ADDRESS, "hash-2", NOW + 1);

		expect(await models.emailCodes.consume(stale)).toBe(false);
		expect((await readRow()).code_hash).toBe("hash-2");
	});
});

describe("deleteStale", () => {
	test("removes rows whose day window is over and keeps the rest", async () => {
		await models.emailCodes.issue(ADDRESS, "hash-1", NOW);
		await models.emailCodes.issue("john@example.com", "hash-j", NOW + toMs("12 hours"));

		expect(await models.emailCodes.deleteStale(NOW + toMs("1 day"))).toBe(1);
		expect(await models.emailCodes.findByAddress(ADDRESS)).toBeNull();
		expect(await models.emailCodes.findByAddress("john@example.com")).not.toBeNull();
	});
});
