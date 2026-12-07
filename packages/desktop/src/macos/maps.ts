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

/** Aborting the signal ends the MapKit request and fails the call with `aborted`. */
export interface AbortOptions {
	signal?: AbortSignal;
}

/** How `search` narrows its results. */
export interface SearchOptions extends AbortOptions {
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

/** How `complete` narrows its suggestions. */
export interface CompleteOptions extends AbortOptions {
	/** Prefers suggestions within about 10 km of this point. */
	near?: Coordinate;
}

/** A suggestion for a partly typed query, as the Maps search field shows it; `resolve` turns it into a place. */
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

/** What `directions` takes beyond the route. */
export interface DirectionsOptions extends AbortOptions {
	/**
	 * Answers every route Maps suggests rather than only the best one.
	 * @default false
	 */
	alternatives?: boolean;
}

/** One instruction of a route, with the meters it covers. */
export interface RouteStep {
	instructions: string;
	distance: number;
}

/** A route Maps suggests. */
export interface Route {
	name: string;
	/** Meters. */
	distance: number;
	/** Seconds of expected travel. */
	duration: number;
	steps: RouteStep[];
	/** The route's path as `[latitude, longitude]` pairs, ready for a polyline. */
	polyline: [number, number][];
}

/** The expected travel time for a route leaving now. */
export interface TravelTime {
	/** Meters. */
	distance: number;
	/** Seconds. */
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

/**
 * What a snapshot shows. Without `center` it centers on the markers and widens past
 * `radius` until every marker fits.
 */
export interface SnapshotOptions extends AbortOptions {
	center?: Coordinate;
	/**
	 * Meters from the center to the nearest edge.
	 * @default 1000
	 */
	radius?: number;
	/**
	 * Points, from 1 to 4096.
	 * @default 600
	 */
	width?: number;
	/**
	 * Points, from 1 to 4096.
	 * @default 400
	 */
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

/**
 * A place to open in Maps: a point with an optional label, or a search. With
 * `directions`, Maps shows the route there from the Mac's position by that transport.
 */
export type OpenTarget = ((Coordinate & { name?: string }) | { query: string }) & {
	directions?: Transport;
};

/**
 * Places matching `query`, a name, an address or a kind of place ("coffee"); `[]` for none.
 * Fails with `offline` without a network and `throttled` when Apple limits the app's requests.
 */
export async function search(
	query: string,
	options: SearchOptions = {},
): Promise<Result<Place[], NativeError>> {
	let { signal, ...rest } = options;
	return call<Place[]>("maps", "search", { query, ...rest }, { signal });
}

/** Suggestions for a partly typed query; `[]` when Maps suggests nothing within five seconds. */
export async function complete(
	fragment: string,
	options: CompleteOptions = {},
): Promise<Result<Completion[], NativeError>> {
	let { signal, ...rest } = options;
	return call<Completion[]>("maps", "complete", { fragment, ...rest }, { signal });
}

/**
 * The place a suggestion from `complete` names, as Maps would open it when picked.
 * Fails with `not-found` when Maps finds no place for it.
 */
export async function resolve(
	completion: Completion,
	options: AbortOptions = {},
): Promise<Result<Place, NativeError>> {
	let { title, subtitle } = completion;
	return call<Place>("maps", "resolve", { title, subtitle }, { signal: options.signal });
}

/** The places an address names, most likely first; `[]` for none. */
export async function geocode(
	address: string,
	options: AbortOptions = {},
): Promise<Result<Place[], NativeError>> {
	return call<Place[]>("maps", "geocode", { address }, { signal: options.signal });
}

/** The address at a point. Fails with `not-found` for a point no address covers. */
export async function reverseGeocode(
	point: Coordinate,
	options: AbortOptions = {},
): Promise<Result<Place, NativeError>> {
	let { latitude, longitude } = point;
	return call<Place>("maps", "reverseGeocode", { latitude, longitude }, { signal: options.signal });
}

/**
 * Turn-by-turn routes with their paths, the best first; `[]` when no route connects the
 * points. Only the best route comes back unless `alternatives` is set.
 */
export async function directions(
	request: RouteRequest,
	options: DirectionsOptions = {},
): Promise<Result<Route[], NativeError>> {
	let { signal, ...rest } = options;
	return call<Route[]>("maps", "directions", { ...request, ...rest }, { signal });
}

/**
 * The travel time for a route leaving now, cheaper than `directions` when no path is
 * needed. Fails with `not-found` when no route connects the points.
 */
export async function eta(
	request: RouteRequest,
	options: AbortOptions = {},
): Promise<Result<TravelTime, NativeError>> {
	return call<TravelTime>("maps", "eta", { ...request }, { signal: options.signal });
}

/** A map picture as base64 PNG, ready for `data:image/png;base64,…` or `files.write`. */
export async function snapshot(options: SnapshotOptions): Promise<Result<string, NativeError>> {
	let { signal, ...rest } = options;
	return call<string>("maps", "snapshot", { ...rest }, { signal });
}

/** Opens a point or a search in the Maps app, or the route to it with `directions`. */
export async function open(target: OpenTarget): Promise<Result<void, NativeError>> {
	return call("maps", "open", { ...target });
}
