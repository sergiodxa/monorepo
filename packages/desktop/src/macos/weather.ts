/**
 * Weather from WeatherKit for a coordinate: current conditions with alerts, and one
 * forecast by day, hour and minute over a window given as a duration. Needs
 * `capabilities: ["weatherkit"]`; Apple requires the attribution wherever the data shows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DurationInput } from "@sdxc/duration";
import type { Result } from "@sdxc/result";

import { toMs } from "@sdxc/duration";
import { failure } from "@sdxc/result";

import type { Coordinate } from "./maps.js";

import { call, NativeError } from "./call.js";

export type { Coordinate } from "./maps.js";

/**
 * Why a weather call failed: `offline` without a network, `denied` when the App ID or its
 * profile lacks WeatherKit, `invalid` for a coordinate off the globe or a window outside
 * one minute to ten days, `undeclared` without the `weatherkit` capability.
 */
export type WeatherErrorCode =
	| "invalid"
	| "offline"
	| "denied"
	| "undeclared"
	| "unavailable"
	| "aborted"
	| "bridge"
	| "failed";

/** A failed weather call, its `code` one of the codes this module answers. */
export interface WeatherError extends NativeError {
	code: WeatherErrorCode;
}

/**
 * The unit system of every measurement in an answer: °C, km/h, hPa, km, mm and mm/h in
 * `metric`; °F, mph, inHg, mi, in and in/h in `imperial`.
 */
export type Units = "metric" | "imperial";

/** WeatherKit's conditions. */
export type Condition =
	| "blizzard"
	| "blowingDust"
	| "blowingSnow"
	| "breezy"
	| "clear"
	| "cloudy"
	| "drizzle"
	| "flurries"
	| "foggy"
	| "freezingDrizzle"
	| "freezingRain"
	| "frigid"
	| "hail"
	| "haze"
	| "heavyRain"
	| "heavySnow"
	| "hot"
	| "hurricane"
	| "isolatedThunderstorms"
	| "mostlyClear"
	| "mostlyCloudy"
	| "partlyCloudy"
	| "rain"
	| "scatteredThunderstorms"
	| "sleet"
	| "smoky"
	| "snow"
	| "strongStorms"
	| "sunFlurries"
	| "sunShowers"
	| "thunderstorms"
	| "tropicalStorm"
	| "windy"
	| "wintryMix";

/** The kind of precipitation expected. */
export type Precipitation = "none" | "rain" | "snow" | "hail" | "sleet" | "mixed";

/** Which way air pressure is heading. */
export type PressureTrend = "rising" | "falling" | "steady";

/** The sixteen compass points. */
export type CompassDirection =
	| "N"
	| "NNE"
	| "NE"
	| "ENE"
	| "E"
	| "ESE"
	| "SE"
	| "SSE"
	| "S"
	| "SSW"
	| "SW"
	| "WSW"
	| "W"
	| "WNW"
	| "NW"
	| "NNW";

/** How serious an alert is; `unknown` when the issuing agency gives no level. */
export type AlertSeverity = "minor" | "moderate" | "severe" | "extreme" | "unknown";

/** The Apple Weather mark and legal link to show beside the data. */
export interface WeatherAttribution {
	serviceName: string;
	/** The page the attribution must link to. */
	legalPageURL: string;
	legalText: string;
	/** The combined mark for light backgrounds. */
	combinedMarkLightURL: string;
	/** The combined mark for dark backgrounds. */
	combinedMarkDarkURL: string;
	squareMarkURL: string;
}

/** The UV index and the exposure category WeatherKit gives it. */
export interface UVIndex {
	value: number;
	category: "low" | "moderate" | "high" | "veryHigh" | "extreme";
}

/** `speed` and `gust` in the answer's units; `direction` in degrees the wind blows from. */
export interface Wind {
	speed: number;
	gust: number | null;
	direction: number;
	compass: CompassDirection;
}

/** A warning a weather agency issued for the area. */
export interface WeatherAlert {
	summary: string;
	severity: AlertSeverity;
	/** The agency that issued it. */
	source: string;
	/** The area the alert covers, when the agency names one. */
	region: string | null;
	/** The page with the agency's full text, which Apple requires an alert to link to. */
	detailsURL: string;
}

/** Conditions now, measured in `units`. */
export interface CurrentWeather {
	/** ISO 8601. */
	date: string;
	condition: Condition;
	/** The condition in words, in the user's language. */
	description: string;
	/** An SF Symbol for the condition. */
	symbolName: string;
	temperature: number;
	apparentTemperature: number;
	dewPoint: number;
	/** From 0 to 1. */
	humidity: number;
	pressure: number;
	pressureTrend: PressureTrend;
	/** From 0 to 1. */
	cloudCover: number;
	uvIndex: UVIndex;
	visibility: number;
	isDaylight: boolean;
	wind: Wind;
	/** The area's active alerts; `null` where WeatherKit offers no alerts for the region. */
	alerts: WeatherAlert[] | null;
	units: Units;
	attribution: WeatherAttribution;
}

/** One day of a forecast; `date` is midnight where the coordinate is. */
export interface DayForecast {
	date: string;
	condition: Condition;
	description: string;
	symbolName: string;
	high: number;
	low: number;
	precipitation: Precipitation;
	/** From 0 to 1. */
	precipitationChance: number;
	precipitationAmount: number;
	snowfallAmount: number;
	uvIndex: UVIndex;
	sunrise: string | null;
	sunset: string | null;
	wind: Wind;
}

/** One hour of a forecast, starting at `date`. */
export interface HourForecast {
	date: string;
	condition: Condition;
	description: string;
	symbolName: string;
	temperature: number;
	apparentTemperature: number;
	dewPoint: number;
	humidity: number;
	pressure: number;
	pressureTrend: PressureTrend;
	visibility: number;
	precipitation: Precipitation;
	precipitationChance: number;
	precipitationAmount: number;
	cloudCover: number;
	uvIndex: UVIndex;
	isDaylight: boolean;
	wind: Wind;
}

/** One minute of precipitation, starting at `date`. */
export interface MinuteForecast {
	date: string;
	precipitation: Precipitation;
	precipitationChance: number;
	/** The rate in the answer's units per hour. */
	precipitationIntensity: number;
}

/**
 * Every list covers the same window at its own resolution: each day and hour it overlaps,
 * and its minutes within the next hour. `minutes` is `null` where WeatherKit has no minute
 * forecast, and `timeZone` (an IANA name) is `null` when the coordinate's zone is unknown.
 */
export interface Forecast {
	days: DayForecast[];
	hours: HourForecast[];
	minutes: MinuteForecast[] | null;
	timeZone: string | null;
	units: Units;
	attribution: WeatherAttribution;
}

/** Where to read the weather and how to measure it. */
export interface WeatherOptions extends Coordinate {
	/**
	 * The unit system; `null` follows the Mac's measurement system in Language & Region.
	 * @default null
	 */
	units?: Units | null;
	signal?: AbortSignal;
}

/** Where to forecast, and how far ahead. */
export interface ForecastOptions extends WeatherOptions {
	/**
	 * The window from now, from one minute to ten days, such as `"12 hours"` or `"5 days"`.
	 * @default "10 days"
	 */
	in?: DurationInput;
}

/** The forecast window WeatherKit can answer. */
const FORECAST_WINDOW_MS = { min: 60_000, max: 10 * 86_400_000 };

/** The conditions and alerts at a coordinate now. */
export async function current(
	options: WeatherOptions,
): Promise<Result<CurrentWeather, WeatherError>> {
	let { signal, units = null, ...coordinate } = options;
	let result = await call<CurrentWeather>(
		"weather",
		"current",
		{ ...coordinate, units },
		{ signal },
	);
	return result as Result<CurrentWeather, WeatherError>;
}

/**
 * The forecast over the window `in` gives, by day, hour and minute at once.
 * @example await weather.forecast({ ...here, in: "12 hours" });
 */
export async function forecast(options: ForecastOptions): Promise<Result<Forecast, WeatherError>> {
	let { signal, units = null, in: window = "10 days", ...coordinate } = options;
	let milliseconds = toMs(window);
	if (
		!Number.isFinite(milliseconds) ||
		milliseconds < FORECAST_WINDOW_MS.min ||
		milliseconds > FORECAST_WINDOW_MS.max
	) {
		return failure(
			new NativeError("invalid", "weather.forecast needs a window from one minute to ten days."),
		) as Result<Forecast, WeatherError>;
	}
	let result = await call<Forecast>(
		"weather",
		"forecast",
		{ ...coordinate, units, milliseconds },
		{ signal },
	);
	return result as Result<Forecast, WeatherError>;
}

/** The attribution alone, for a page that shows weather data it saved earlier. */
export async function attribution(
	options: { signal?: AbortSignal } = {},
): Promise<Result<WeatherAttribution, WeatherError>> {
	let result = await call<WeatherAttribution>("weather", "attribution", {}, options);
	return result as Result<WeatherAttribution, WeatherError>;
}
