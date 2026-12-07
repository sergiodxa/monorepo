/**
 * Apple Maps from a route or a page: place search and completions, geocoding, directions and
 * travel times, a map picture as base64 PNG, a live map laid over a page element, and places
 * opened in the Maps app. None of it reads the Mac's position; `location.current()` does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import { NativeError, call } from "./call.js";
import { followMap, measureMap } from "./map-frame.js";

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

/** A pin drawn on a snapshot or a live map. */
export interface Marker extends Coordinate {
	title?: string;
	/** What a live map's `map:select` event reports when the pin is tapped; pins without one report nothing. */
	id?: string;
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

/** A line drawn on a live map; a `Route` from `directions` fits as it is. */
export interface MapRoute {
	/** `[latitude, longitude]` pairs; a line needs two. */
	polyline: [number, number][];
	/**
	 * `#rrggbb`, `#rgb` or a system color name.
	 * @default "blue"
	 */
	color?: string;
	/**
	 * Points.
	 * @default 5
	 */
	width?: number;
}

/**
 * What a live map shows. Without `center` it frames every marker and route, widening past
 * `radius` until they fit; passing `center`, `radius`, `markers` or `routes` frames it again.
 */
export interface MapContent {
	center?: Coordinate;
	/**
	 * Meters from the center to the nearest edge.
	 * @default 1000
	 */
	radius?: number;
	/** Replaces every pin. */
	markers?: Marker[];
	/** Replaces every line. */
	routes?: MapRoute[];
	/** Follows the system appearance when left out. */
	appearance?: "light" | "dark";
	/**
	 * Pans, zooms and rotates with the trackpad; `false` leaves the scroll wheel to the page
	 * and keeps pin taps.
	 * @default true
	 */
	interactive?: boolean;
}

/** What `attach` takes: the map's content and the signal that removes it. */
export interface AttachOptions extends MapContent {
	/** The map stays over its element until this aborts, as an island's `handle.signal` does on unmount. */
	signal: AbortSignal;
}

/** A live map `attach` laid over an element. */
export interface MapView {
	/** Changes what the map shows; options left out keep their value. Fails with `aborted` once the map is removed. */
	set(content: MapContent): Promise<Result<void, NativeError>>;
}

/** `map:select`: a pin with an `id` was tapped. Bubbles from the map's element. */
export class MapSelectEvent extends Event {
	/** The tapped marker's `id`. */
	readonly id: string;

	constructor(id: string) {
		super("map:select", { bubbles: true });
		this.id = id;
	}
}

/**
 * `map:region`: the map shows another area, after the person pans or zooms and after a
 * `set()` that frames it again. Bubbles from the map's element.
 */
export class MapRegionEvent extends Event {
	readonly center: Coordinate;
	/** Meters from the center to the nearest edge, as `radius` takes them. */
	readonly radius: number;

	constructor(center: Coordinate, radius: number) {
		super("map:region", { bubbles: true });
		this.center = center;
		this.radius = radius;
	}
}

declare global {
	interface HTMLElementEventMap {
		"map:select": MapSelectEvent;
		"map:region": MapRegionEvent;
	}
}

/** The global the host calls with each map's events. */
const MAP_EVENT_GLOBAL = "__sdxcMapEvent";

/** The element of each live map in this page, by the id the host gave it. */
const MAP_ELEMENTS = new Map<string, Element>();

/**
 * Lays a live Apple map over `element` in a page, following it as it moves, resizes and
 * scrolls, and removes it when `signal` aborts. The map draws above the page, so it hides
 * while an open dialog or popover covers the element. Fails with `unavailable` on the server.
 *
 * @example let map = await maps.attach(element, { markers, signal: handle.signal });
 */
export async function attach(
	element: Element,
	options: AttachOptions,
): Promise<Result<MapView, NativeError>> {
	let { signal, ...content } = options;
	if (signal.aborted) return failure(new NativeError("aborted", "maps.attach was aborted."));
	let initial = measureMap(element);
	let attached = await call<string>(
		"maps",
		"attach",
		{ ...content, ...initial },
		{ signal, ongoing: true },
	);
	if (isFailure(attached)) return attached;
	let id = attached.data;
	installMapEvents();
	MAP_ELEMENTS.set(id, element);
	signal.addEventListener("abort", () => MAP_ELEMENTS.delete(id), { once: true });
	followMap(element, initial, signal, (frame) => void call("maps", "place", { id, ...frame }));
	return success({
		async set(update: MapContent) {
			if (signal.aborted) return failure(new NativeError("aborted", "The map was removed."));
			return call("maps", "update", { id, ...update });
		},
	});
}

/** Points the host's map events at the element each map lies over. */
function installMapEvents(): void {
	if (Reflect.has(globalThis, MAP_EVENT_GLOBAL)) return;
	Reflect.set(globalThis, MAP_EVENT_GLOBAL, (id: string, type: string, detail: unknown) => {
		let element = MAP_ELEMENTS.get(id);
		if (element === undefined || typeof detail !== "object" || detail === null) return;
		let event = mapEvent(type, detail);
		if (event !== null) element.dispatchEvent(event);
	});
}

/** The DOM event for a host event, or `null` for a type or detail this version does not know. */
function mapEvent(type: string, detail: object): Event | null {
	if (type === "map:select") {
		let id: unknown = Reflect.get(detail, "id");
		return typeof id === "string" ? new MapSelectEvent(id) : null;
	}
	if (type === "map:region") {
		let center: unknown = Reflect.get(detail, "center");
		let radius: unknown = Reflect.get(detail, "radius");
		if (typeof center !== "object" || center === null || typeof radius !== "number") return null;
		let latitude: unknown = Reflect.get(center, "latitude");
		let longitude: unknown = Reflect.get(center, "longitude");
		if (typeof latitude !== "number" || typeof longitude !== "number") return null;
		return new MapRegionEvent({ latitude, longitude }, radius);
	}
	return null;
}
