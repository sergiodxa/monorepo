/**
 * Tests for the developer's appraisal: discounting a lease's income, financing construction,
 * the residual a developer can bid for land, and the vacancy it expects once its homes are
 * added, so the land market's bids follow from documented arithmetic.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { AppraisalInput } from "./appraisal";

import { annuityFactor, appraise, expectedVacancy, financingCost, monthlyRate } from "./appraisal";

/** A small apartment block on a 99-year lease, at round numbers. */
const BASE: AppraisalInput = {
	rentableArea: 1_000,
	rentPerSquareMeter: 9,
	vacancy: 0.05,
	efficiency: 1,
	monthlyCosts: 1_200,
	groundRent: 300,
	leaseMonths: 99 * 12,
	monthlyDiscountRate: 0.005,
	constructionCost: 400_000,
	earthworks: 20_000,
	constructionMonths: 4,
	margin: 0.15,
};

describe("monthlyRate", () => {
	test("compounds back to the annual rate over twelve months", () => {
		expect((1 + monthlyRate(0.08)) ** 12 - 1).toBeCloseTo(0.08, 12);
	});

	test("a zero annual rate is a zero monthly rate", () => {
		expect(monthlyRate(0)).toBe(0);
	});
});

describe("annuityFactor", () => {
	test("is the present value of one a month for the term", () => {
		let rate = 0.01;
		let direct = Array.from({ length: 24 }, (_, month) => 1 / (1 + rate) ** (month + 1));
		expect(annuityFactor(rate, 24)).toBeCloseTo(
			direct.reduce((sum, value) => sum + value, 0),
			10,
		);
	});

	test("without discounting it counts the months", () => {
		expect(annuityFactor(0, 36)).toBe(36);
	});

	test("an expired term is worth nothing", () => {
		expect(annuityFactor(0.01, 0)).toBe(0);
		expect(annuityFactor(0.01, -5)).toBe(0);
	});

	test("a longer lease is worth more, with diminishing returns", () => {
		let thirty = annuityFactor(0.005, 30 * 12);
		let sixty = annuityFactor(0.005, 60 * 12);
		let ninetyNine = annuityFactor(0.005, 99 * 12);
		expect(sixty).toBeGreaterThan(thirty);
		expect(ninetyNine).toBeGreaterThan(sixty);
		expect(ninetyNine - sixty).toBeLessThan(sixty - thirty);
	});
});

describe("financingCost", () => {
	test("charges interest on the outlay for half the construction period", () => {
		expect(financingCost(100_000, 0.01, 6)).toBeCloseTo(100_000 * (1.01 ** 3 - 1), 6);
	});

	test("a building finished at once costs no financing", () => {
		expect(financingCost(100_000, 0.01, 0)).toBe(0);
	});
});

describe("expectedVacancy", () => {
	test("is the share of homes left empty once seekers fill what exists and is coming", () => {
		expect(
			expectedVacancy({ stock: 100, vacant: 10, underConstruction: 20, seekers: 15, added: 10 }),
		).toBeCloseTo((130 - 105) / 130, 12);
	});

	test("is zero when seekers outnumber every home", () => {
		expect(
			expectedVacancy({ stock: 50, vacant: 0, underConstruction: 0, seekers: 200, added: 24 }),
		).toBe(0);
	});

	test("a market with no homes and none added has nothing vacant", () => {
		expect(
			expectedVacancy({ stock: 0, vacant: 0, underConstruction: 0, seekers: 0, added: 0 }),
		).toBe(0);
	});

	test("adding homes no one seeks raises vacancy", () => {
		let base = { stock: 100, vacant: 5, underConstruction: 0, seekers: 5 };
		expect(expectedVacancy({ ...base, added: 24 })).toBeGreaterThan(
			expectedVacancy({ ...base, added: 0 }),
		);
	});
});

describe("appraise", () => {
	test("breaks the bid into revenue, income, value and cost", () => {
		let appraisal = appraise(BASE);
		let revenue = 1_000 * 9 * 0.95;
		let income = revenue - 1_200 - 300;
		let value = income * annuityFactor(0.005, 99 * 12);
		let financing = financingCost(420_000, 0.005, 4);
		let cost = 420_000 + financing;
		expect(appraisal.revenue).toBeCloseTo(revenue, 9);
		expect(appraisal.income).toBeCloseTo(income, 9);
		expect(appraisal.value).toBeCloseTo(value, 6);
		expect(appraisal.financing).toBeCloseTo(financing, 6);
		expect(appraisal.cost).toBeCloseTo(cost, 6);
		expect(appraisal.bid).toBeCloseTo(value / 1.15 - cost, 6);
	});

	test.each([
		["a higher rent", { rentPerSquareMeter: 12 }],
		["lower vacancy", { vacancy: 0 }],
		["a longer lease", { leaseMonths: 120 * 12 }],
		["cheaper money", { monthlyDiscountRate: 0.004 }],
		["flatter ground", { earthworks: 0 }],
		["a thinner margin", { margin: 0.05 }],
		["no ground rent", { groundRent: 0 }],
	])("%s raises the bid", (_, change) => {
		expect(appraise({ ...BASE, ...change }).bid).toBeGreaterThan(appraise(BASE).bid);
	});

	test("a building without utility service earns nothing, so its bid is minus its cost", () => {
		let appraisal = appraise({ ...BASE, efficiency: 0 });
		expect(appraisal.revenue).toBe(0);
		expect(appraisal.bid).toBeLessThan(0);
	});

	test("a lease with no months left supports no bid above minus the cost", () => {
		let appraisal = appraise({ ...BASE, leaseMonths: 0 });
		expect(appraisal.value).toBe(0);
		expect(appraisal.bid).toBeCloseTo(-appraisal.cost, 6);
	});

	test("an operating loss is valued as a loss, never floored", () => {
		let appraisal = appraise({ ...BASE, rentPerSquareMeter: 0.5 });
		expect(appraisal.income).toBeLessThan(0);
		expect(appraisal.value).toBeLessThan(0);
	});
});
