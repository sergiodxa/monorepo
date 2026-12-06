/**
 * Weather from WeatherKit for a coordinate: current conditions with alerts, and forecasts
 * by day, hour or minute over a window given as a duration. Needs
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
 * profile lacks WeatherKit, `invalid` for a coordinate off the globe or a window the
 * resolution cannot cover, `unsupported` for a minute forecast where WeatherKit has none.
 */
export type WeatherErrorCode =
	| "invalid"
	| "unsupported"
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

/** The entry a forecast lists for each resolution. */
export interface ForecastEntries {
	day: DayForecast;
	hour: HourForecast;
	minute: MinuteForecast;
}

/** How finely a forecast splits its window. */
export type ForecastResolution = keyof ForecastEntries;

/**
 * One entry per day, hour or minute the window overlaps, the one in progress first.
 * `timeZone` (an IANA name) is `null` when the coordinate's zone is unknown.
 *
 * @template By The resolution the forecast was asked for.
 */
export interface Forecast<By extends ForecastResolution = ForecastResolution> {
	entries: Array<ForecastEntries[By]>;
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

/**
 * Where to forecast, how finely, and how far ahead.
 *
 * @template By The resolution of the entries.
 */
export interface ForecastOptions<By extends ForecastResolution = "day"> extends WeatherOptions {
	/**
	 * `day` reaches ten days ahead, `hour` 240 hours, `minute` the next hour.
	 * @default "day"
	 */
	by?: By;
	/**
	 * The window from now, at least one minute, such as `"12 hours"` or `"5 days"`.
	 * @default the most `by` reaches: `"10 days"`, `"240 hours"` or `"1 hour"`
	 */
	in?: DurationInput;
}

/** The longest window each resolution can forecast, in milliseconds and in words. */
const FORECAST_REACH: Record<ForecastResolution, { ms: number; words: string }> = {
	day: { ms: 10 * 86_400_000, words: "ten days" },
	hour: { ms: 240 * 3_600_000, words: "240 hours" },
	minute: { ms: 3_600_000, words: "one hour" },
};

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
 * The forecast over the window `in` gives, one entry per `by`. A window under a minute or
 * past the resolution's reach fails with `invalid` without reaching WeatherKit.
 *
 * @template By The resolution of the entries.
 * @example await weather.forecast({ ...here, by: "hour", in: "12 hours" });
 */
export async function forecast<By extends ForecastResolution = "day">(
	options: ForecastOptions<By>,
): Promise<Result<Forecast<By>, WeatherError>> {
	let { signal, units = null, by: given, in: window, ...coordinate } = options;
	let by: ForecastResolution = given ?? "day";
	let reach = FORECAST_REACH[by];
	let milliseconds = window === undefined ? reach.ms : toMs(window);
	if (!Number.isFinite(milliseconds) || milliseconds < 60_000 || milliseconds > reach.ms) {
		return failure(
			new NativeError(
				"invalid",
				`weather.forecast by ${by} needs a window from one minute to ${reach.words}.`,
			),
		) as Result<Forecast<By>, WeatherError>;
	}
	let result = await call<Forecast<By>>(
		"weather",
		"forecast",
		{ ...coordinate, units, by, milliseconds },
		{ signal },
	);
	return result as Result<Forecast<By>, WeatherError>;
}

/** The attribution alone, for a page that shows weather data it saved earlier. */
export async function attribution(
	options: { signal?: AbortSignal } = {},
): Promise<Result<WeatherAttribution, WeatherError>> {
	let result = await call<WeatherAttribution>("weather", "attribution", {}, options);
	return result as Result<WeatherAttribution, WeatherError>;
}
