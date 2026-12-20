/**
 * Tests for demographics: a city's qualified residents stay a subset of its age bands through
 * years of births, deaths, ageing and migration, and graduates carry their qualification into
 * older bands as they age.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import { YEAR } from "../calendar";
import { isConsistent } from "../qualifications";

describe("demographics", () => {
	test("keeps qualified residents within their bands as the city ages and grows", () => {
		let simulation = createSmallWorld();
		layoutStarterCity(simulation);
		buildStarterUtilities(simulation);
		simulation.advanceTo(2 * YEAR);

		let { population } = simulation.snapshot();
		let residents = Object.values(population).find((demographics) =>
			demographics.cohorts.some((count) => count > 0),
		);
		if (residents === undefined) throw new Error("the city has no residents");

		expect(isConsistent(residents.cohorts, residents.qualified)).toBe(true);
		expect(
			Object.values(residents.qualified)
				.flat()
				.some((count) => count > 0),
		).toBe(true);
	});
});
