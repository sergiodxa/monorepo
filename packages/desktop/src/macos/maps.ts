/**
 * Apple Maps from a route: place search and completions, geocoding, directions and travel
 * times, a map picture with markers as base64 PNG, and places opened in the Maps app.
 * None of it reads the Mac's position; `location.current()` does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** A point on Earth in degrees. */
export interface Coordinate {
	latitude: number;
	longitude: number;
}

/** A place Apple Maps knows. Fields Maps has no value for are left out. */
export interface Place extends Coordinate {
	name: string;
	/** One line: street, city, region with postal code, country. */
	address: string;
	phone?: string;
	url?: string;
	/** A point-of-interest category such as `"cafe"` or `"museum"`. */
	category?: string;
}

/** How `search` narrows its results. */
export interface SearchOptions {
	/** Prefers places around this point. */
	near?: Coordinate;
	/**
	 * Meters around `near`.
	 * @default 5000
	 */
	radius?: number;
	/** @default 10 */
	limit?: number;
}

/** A completion for a partly typed query, as the Maps search field suggests it. */
export interface Completion {
	title: string;
	subtitle: string;
}

/** How a route is travelled. */
export type Transport = "automobile" | "walking" | "transit";

/** Two points and how to travel between them. */
export interface RouteRequest {
	from: Coordinate;
	to: Coordinate;
	/** @default "automobile" */
	transport?: Transport;
}

/** The first route Maps suggests. */
export interface Directions {
	name: string;
	/** Meters. */
	distance: number;
	/** Seconds of expected travel. */
	duration: number;
	steps: { instructions: string; distance: number }[];
	/** The route's path as `[latitude, longitude]` pairs, ready for a polyline. */
	polyline: [number, number][];
}

/** The expected travel time for a route leaving now. */
export interface TravelTime {
	distance: number;
	duration: number;
	/** ISO 8601 times. */
	departure: string;
	arrival: string;
}

/** A pin drawn on a snapshot. */
export interface Marker extends Coordinate {
	title?: string;
	/**
	 * `#rrggbb`, `#rgb` or a system color name (`blue`, `green`, `orange`…).
	 * @default "red"
	 */
	color?: string;
}

/** What a snapshot shows; without `center` it centers on the first marker. */
export interface SnapshotOptions {
	center?: Coordinate;
	/** Degrees of latitude and longitude visible, which wins over `radius`. */
	span?: { latitudeDelta: number; longitudeDelta: number };
	/**
	 * Meters from the center to the edges.
	 * @default 1000
	 */
	radius?: number;
	/** @default 600 */
	width?: number;
	/** @default 400 */
	height?: number;
	/**
	 * Pixels per point, from 1 to 4.
	 * @default 2
	 */
	scale?: number;
	markers?: Marker[];
	/** Follows the system appearance when left out. */
	appearance?: "light" | "dark";
}

/** A place to open in Maps: a point with an optional label, or a search. */
export type OpenTarget = (Coordinate & { name?: string }) | { query: string };

/**
 * Places matching `query`, a name, an address or a kind of place ("coffee"). Fails with
 * `offline` without a network and `throttled` when Apple limits the app's requests.
 */
export async function search(
	query: string,
	options: SearchOptions = {},
): Promise<Result<Place[], NativeError>> {
	return call<Place[]>("maps", "search", { query, ...options });
}

/** Completions for a partly typed query; `[]` when Maps suggests nothing within five seconds. */
export async function complete(
	fragment: string,
	options: { near?: Coordinate } = {},
): Promise<Result<Completion[], NativeError>> {
	return call<Completion[]>("maps", "complete", { fragment, ...options });
}

/** The places an address names, most likely first. Fails with `not-found` for none. */
export async function geocode(address: string): Promise<Result<Place[], NativeError>> {
	return call<Place[]>("maps", "geocode", { address });
}

/** The address at a point. Fails with `not-found` for a point no address covers. */
export async function reverseGeocode(point: Coordinate): Promise<Result<Place[], NativeError>> {
	return call<Place[]>("maps", "reverseGeocode", { ...point });
}

/** Turn-by-turn directions and the route's path. Fails with `not-found` when no route exists. */
export async function directions(request: RouteRequest): Promise<Result<Directions, NativeError>> {
	return call<Directions>("maps", "directions", { ...request });
}

/** The travel time for a route leaving now, cheaper than `directions` when no path is needed. */
export async function eta(request: RouteRequest): Promise<Result<TravelTime, NativeError>> {
	return call<TravelTime>("maps", "eta", { ...request });
}

/** A map picture as base64 PNG, ready for `data:image/png;base64,…` or `files.write`. */
export async function snapshot(options: SnapshotOptions): Promise<Result<string, NativeError>> {
	return call<string>("maps", "snapshot", { ...options });
}

/** Opens a point or a search in the Maps app. */
export async function open(target: OpenTarget): Promise<Result<void, NativeError>> {
	return call("maps", "open", { ...target });
}
