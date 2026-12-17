/**
 * Tests for sign-in by email code: code shape and binding, verification outcomes, username
 * derivation, and resolving an address to the one subject it belongs to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { MemoryBilling } from "@sdxc/billing/providers/memory";
import { isFailure, isSuccess, unwrap } from "@sdxc/result";
import { beforeEach, describe, expect, test } from "vitest";

import type { AuthModels } from "~/app/models";

import { EMAIL_CODE_ATTEMPTS, EMAIL_CODE_TTL } from "~/app/models/email-codes";
import {
	generateEmailCode,
	digestEmailCode,
	normalizeEmailAddress,
	resolveEmailSubject,
	usernameFromEmail,
	verifyEmailCode,
} from "~/app/services/email-code-sign-in";
import { createTestModels } from "~/app/test/models";

const ADDRESS = "jane@example.com";
const NONCE = "browser-nonce";
const CODE = "042817";
const NOW = Date.UTC(2026, 11, 15, 12);
const PREFERENCES = { locale: "es-AR", timezone: "America/Argentina/Buenos_Aires" };

let models: AuthModels;

beforeEach(() => {
	models = createTestModels().models;
});

/** Issues {@link CODE} for {@link ADDRESS}, bound to {@link NONCE}. */
async function issue(): Promise<void> {
	await models.emailCodes.issue(ADDRESS, await digestEmailCode(NONCE, CODE), NOW);
}

describe("generateEmailCode", () => {
	test("always yields six digits, leading zeros kept", () => {
		for (let index = 0; index < 500; index++) {
			expect(generateEmailCode()).toMatch(/^[0-9]{6}$/);
		}
	});
});

describe("normalizeEmailAddress", () => {
	test("trims and lowercases", () => {
		expect(normalizeEmailAddress("  Jane@Example.COM ")).toBe(ADDRESS);
	});
});

describe("verifyEmailCode", () => {
	test("accepts the right code once, then finds nothing to check", async () => {
		await issue();
		let state = { address: ADDRESS, nonce: NONCE };

		expect(isSuccess(await verifyEmailCode(models, state, CODE, NOW + 1000))).toBe(true);

		let again = await verifyEmailCode(models, state, CODE, NOW + 2000);
		expect(isFailure(again) && again.error.reason).toBe("missing");
	});

	test("refuses the right code typed into another browser, whose nonce differs", async () => {
		await issue();

		let result = await verifyEmailCode(models, { address: ADDRESS, nonce: "other" }, CODE, NOW);
		expect(isFailure(result) && result.error.reason).toBe("missing");
		expect((await models.emailCodes.findByAddress(ADDRESS))?.attempts).toBe(0);
	});

	test("checks one guess out of a burst, and answers the right one like the others", async () => {
		await issue();
		let row = await models.emailCodes.findByAddress(ADDRESS);
		/** Every guess of a burst reads the row before any of them writes it. */
		let burst = {
			...models,
			emailCodes: new Proxy(models.emailCodes, {
				get: (target, key) =>
					key === "findByAddress" ? async () => row : (Reflect.get(target, key) as unknown),
			}),
		};
		let state = { address: ADDRESS, nonce: NONCE };

		await verifyEmailCode(burst, state, "000000", NOW);
		let late = await Promise.all(
			["111111", CODE].map((code) => verifyEmailCode(burst, state, code, NOW)),
		);

		expect(late[1]).toEqual(late[0]);
		expect(isFailure(late[1]!)).toBe(true);
	});

	test("counts wrong codes down, then burns the code", async () => {
		await issue();
		let state = { address: ADDRESS, nonce: NONCE };

		for (let left = EMAIL_CODE_ATTEMPTS - 1; left > 0; left--) {
			let result = await verifyEmailCode(models, state, "000000", NOW);
			expect(isFailure(result) && [result.error.reason, result.error.attemptsLeft]).toEqual([
				"invalid",
				left,
			]);
		}

		let last = await verifyEmailCode(models, state, "000000", NOW);
		expect(isFailure(last) && last.error.reason).toBe("exhausted");

		let right = await verifyEmailCode(models, state, CODE, NOW);
		expect(isFailure(right) && right.error.reason).toBe("missing");
	});

	test("refuses a code at the end of its lifetime", async () => {
		await issue();

		let result = await verifyEmailCode(
			models,
			{ address: ADDRESS, nonce: NONCE },
			CODE,
			NOW + EMAIL_CODE_TTL,
		);
		expect(isFailure(result) && result.error.reason).toBe("expired");
	});

	test("refuses the older code once a newer one was sent", async () => {
		await issue();
		await models.emailCodes.issue(ADDRESS, await digestEmailCode(NONCE, "999999"), NOW + 1);

		let result = await verifyEmailCode(models, { address: ADDRESS, nonce: NONCE }, CODE, NOW + 2);
		expect(isFailure(result) && result.error.reason).toBe("invalid");
	});
});

describe("usernameFromEmail", () => {
	test("folds the local part to the username alphabet", () => {
		expect(usernameFromEmail("Jane.Doe+news@example.com")).toBe("jane-doe-news");
	});

	test("falls back when nothing usable is left", () => {
		expect(usernameFromEmail("..@example.com")).toBe("user");
	});

	test("appends a suffix after a dash", () => {
		expect(usernameFromEmail("jane@example.com", "a1b2")).toBe("jane-a1b2");
	});
});

describe("resolveEmailSubject", () => {
	test("creates a verified subject with a derived username and a billing customer", async () => {
		let billing = new MemoryBilling();

		let { id } = unwrap(await resolveEmailSubject(models, billing, ADDRESS, PREFERENCES));
		let subject = await models.subjects.find(id);

		expect(subject?.email_address).toBe(ADDRESS);
		expect(subject?.username).toBe("jane");
		expect(subject?.display_name).toBe("jane");
		expect(subject).toMatchObject(PREFERENCES);
		expect(subject?.email_verified_at).not.toBeNull();
		expect(isSuccess(await billing.customers.findByEmail(ADDRESS))).toBe(true);
	});

	test("finds an existing subject in any letter case and marks its address verified", async () => {
		let existing = unwrap(
			await models.subjects.create({
				email_address: "Jane@Example.com",
				display_name: "Jane Doe",
				username: "jane",
				avatar: "",
				email_verified_at: null,
			}),
		);

		let { id } = unwrap(
			await resolveEmailSubject(models, new MemoryBilling(), ADDRESS, PREFERENCES),
		);

		expect(id).toBe(existing.id);
		expect((await models.subjects.find(id))?.email_verified_at).not.toBeNull();
	});

	test("matches an address only exactly, never as a pattern", async () => {
		unwrap(
			await models.subjects.create({
				email_address: "janexdoe@example.com",
				display_name: "Someone Else",
				username: "someone",
				avatar: "",
				email_verified_at: Date.now(),
			}),
		);

		let { id } = unwrap(
			await resolveEmailSubject(models, new MemoryBilling(), "jane_doe@example.com", PREFERENCES),
		);

		expect((await models.subjects.find(id))?.email_address).toBe("jane_doe@example.com");
	});

	test("steps around a taken username with a suffix", async () => {
		unwrap(
			await models.subjects.create({
				email_address: "other@example.com",
				display_name: "Other",
				username: "jane",
				avatar: "",
				email_verified_at: Date.now(),
			}),
		);

		let { id } = unwrap(
			await resolveEmailSubject(models, new MemoryBilling(), ADDRESS, PREFERENCES),
		);

		expect((await models.subjects.find(id))?.username).toMatch(/^jane-[0-9a-f]{4}$/);
	});
});
