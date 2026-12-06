/**
 * Tests for the WeatherKit wrappers: the coordinate, units and window each sends, the
 * window checked before it reaches Swift, and the attribution answered as itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, expectTypeOf, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import type {
	CurrentWeather,
	DayForecast,
	Forecast,
	HourForecast,
	MinuteForecast,
	WeatherAttribution,
	WeatherError,
} from "./weather.js";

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
	entries: [],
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

	test("forecast sends its resolution and window in milliseconds", async () => {
		let native = stubNative({ "weather.forecast": { value: FORECAST } });
		STUB.native = native;
		await weather.forecast({ ...HERE, by: "hour", in: "12 hours" });
		await weather.forecast({ ...HERE, by: "day", in: "5 days", units: "metric" });

		expect(native.calls.map((message) => message.args)).toEqual([
			{ ...HERE, units: null, by: "hour", milliseconds: 43_200_000 },
			{ ...HERE, units: "metric", by: "day", milliseconds: 432_000_000 },
		]);
	});

	test("forecast without a window covers all the resolution reaches", async () => {
		let native = stubNative({ "weather.forecast": { value: FORECAST } });
		STUB.native = native;
		await weather.forecast({ ...HERE, by: "day" });
		await weather.forecast({ ...HERE, by: "hour" });
		await weather.forecast({ ...HERE, by: "minute" });

		expect(native.calls.map((message) => message.args.milliseconds)).toEqual([
			864_000_000, 864_000_000, 3_600_000,
		]);
	});

	test("a window past the resolution's reach or under a minute fails with invalid without reaching Swift", async () => {
		let native = stubNative({ "weather.forecast": { value: FORECAST } });
		STUB.native = native;
		let results: Array<Result<Forecast, WeatherError>> = await Promise.all([
			weather.forecast({ ...HERE, by: "day", in: "11 days" }),
			weather.forecast({ ...HERE, by: "hour", in: "241 hours" }),
			weather.forecast({ ...HERE, by: "minute", in: "2 hours" }),
			weather.forecast({ ...HERE, by: "hour", in: "30 seconds" }),
			weather.forecast({ ...HERE, by: "day", in: "-1 day" }),
		]);

		expect(results.map((result) => isFailure(result) && result.error.code)).toEqual(
			Array(5).fill("invalid"),
		);
		expect(native.calls).toEqual([]);
	});

	test("forecast without a resolution is by day", async () => {
		let native = stubNative({ "weather.forecast": { value: FORECAST } });
		STUB.native = native;
		let result = await weather.forecast({ ...HERE, in: "5 days" });

		expectTypeOf(result).toEqualTypeOf<Result<Forecast<"day">, WeatherError>>();
		expect(native.calls[0]?.args).toEqual({
			...HERE,
			units: null,
			by: "day",
			milliseconds: 432_000_000,
		});
	});

	test("forecast entries are typed from the resolution", () => {
		expectTypeOf<Forecast<"day">["entries"]>().toEqualTypeOf<DayForecast[]>();
		expectTypeOf<Forecast<"hour">["entries"]>().toEqualTypeOf<HourForecast[]>();
		expectTypeOf<Forecast<"minute">["entries"]>().toEqualTypeOf<MinuteForecast[]>();
	});

	test("a minute forecast where WeatherKit has none fails with unsupported", async () => {
		STUB.native = stubNative({ "weather.forecast": { error: { code: "unsupported" } } });
		let result = await weather.forecast({ ...HERE, by: "minute" });

		expect(isFailure(result) && result.error.code).toBe("unsupported");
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
