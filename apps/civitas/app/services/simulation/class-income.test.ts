/**
 * Tests for income by social class: the household basket by size and ages, the class an income
 * places a household in, and the split of households by earners and pay.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import {
	classOfIncome,
	householdBasket,
	incomeClasses,
	middleShare,
	PAY_SPREAD,
	REFERENCE_EQUIVALENTS,
	serviceLeavers,
	valueOfTimeFactor,
} from "./class-income";
import { BUENOS_AIRES_MIX, SOCIAL_CLASSES } from "./social-classes";

describe("householdBasket", () => {
	test("a household of four adults of working age needs a little more than the reference", () => {
		let basket = householdBasket(4, [0, 0, 0, 1, 0, 0, 0]);
		expect(basket).toBeCloseTo((4 * 0.88) / REFERENCE_EQUIVALENTS);
	});

	test("one adult needs about a third of the household of four's basket", () => {
		let basket = householdBasket(1, [0, 0, 0, 1, 0, 0, 0]);
		expect(basket).toBeGreaterThan(0.25);
		expect(basket).toBeLessThan(0.35);
	});

	test("children and retirees need less than adults", () => {
		let adults = householdBasket(2, [0, 0, 0, 1, 0, 0, 0]);
		expect(householdBasket(2, [0, 1, 0, 0, 0, 0, 0])).toBeLessThan(adults);
		expect(householdBasket(2, [0, 0, 0, 0, 0, 1, 0])).toBeLessThan(adults);
	});
});

describe("classOfIncome", () => {
	test("places each income in the City's strata, poorest first", () => {
		let named = (baskets: number) => SOCIAL_CLASSES[classOfIncome(baskets)];
		expect(named(0.3)).toBe("extreme-lower");
		expect(named(0.8)).toBe("lower");
		expect(named(1.2)).toBe("working");
		expect(named(2)).toBe("lower-middle");
		expect(named(3.5)).toBe("middle");
		expect(named(8)).toBe("upper-middle");
	});
});

describe("incomeClasses", () => {
	test("households without an earner or a pension are below the indigence line", () => {
		let { shares } = incomeClasses([{ wages: 1, share: 1 }], 0, 0, 0.7);
		expect(shares[0]).toBeCloseTo(1);
	});

	test("shares add up to every household and follow the pay spread", () => {
		let { shares } = incomeClasses([{ wages: 1, share: 1 }], 1, 0, 0.7);
		expect(shares.reduce((sum, share) => sum + share, 0)).toBeCloseTo(1);
		let spread = PAY_SPREAD.map(({ factor, share }) => ({
			index: classOfIncome(factor / 0.7),
			share,
		}));
		for (let { index, share } of spread) expect(shares[index]).toBeGreaterThanOrEqual(share - 1e-9);
	});

	test("a second earner lifts households toward the middle class", () => {
		let pay = [{ wages: 1, share: 1 }];
		let one = middleShare(incomeClasses(pay, 1, 0, 0.7).shares);
		let two = middleShare(incomeClasses(pay, 2, 0, 0.7).shares);
		expect(two).toBeGreaterThan(one);
	});

	test("better-paid posts lift households toward the middle class", () => {
		let basic = middleShare(incomeClasses([{ wages: 0.94, share: 1 }], 1.4, 0, 0.7).shares);
		let offices = middleShare(incomeClasses([{ wages: 1.6, share: 1 }], 1.4, 0, 0.7).shares);
		expect(offices).toBeGreaterThan(basic);
	});

	test("each class's income lies inside its band", () => {
		let { shares, baskets } = incomeClasses([{ wages: 1, share: 1 }], 1.5, 0.2, 0.7);
		for (let [index, share] of shares.entries()) {
			if (share <= 0) continue;
			expect(classOfIncome(baskets[index] ?? 0)).toBe(index);
		}
	});
});

describe("serviceLeavers", () => {
	test("the better-off are overrepresented among families leaving for want of services", () => {
		let city = [0, 300, 300, 300, 100, 0, 0, 0];
		let leaving = serviceLeavers(city);
		let total = leaving.reduce((sum, count) => sum + count, 0);
		expect((leaving[4] ?? 0) / total).toBeGreaterThan(100 / 1000);
		expect((leaving[1] ?? 0) / total).toBeLessThan(300 / 1000);
		expect(leaving[0]).toBe(0);
	});
});

describe("valueOfTimeFactor", () => {
	test("averages 1 over the City's mix and grows with each class's income", () => {
		let mean = BUENOS_AIRES_MIX.reduce(
			(sum, share, index) => sum + share * valueOfTimeFactor(index),
			0,
		);
		expect(mean).toBeCloseTo(1, 9);
		expect(valueOfTimeFactor(1)).toBeLessThan(valueOfTimeFactor(4));
		expect(valueOfTimeFactor(4) / valueOfTimeFactor(1)).toBeCloseTo(3.5 / 0.77, 9);
	});
});
