/**
 * Tests for the climate profile and weather draws: reproducible from a seed, long-run means
 * that match the normals, persistence that makes dry spells last, steady weather that repeats
 * the normals, and a trend that warms only when the game turns it on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { Weather } from "./climate";

import {
	BUENOS_AIRES_CLIMATE,
	DEFAULT_CLIMATE_SETTINGS,
	annualMeanIrradiance,
	coolingDegreeDays,
	coolingLoad,
	drawWeather,
	irradianceFor,
	normalWeather,
	solarCapacityFactor,
	sunlightFactor,
	warmWeatherWater,
} from "./climate";

/** Draws `years` of consecutive months from one seed with the given settings. */
function drawYears(
	years: number,
	settings = DEFAULT_CLIMATE_SETTINGS,
	seed = "climate-test",
): Weather[] {
	let random = createRandom(seed);
	let months: Weather[] = [];
	let previous: Weather | undefined;
	for (let index = 0; index < years * 12; index++) {
		previous = drawWeather(
			BUENOS_AIRES_CLIMATE,
			settings,
			index % 12,
			index * 30,
			random,
			previous,
		);
		months.push(previous);
	}
	return months;
}

describe("drawWeather", () => {
	test("the same seed draws the same weather", () => {
		expect(drawYears(5)).toEqual(drawYears(5));
		expect(drawYears(5, DEFAULT_CLIMATE_SETTINGS, "other")).not.toEqual(drawYears(5));
	});

	test("long-run means match the normals", () => {
		let months = drawYears(400);
		let rainfall = months.reduce((sum, month) => sum + month.rainfall, 0) / 400;
		let normalYear = BUENOS_AIRES_CLIMATE.months.reduce((sum, month) => sum + month.rainfall, 0);
		expect(rainfall / normalYear).toBeGreaterThan(0.95);
		expect(rainfall / normalYear).toBeLessThan(1.05);
		let januaries = months.filter((month) => month.month === 0);
		let meanJanuary =
			januaries.reduce((sum, month) => sum + month.temperature, 0) / januaries.length;
		expect(meanJanuary).toBeCloseTo(BUENOS_AIRES_CLIMATE.months[0]?.temperature ?? 0, 0);
	});

	test("no month rains below zero", () => {
		expect(drawYears(100).every((month) => month.rainfall > 0)).toBe(true);
	});

	test("anomalies persist from one month to the next", () => {
		let months = drawYears(400);
		let pairs = months
			.slice(1)
			.map((month, index) => [months[index]?.rainfallAnomaly ?? 0, month.rainfallAnomaly]);
		let mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
		let xs = pairs.map(([x]) => x ?? 0);
		let ys = pairs.map(([, y]) => y ?? 0);
		let mx = mean(xs);
		let my = mean(ys);
		let covariance = mean(xs.map((x, index) => (x - mx) * ((ys[index] ?? 0) - my)));
		let spread = Math.sqrt(mean(xs.map((x) => (x - mx) ** 2)) * mean(ys.map((y) => (y - my) ** 2)));
		expect(covariance / spread).toBeGreaterThan(BUENOS_AIRES_CLIMATE.persistence - 0.1);
		expect(covariance / spread).toBeLessThan(BUENOS_AIRES_CLIMATE.persistence + 0.1);
	});

	test("steady weather repeats the normals every year", () => {
		let months = drawYears(2, { weather: "steady", climateTrend: "none" });
		for (let month of months) {
			let normalMonth = BUENOS_AIRES_CLIMATE.months[month.month];
			expect(month.rainfall).toBe(normalMonth?.rainfall);
			expect(month.temperature).toBe(normalMonth?.temperature);
			expect(month.irradiance).toBe(normalMonth?.irradiance);
		}
	});

	test("steady and varying games consume the stream alike", () => {
		let steady = createRandom("same");
		let varying = createRandom("same");
		drawWeather(BUENOS_AIRES_CLIMATE, { weather: "steady", climateTrend: "none" }, 0, 0, steady);
		drawWeather(BUENOS_AIRES_CLIMATE, DEFAULT_CLIMATE_SETTINGS, 0, 0, varying);
		expect(steady.next()).toBe(varying.next());
	});

	test("the trend warms only when the game turns it on", () => {
		let random = () => createRandom("trend");
		let decadesLater = 3600 * 5;
		let still = drawWeather(
			BUENOS_AIRES_CLIMATE,
			{ weather: "steady", climateTrend: "none" },
			0,
			decadesLater,
			random(),
		);
		let warming = drawWeather(
			BUENOS_AIRES_CLIMATE,
			{ weather: "steady", climateTrend: "warming" },
			0,
			decadesLater,
			random(),
		);
		expect(still.temperature).toBe(BUENOS_AIRES_CLIMATE.months[0]?.temperature);
		expect(warming.temperature - still.temperature).toBeCloseTo(
			BUENOS_AIRES_CLIMATE.temperatureTrendPerDecade * 5,
		);
	});
});

describe("weather channels", () => {
	test("a wet month is dimmer and a dry one brighter, within bounds", () => {
		let january = BUENOS_AIRES_CLIMATE.months[0];
		if (january === undefined) throw new Error("missing January");
		expect(irradianceFor(january, january.rainfall)).toBe(january.irradiance);
		expect(irradianceFor(january, january.rainfall * 2)).toBeLessThan(january.irradiance);
		expect(irradianceFor(january, 0)).toBeGreaterThan(january.irradiance);
		expect(irradianceFor(january, january.rainfall * 20)).toBeCloseTo(january.irradiance * 0.6);
	});

	test("a Buenos Aires solar farm averages about 15% of its peak", () => {
		let factor = solarCapacityFactor(annualMeanIrradiance(BUENOS_AIRES_CLIMATE));
		expect(factor).toBeGreaterThan(0.13);
		expect(factor).toBeLessThan(0.17);
	});

	test("only months above the cooling base need cooling", () => {
		let [summer, winter] = drawYears(1, { weather: "steady", climateTrend: "none" }).filter(
			(month) => month.month === 0 || month.month === 6,
		);
		if (summer === undefined || winter === undefined) throw new Error("missing months");
		expect(coolingDegreeDays(summer, 30)).toBeGreaterThan(0);
		expect(coolingDegreeDays(winter, 30)).toBe(0);
	});

	test("a normal year's sunlight averages to the farm's rated output", () => {
		let total = 0;
		for (let month = 0; month < 12; month++) {
			total += sunlightFactor(normalWeather(BUENOS_AIRES_CLIMATE, month), BUENOS_AIRES_CLIMATE);
		}
		expect(total / 12).toBeCloseTo(1);
		let summer = sunlightFactor(normalWeather(BUENOS_AIRES_CLIMATE, 0), BUENOS_AIRES_CLIMATE);
		let winter = sunlightFactor(normalWeather(BUENOS_AIRES_CLIMATE, 6), BUENOS_AIRES_CLIMATE);
		expect(summer).toBeGreaterThan(1);
		expect(winter).toBeLessThan(1);
	});

	test("a warm month draws cooling power and outdoor water, a cold one neither", () => {
		let summer = normalWeather(BUENOS_AIRES_CLIMATE, 0);
		let winter = normalWeather(BUENOS_AIRES_CLIMATE, 6);
		expect(coolingLoad(10, summer)).toBeGreaterThan(0);
		expect(coolingLoad(10, winter)).toBe(0);
		expect(warmWeatherWater(100, summer)).toBeGreaterThan(0);
		expect(warmWeatherWater(100, winter)).toBe(0);
	});
});
