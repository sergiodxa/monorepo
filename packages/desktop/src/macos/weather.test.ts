/**
 * Tests for the WeatherKit wrappers: the coordinate and range each sends, and that every
 * answer keeps the attribution Apple requires beside the data.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import type { CurrentWeather, WeatherAttribution } from "./weather.js";

import * as weather from "./weather.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

/** The attribution WeatherKit answers. */
const ATTRIBUTION: WeatherAttribution = {
	serviceName: "Apple Weather",
	legalPageURL: "https://weatherkit.apple.com/legal-attribution.html",
	legalText: "Weather data sources",
	combinedMarkLightURL: "https://weatherkit.apple.com/assets/branding/combined-mark-light.png",
	combinedMarkDarkURL: "https://weatherkit.apple.com/assets/branding/combined-mark-dark.png",
	squareMarkURL: "https://weatherkit.apple.com/assets/branding/square-mark.png",
};

/** Current conditions as Swift answers them. */
const NOW: CurrentWeather = {
	date: "2026-12-06T10:00:00Z",
	condition: "partlyCloudy",
	description: "Partly Cloudy",
	symbolName: "cloud.sun",
	temperature: 14.2,
	apparentTemperature: 13.1,
	dewPoint: 8,
	humidity: 0.66,
	pressure: 1016,
	pressureTrend: "steady",
	cloudCover: 0.4,
	uvIndex: 2,
	visibility: 20000,
	isDaylight: true,
	wind: { speed: 11, gust: null, direction: 220, compass: "SW" },
	attribution: ATTRIBUTION,
};

describe("weather", () => {
	test("current sends the coordinate and answers conditions with attribution", async () => {
		let native = stubNative({ "weather.current": { value: NOW } });
		STUB.native = native;
		let result = await weather.current({ latitude: 41.39, longitude: 2.17 });

		expect(isSuccess(result) && result.data.attribution).toEqual(ATTRIBUTION);
		expect(native.calls[0]?.args).toEqual({ latitude: 41.39, longitude: 2.17 });
	});

	test("forecast sends the range it was given", async () => {
		let native = stubNative({
			"weather.forecast": { value: { days: [], hours: [], attribution: ATTRIBUTION } },
		});
		STUB.native = native;
		await weather.forecast({ latitude: 1, longitude: 2, days: 3 });
		await weather.forecast({ latitude: 1, longitude: 2, hours: 12 });

		expect(native.calls.map((message) => message.args)).toEqual([
			{ latitude: 1, longitude: 2, days: 3 },
			{ latitude: 1, longitude: 2, hours: 12 },
		]);
	});

	test("a coordinate off the globe fails with invalid", async () => {
		STUB.native = stubNative({ "weather.current": { error: { code: "invalid" } } });
		let result = await weather.current({ latitude: 120, longitude: 0 });

		expect(isFailure(result) && result.error.code).toBe("invalid");
	});

	test("attribution answers the marks and legal link alone", async () => {
		STUB.native = stubNative({ "weather.attribution": { value: { attribution: ATTRIBUTION } } });
		let result = await weather.attribution();

		expect(isSuccess(result) && result.data.attribution.legalPageURL).toBe(
			ATTRIBUTION.legalPageURL,
		);
	});
});
