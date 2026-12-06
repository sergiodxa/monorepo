/**
 * Weather from WeatherKit for a coordinate: current conditions and daily or hourly
 * forecasts in metric units. Needs `capabilities: ["weatherkit"]`, and every answer
 * carries the attribution Apple requires wherever the app shows the data.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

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

/** A point on the globe in degrees, latitude from -90 to 90 and longitude from -180 to 180. */
export interface Coordinate {
	latitude: number;
	longitude: number;
}

/** Speeds in km/h, `direction` in degrees the wind blows from. */
export interface Wind {
	speed: number;
	gust: number | null;
	direction: number;
	/** Such as `"NNE"`. */
	compass: string;
}

/** Conditions now; temperatures in °C, pressure in hPa, visibility in meters. */
export interface CurrentWeather {
	/** ISO 8601. */
	date: string;
	/** WeatherKit's condition, such as `"partlyCloudy"`. */
	condition: string;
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
	pressureTrend: string;
	/** From 0 to 1. */
	cloudCover: number;
	uvIndex: number;
	visibility: number;
	isDaylight: boolean;
	wind: Wind;
	attribution: WeatherAttribution;
}

/** One day of a forecast. */
export interface DayForecast {
	date: string;
	condition: string;
	description: string;
	symbolName: string;
	high: number;
	low: number;
	/** `none`, `rain`, `snow`, `hail`, `sleet` or `mixed`. */
	precipitation: string;
	precipitationChance: number;
	uvIndex: number;
	sunrise: string | null;
	sunset: string | null;
	wind: Wind;
}

/** One hour of a forecast. */
export interface HourForecast {
	date: string;
	condition: string;
	description: string;
	symbolName: string;
	temperature: number;
	apparentTemperature: number;
	humidity: number;
	precipitation: string;
	precipitationChance: number;
	cloudCover: number;
	uvIndex: number;
	isDaylight: boolean;
	wind: Wind;
}

/** A forecast by day or by hour; the other list is empty. */
export interface Forecast {
	days: DayForecast[];
	hours: HourForecast[];
	attribution: WeatherAttribution;
}

/** Where and how far ahead to forecast. */
export interface ForecastOptions extends Coordinate {
	/**
	 * Days from today, at most 10.
	 * @default 10
	 */
	days?: number;
	/** Hours from now, at most 240; given, the forecast is hourly. */
	hours?: number;
}

/** The conditions at `coordinate` now. Fails with `invalid` for a coordinate off the globe. */
export async function current(
	coordinate: Coordinate,
): Promise<Result<CurrentWeather, NativeError>> {
	return call<CurrentWeather>("weather", "current", { ...coordinate });
}

/** A daily forecast, or an hourly one when `hours` is given. */
export async function forecast(options: ForecastOptions): Promise<Result<Forecast, NativeError>> {
	return call<Forecast>("weather", "forecast", { ...options });
}

/** The attribution alone, for a page that shows weather data it saved earlier. */
export async function attribution(): Promise<
	Result<{ attribution: WeatherAttribution }, NativeError>
> {
	return call<{ attribution: WeatherAttribution }>("weather", "attribution");
}
