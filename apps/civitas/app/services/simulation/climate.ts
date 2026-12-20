/**
 * A scenario's climate and the weather drawn from it: twelve monthly normals, and each month's
 * weather drawn around them from the `climate` stream, with anomalies that persist from month to
 * month so dry and warm spells last. Pure functions, so the climate system and tests share them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

import type { GameSettings } from "./settings";

/** One month's long-run averages. */
export interface MonthlyNormal {
	/** Mean daily temperature, °C. */
	temperature: number;
	/** Mean daily maximum minus minimum, °C. */
	temperatureRange: number;
	/** Mean monthly rainfall, mm. */
	rainfall: number;
	/** Mean days with at least 1 mm of rain. */
	rainDays: number;
	/** Mean global horizontal irradiance, kWh/m² a day. */
	irradiance: number;
	/** Mean wind speed at 10 m, m/s. */
	windSpeed: number;
	/** Direction the prevailing wind blows from, degrees clockwise from north. */
	windFrom: number;
}

/** A scenario's climate: twelve normals, how much a month varies, and an optional trend. */
export interface ClimateProfile {
	/** January first, December last. */
	months: ReadonlyArray<MonthlyNormal>;
	/** Standard deviation of one month's rainfall over its mean. */
	rainfallVariation: number;
	/** Standard deviation of a month's mean temperature around its normal, °C. */
	temperatureVariation: number;
	/** Correlation of a month's anomaly with the previous month's, from 0 (none) to below 1. */
	persistence: number;
	/** Warming per decade of play, °C, applied when the game's climate trend is on. */
	temperatureTrendPerDecade: number;
	/** Relative change in rainfall per decade of play, applied when the trend is on. */
	rainfallTrendPerDecade: number;
}

/**
 * The game settings that shape the weather: `weather` draws each month around its normal or
 * repeats the normals, and `climateTrend` applies the profile's trend per decade or keeps the
 * climate stationary.
 */
export type ClimateSettings = Pick<GameSettings, "weather" | "climateTrend">;

/** One month's drawn weather, the authoritative record the climate system saves. */
export interface Weather {
	/** Month of the year, 0 for January. */
	month: number;
	/** Mean daily temperature, °C. */
	temperature: number;
	/** Total rainfall, mm. */
	rainfall: number;
	/** Mean global horizontal irradiance, kWh/m² a day. */
	irradiance: number;
	/** Mean wind speed, m/s. */
	windSpeed: number;
	/** Prevailing wind direction, degrees clockwise from north. */
	windFrom: number;
	/** Standardised rainfall anomaly the next month's draw persists from. */
	rainfallAnomaly: number;
	/** Standardised temperature anomaly the next month's draw persists from. */
	temperatureAnomaly: number;
}

/** The settings a new game starts with: weather that varies, and no trend. */
export const DEFAULT_CLIMATE_SETTINGS: ClimateSettings = {
	weather: "normal",
	climateTrend: "none",
};

/**
 * Approximate normals for central Buenos Aires: about 1,260 mm of rain a year, warm humid
 * summers and mild winters, north-easterly winds most of the year and the south-westerly
 * pampero in winter. Illustrative magnitudes, to calibrate against measured series.
 */
export const BUENOS_AIRES_CLIMATE: ClimateProfile = {
	months: [
		normal(24.8, 9.5, 121, 8, 6.9, 4.2, 60),
		normal(23.6, 9.0, 123, 7, 6.1, 4.0, 60),
		normal(21.9, 8.8, 141, 8, 5.0, 3.8, 70),
		normal(18.1, 8.5, 128, 8, 3.7, 3.6, 80),
		normal(14.9, 8.2, 92, 7, 2.7, 3.6, 120),
		normal(12.0, 7.8, 64, 7, 2.2, 3.8, 220),
		normal(11.2, 8.0, 70, 7, 2.4, 4.0, 220),
		normal(12.6, 8.5, 70, 7, 3.2, 4.2, 200),
		normal(14.6, 8.8, 72, 7, 4.3, 4.4, 90),
		normal(17.8, 9.0, 125, 9, 5.4, 4.4, 60),
		normal(20.7, 9.3, 114, 9, 6.4, 4.4, 60),
		normal(23.3, 9.5, 120, 8, 6.9, 4.3, 60),
	],
	rainfallVariation: 0.6,
	temperatureVariation: 1.2,
	persistence: 0.3,
	temperatureTrendPerDecade: 0.25,
	rainfallTrendPerDecade: 0.02,
};

/**
 * How strongly a wet month dims the sky: irradiance falls by this share for each 100% of
 * rainfall above the month's normal, since rain comes with cloud.
 */
export const CLOUD_DIMMING = 0.25;

/** The dimmest and brightest a month's irradiance may be, as shares of its normal. */
export const IRRADIANCE_BOUNDS = { min: 0.6, max: 1.15 };

/** Mean daily temperature above which buildings with cooling draw extra power, °C. */
export const COOLING_BASE_TEMPERATURE = 24;

/** Mean daily temperature above which households use more water outdoors and for cooling, °C. */
export const WATER_DEMAND_BASE_TEMPERATURE = 18;

/** Extra m³ a day each resident uses for each °C the month's mean is above the water base. */
export const WATER_PER_RESIDENT_PER_DEGREE = 0.005;

/** Irradiance at which a solar panel produces its rated peak power, kW/m². */
export const SOLAR_REFERENCE_IRRADIANCE = 1;

/** Share of the ideal solar yield a farm delivers after heat, soiling, wiring and inverters. */
export const SOLAR_PERFORMANCE_RATIO = 0.8;

/** Hours in a day, for turning a daily irradiance into an average power. */
export const HOURS_PER_DAY = 24;

/** Days of play in a decade of the 360-day calendar, for scaling the trend. */
export const DAYS_PER_DECADE = 3600;

/** Builds one month's normal from its values in the documented units. */
function normal(
	temperature: number,
	temperatureRange: number,
	rainfall: number,
	rainDays: number,
	irradiance: number,
	windSpeed: number,
	windFrom: number,
): MonthlyNormal {
	return { temperature, temperatureRange, rainfall, rainDays, irradiance, windSpeed, windFrom };
}

/**
 * One standard normal draw by Box–Muller, from two uniform draws, so the stream advances by
 * exactly two draws whatever the value.
 */
export function standardNormal(random: Random): number {
	let u = 1 - random.next();
	let v = random.next();
	return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/**
 * Carries an anomaly into the next month: a share `persistence` of the previous anomaly plus a
 * fresh draw scaled so the anomaly keeps unit variance.
 */
export function persistAnomaly(previous: number, persistence: number, fresh: number): number {
	return persistence * previous + Math.sqrt(1 - persistence * persistence) * fresh;
}

/**
 * Rainfall for a standardised anomaly: a lognormal with the normal's mean and the profile's
 * variation, so the long-run average matches the normal and no month rains below zero.
 */
export function rainfallFor(mean: number, variation: number, anomaly: number): number {
	let sigma = Math.sqrt(Math.log(1 + variation * variation));
	return mean * Math.exp(sigma * anomaly - (sigma * sigma) / 2);
}

/**
 * Draws a month's weather. The draw always takes four uniform values from the stream, steady or
 * not, so a game's other climate draws never shift with its settings. `elapsedDays` scales the
 * trend; `previous` carries last month's anomalies, or none at the founding.
 */
export function drawWeather(
	profile: ClimateProfile,
	settings: ClimateSettings,
	month: number,
	elapsedDays: number,
	random: Random,
	previous?: Weather,
): Weather {
	let normalMonth = profile.months[month] ?? profile.months[0];
	if (normalMonth === undefined) throw new RangeError("A climate profile needs twelve months.");
	let freshRain = standardNormal(random);
	let freshHeat = standardNormal(random);
	let steady = settings.weather === "steady";
	let rainfallAnomaly = steady
		? 0
		: persistAnomaly(previous?.rainfallAnomaly ?? 0, profile.persistence, freshRain);
	let temperatureAnomaly = steady
		? 0
		: persistAnomaly(previous?.temperatureAnomaly ?? 0, profile.persistence, freshHeat);
	let decades = settings.climateTrend === "warming" ? elapsedDays / DAYS_PER_DECADE : 0;
	let meanRainfall = normalMonth.rainfall * (1 + profile.rainfallTrendPerDecade * decades);
	let rainfall = steady
		? meanRainfall
		: rainfallFor(meanRainfall, profile.rainfallVariation, rainfallAnomaly);
	let temperature =
		normalMonth.temperature +
		profile.temperatureTrendPerDecade * decades +
		profile.temperatureVariation * temperatureAnomaly;
	return {
		month,
		temperature,
		rainfall,
		irradiance: irradianceFor(normalMonth, rainfall),
		windSpeed: normalMonth.windSpeed,
		windFrom: normalMonth.windFrom,
		rainfallAnomaly,
		temperatureAnomaly,
	};
}

/**
 * A month's irradiance from its rainfall: a wetter month than normal is cloudier, within the
 * documented bounds, and a normal month shines exactly at its normal.
 */
export function irradianceFor(normalMonth: MonthlyNormal, rainfall: number): number {
	let wetness = normalMonth.rainfall > 0 ? rainfall / normalMonth.rainfall - 1 : 0;
	let share = Math.min(
		IRRADIANCE_BOUNDS.max,
		Math.max(IRRADIANCE_BOUNDS.min, 1 - CLOUD_DIMMING * wetness),
	);
	return normalMonth.irradiance * share;
}

/**
 * A solar farm's average output as a share of its rated peak: the day's irradiance spread over
 * 24 hours against the reference irradiance, times the performance ratio.
 */
export function solarCapacityFactor(irradiance: number): number {
	return (irradiance / (HOURS_PER_DAY * SOLAR_REFERENCE_IRRADIANCE)) * SOLAR_PERFORMANCE_RATIO;
}

/** Cooling degree-days over `days` at the month's mean temperature, above the cooling base. */
export function coolingDegreeDays(weather: Weather, days: number): number {
	return Math.max(0, weather.temperature - COOLING_BASE_TEMPERATURE) * days;
}

/** The mean irradiance of a normal year, kWh/m² a day, for sizing a solar farm's peak. */
export function annualMeanIrradiance(profile: ClimateProfile): number {
	let total = 0;
	for (let month of profile.months) total += month.irradiance;
	return profile.months.length > 0 ? total / profile.months.length : 0;
}

/**
 * A month's weather exactly at its normal, with no anomaly to persist: what a save from before
 * weather starts from, so its first drawn month follows a neutral one.
 */
export function normalWeather(profile: ClimateProfile, month: number): Weather {
	let normalMonth = profile.months[month] ?? profile.months[0];
	if (normalMonth === undefined) throw new RangeError("A climate profile needs twelve months.");
	return {
		month,
		temperature: normalMonth.temperature,
		rainfall: normalMonth.rainfall,
		irradiance: normalMonth.irradiance,
		windSpeed: normalMonth.windSpeed,
		windFrom: normalMonth.windFrom,
		rainfallAnomaly: 0,
		temperatureAnomaly: 0,
	};
}

/**
 * How this month's sun compares with a normal year's mean: a solar farm's rated output is its
 * mean over a normal year, so it produces that output times this factor.
 */
export function sunlightFactor(weather: Weather, profile: ClimateProfile): number {
	let mean = annualMeanIrradiance(profile);
	return mean > 0 ? weather.irradiance / mean : 1;
}

/** Extra kW a building with `cooling` kW per °C draws in a month this warm. */
export function coolingLoad(cooling: number, weather: Weather): number {
	return cooling * Math.max(0, weather.temperature - COOLING_BASE_TEMPERATURE);
}

/** Extra m³ a day `residents` use for outdoor and cooling water in a month this warm. */
export function warmWeatherWater(residents: number, weather: Weather): number {
	let warmth = Math.max(0, weather.temperature - WATER_DEMAND_BASE_TEMPERATURE);
	return residents * WATER_PER_RESIDENT_PER_DEGREE * warmth;
}
