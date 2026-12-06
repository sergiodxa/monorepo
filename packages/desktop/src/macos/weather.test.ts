/**
 * Tests for the WeatherKit wrappers: the coordinate, units and window each sends, the
 * window checked before it reaches Swift, and the attribution answered as itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import type { CurrentWeather, Forecast, WeatherAttribution } from "./weather.js";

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
	uvIndex: { value: 2, category: "low" },
	visibility: 20,
	isDaylight: true,
	wind: { speed: 11, gust: null, direction: 220, compass: "SW" },
	alerts: [],
	units: "metric",
	attribution: ATTRIBUTION,
};

/** An empty forecast as Swift answers it. */
const FORECAST: Forecast = {
	days: [],
	hours: [],
	minutes: null,
	timeZone: "Europe/Madrid",
	units: "metric",
	attribution: ATTRIBUTION,
};

/** Barcelona. */
const HERE = { latitude: 41.39, longitude: 2.17 };

describe("weather", () => {
	test("current sends the coordinate and follows the Mac's units by default", async () => {
		let native = stubNative({ "weather.current": { value: NOW } });
		STUB.native = native;
		let result = await weather.current(HERE);

		expect(isSuccess(result) && result.data.attribution).toEqual(ATTRIBUTION);
		expect(native.calls[0]?.args).toEqual({ ...HERE, units: null });
	});

	test("current sends the units it was given", async () => {
		let native = stubNative({ "weather.current": { value: { ...NOW, units: "imperial" } } });
		STUB.native = native;
		await weather.current({ ...HERE, units: "imperial" });

		expect(native.calls[0]?.args).toEqual({ ...HERE, units: "imperial" });
	});

	test("forecast sends its window in milliseconds, ten days by default", async () => {
		let native = stubNative({ "weather.forecast": { value: FORECAST } });
		STUB.native = native;
		await weather.forecast({ ...HERE, in: "12 hours" });
		await weather.forecast({ ...HERE, in: "5 days", units: "metric" });
		await weather.forecast(HERE);

		expect(native.calls.map((message) => message.args)).toEqual([
			{ ...HERE, units: null, milliseconds: 43_200_000 },
			{ ...HERE, units: "metric", milliseconds: 432_000_000 },
			{ ...HERE, units: null, milliseconds: 864_000_000 },
		]);
	});

	test("a window outside one minute to ten days fails with invalid without reaching Swift", async () => {
		let native = stubNative({ "weather.forecast": { value: FORECAST } });
		STUB.native = native;
		let long = await weather.forecast({ ...HERE, in: "11 days" });
		let short = await weather.forecast({ ...HERE, in: "30 seconds" });
		let negative = await weather.forecast({ ...HERE, in: "-1 day" });

		expect([long, short, negative].map((result) => isFailure(result) && result.error.code)).toEqual(
			["invalid", "invalid", "invalid"],
		);
		expect(native.calls).toEqual([]);
	});

	test("a coordinate off the globe fails with invalid", async () => {
		STUB.native = stubNative({ "weather.current": { error: { code: "invalid" } } });
		let result = await weather.current({ latitude: 120, longitude: 0 });

		expect(isFailure(result) && result.error.code).toBe("invalid");
	});

	test("an aborted signal fails with aborted without reaching Swift", async () => {
		let native = stubNative({ "weather.current": { value: NOW } });
		STUB.native = native;
		let result = await weather.current({ ...HERE, signal: AbortSignal.abort() });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls).toEqual([]);
	});

	test("attribution answers the marks and legal link as the value itself", async () => {
		STUB.native = stubNative({ "weather.attribution": { value: ATTRIBUTION } });
		let result = await weather.attribution();

		expect(isSuccess(result) && result.data).toEqual(ATTRIBUTION);
	});
});
