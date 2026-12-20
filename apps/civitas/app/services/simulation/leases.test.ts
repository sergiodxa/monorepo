/**
 * Tests for the lease rules a game's tenure settings choose: term lengths, what happens at
 * expiry and why, what a renewal and a resale cost, and the ground rent a premium carries.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { MONTH, YEAR } from "./calendar";
import {
	DEFAULT_LEASE_POLICY,
	groundRent,
	leaseTerm,
	remainingMonths,
	renewalDecision,
	renewalPremium,
	resaleCharge,
} from "./leases";

describe("leaseTerm", () => {
	test("is the policy's years for the use, in minutes", () => {
		expect(leaseTerm(DEFAULT_LEASE_POLICY, "residential")).toBe(99 * YEAR);
		expect(leaseTerm(DEFAULT_LEASE_POLICY, "commercial")).toBe(60 * YEAR);
		expect(leaseTerm(DEFAULT_LEASE_POLICY, "industrial")).toBe(30 * YEAR);
		expect(leaseTerm(DEFAULT_LEASE_POLICY, "mixed")).toBe(99 * YEAR);
	});
});

describe("remainingMonths", () => {
	test("counts whole months left, and none once expired", () => {
		let lease = { startsAt: 0, expiresAt: 10 * YEAR };
		expect(remainingMonths(lease, 0)).toBe(120);
		expect(remainingMonths(lease, 10 * YEAR - MONTH / 2)).toBe(0);
		expect(remainingMonths(lease, 11 * YEAR)).toBe(0);
	});
});

describe("renewalDecision", () => {
	let clear = { usePermitted: true, reserved: false, plannedWork: false };

	test("renews automatically when the government has no plans for the land", () => {
		expect(renewalDecision(DEFAULT_LEASE_POLICY, clear)).toEqual({ renew: true });
	});

	test.each([
		["a rezoning that no longer permits the use", { usePermitted: false }, "use-not-permitted"],
		["a reservation", { reserved: true }, "reserved"],
		["a planned public work", { plannedWork: true }, "planned-work"],
	] as const)("%s blocks renewal", (_, change, cause) => {
		expect(renewalDecision(DEFAULT_LEASE_POLICY, { ...clear, ...change })).toEqual({
			renew: false,
			cause,
		});
	});

	test("the first blocking cause in a fixed order is the one reported", () => {
		expect(
			renewalDecision(DEFAULT_LEASE_POLICY, {
				usePermitted: false,
				reserved: true,
				plannedWork: true,
			}),
		).toEqual({ renew: false, cause: "planned-work" });
	});

	test("under the revert setting every lease returns to the government", () => {
		expect(renewalDecision({ ...DEFAULT_LEASE_POLICY, renewal: "revert" }, clear)).toEqual({
			renew: false,
			cause: "policy-reverts",
		});
	});
});

describe("renewalPremium", () => {
	test("charges the appraised premium for the added years by default", () => {
		expect(renewalPremium(DEFAULT_LEASE_POLICY, 250_000)).toBe(250_000);
	});

	test("is free under the free-renewal setting", () => {
		expect(renewalPremium({ ...DEFAULT_LEASE_POLICY, renewalPrice: "free" }, 250_000)).toBe(0);
	});

	test("never charges for a site worth nothing", () => {
		expect(renewalPremium(DEFAULT_LEASE_POLICY, -10)).toBe(0);
	});
});

describe("resaleCharge", () => {
	test("free resale charges nothing", () => {
		let charge = resaleCharge(DEFAULT_LEASE_POLICY, 80_000);
		expect(isSuccess(charge) && charge.data).toBe(0);
	});

	test("a transfer duty is a share of the price", () => {
		let charge = resaleCharge(
			{ ...DEFAULT_LEASE_POLICY, resale: "duty", transferDuty: 0.03 },
			80_000,
		);
		expect(isSuccess(charge) && charge.data).toBeCloseTo(2_400, 9);
	});

	test("forbidden resale is refused with a reason", () => {
		let charge = resaleCharge({ ...DEFAULT_LEASE_POLICY, resale: "forbidden" }, 80_000);
		expect(isFailure(charge) && charge.error.code).toBe("resale-forbidden");
	});
});

describe("groundRent", () => {
	test("is none by default", () => {
		expect(groundRent(DEFAULT_LEASE_POLICY, 300_000)).toBe(0);
	});

	test("is a monthly share of the premium when the setting charges it", () => {
		expect(groundRent({ ...DEFAULT_LEASE_POLICY, groundRentShare: 0.002 }, 300_000)).toBeCloseTo(
			600,
			9,
		);
	});
});
