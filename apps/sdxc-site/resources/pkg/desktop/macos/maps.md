---
title: Search places and show maps
description: Search places, geocode addresses, plan routes, draw map pictures and lay a live Apple map over a page, with no API key or quota.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Personal data and places
    order: 5
order: 56
lastUpdated: 2026-12-07
outcomes:
    - "How to search places, complete a typed query and turn addresses into coordinates and back"
    - "How to get directions and travel times, and open a place in the Maps app"
    - "How to draw a map picture or lay a live, interactive map over a page element"
---

`@sdxc/desktop/macos/maps` gives a Mac app Apple Maps from a route or a page: place search,
completions, geocoding, directions, travel times, map pictures and a live map over an element. It
needs no token and nothing declared, and it never reads the Mac's position; `location.current()`
does that. This guide builds a places feature for a notes app: a search field with suggestions, a
note's address pinned on a live map, and the travel time to it.

```bash
npm add @sdxc/desktop @sdxc/result
```

Every call answers a `Result`, and every call but `open` takes a `signal`: pass the request's, and
an abandoned page ends its MapKit request.

## Search places

`maps.search(query)` answers places matching a name, an address or a kind of place, such as
`"coffee"`, and `[]` for none. `near` prefers places around a point, `radius` (meters, 5000 by
default) widens or narrows that area, and `limit` caps the results at 10 by default:

```typescript {% title="app/http/controllers/places-search.ts" %}
import * as maps from "@sdxc/desktop/macos/maps";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.places.search, async (ctx) => {
	let query = new URL(ctx.request.url).searchParams.get("q") ?? "";
	let found = await maps.search(query, {
		near: { latitude: 41.3874, longitude: 2.1686 },
		radius: 2000,
		limit: 8,
		signal: ctx.request.signal,
	});
	if (isFailure(found))
		return Response.json({ error: found.error.code }, { status: 503 });
	return Response.json(found.data);
});
```

Each `Place` has `name`, `address` (one line), `latitude` and `longitude`, and `phone`, `url` and
`category` when Maps knows them.

## Complete a typed query

`maps.complete(fragment)` answers suggestions for a partly typed query, as the Maps search field
shows them, each a `title` and `subtitle`. `maps.resolve(completion)` turns the one the person picks
into a place:

```typescript {% title="app/http/controllers/places-complete.ts" %}
import * as maps from "@sdxc/desktop/macos/maps";
import { isFailure } from "@sdxc/result";
import { createController } from "remix/router";

import routes from "~/routes/web";

export default createController(routes.places, {
	actions: {
		async complete(ctx) {
			let fragment = new URL(ctx.request.url).searchParams.get("q") ?? "";
			let suggestions = await maps.complete(fragment, {
				signal: ctx.request.signal,
			});
			return Response.json(isFailure(suggestions) ? [] : suggestions.data);
		},
		async pick(ctx) {
			let form = await ctx.request.formData();
			let completion = {
				title: String(form.get("title") ?? ""),
				subtitle: String(form.get("subtitle") ?? ""),
			};
			let place = await maps.resolve(completion, {
				signal: ctx.request.signal,
			});
			if (isFailure(place))
				return Response.json({ error: place.error.code }, { status: 404 });
			return Response.json(place.data);
		},
	},
});
```

`complete` answers `[]` when Maps suggests nothing within five seconds, and `resolve` fails with
`not-found` when no place matches the suggestion.

## Geocode an address

`maps.geocode(address)` answers the places an address names, most likely first, and `[]` for none.
`maps.reverseGeocode(point)` answers the address at a point, and fails with `not-found` where no
address covers it:

```typescript {% title="app/services/note-places.ts" %}
import type { Coordinate } from "@sdxc/desktop/macos/maps";

import * as maps from "@sdxc/desktop/macos/maps";
import { isSuccess } from "@sdxc/result";

export async function placeFor(
	address: string,
	signal: AbortSignal,
): Promise<Coordinate | null> {
	let places = await maps.geocode(address, { signal });
	let place = isSuccess(places) ? places.data[0] : undefined;
	return place === undefined
		? null
		: { latitude: place.latitude, longitude: place.longitude };
}

export async function addressAt(
	point: Coordinate,
	signal: AbortSignal,
): Promise<string | null> {
	let place = await maps.reverseGeocode(point, { signal });
	return isSuccess(place) ? place.data.address : null;
}
```

## Plan a route

`maps.directions({ from, to, transport })` answers turn-by-turn routes, best first, each with its
`distance` in meters, `duration` in seconds, `steps`, and a `polyline` of `[latitude, longitude]`
pairs ready for a live map. `transport` is `automobile` (the default), `walking` or `transit`, and
`alternatives: true` answers every route Maps suggests:

```typescript {% title="app/services/routes.ts" %}
import type { Coordinate, Route } from "@sdxc/desktop/macos/maps";

import * as maps from "@sdxc/desktop/macos/maps";
import { isFailure } from "@sdxc/result";

export async function walkingRoutes(
	from: Coordinate,
	to: Coordinate,
	signal: AbortSignal,
): Promise<Route[]> {
	let routes = await maps.directions(
		{ from, to, transport: "walking" },
		{ alternatives: true, signal },
	);
	return isFailure(routes) ? [] : routes.data;
}
```

`maps.eta(request)` answers only the travel time for leaving now, with `departure` and `arrival` as
ISO 8601 times, and costs less than `directions` when no path is needed. It fails with `not-found`
when no route connects the points:

```typescript {% title="app/services/routes.ts" %}
export async function minutesAway(
	from: Coordinate,
	to: Coordinate,
	signal: AbortSignal,
): Promise<number | null> {
	let time = await maps.eta({ from, to }, { signal });
	return isFailure(time) ? null : Math.round(time.data.duration / 60);
}
```

## Draw a map picture

`maps.snapshot()` answers a map as a base64 PNG, ready for a `data:` URL or `files.write`. Without
`center` it frames every marker. `radius` is meters to the nearest edge (1000 by default), `width`
and `height` are points (600 by 400 by default), `scale` is pixels per point, and `appearance`
follows the system unless you pass `light` or `dark`:

```tsx {% title="app/http/controllers/note-map.tsx" %}
import * as maps from "@sdxc/desktop/macos/maps";
import { isSuccess } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.notes.map, async (ctx) => {
	let note = await ctx.notes.find(ctx.params.id);
	if (note?.place === undefined) return new Response(null, { status: 404 });
	let png = await maps.snapshot({
		radius: 400,
		width: 320,
		height: 200,
		markers: [{ ...note.place, title: note.title, color: "orange" }],
		signal: ctx.request.signal,
	});
	if (!isSuccess(png)) return new Response(null, { status: 503 });
	let bytes = Uint8Array.from(atob(png.data), (char) => char.charCodeAt(0));
	return new Response(bytes, {
		headers: { "content-type": "image/png", "cache-control": "max-age=3600" },
	});
});
```

A marker's `color` takes `#rrggbb`, `#rgb` or a system color name, red by default.

## Lay a live map over a page

`maps.attach(element, options)` lays a live, interactive Apple map over an element from a page
island. It follows the element as it moves, resizes and scrolls, and goes away when `signal` aborts,
so pass the one `ref()` hands you. It answers a `MapView` whose `set()` changes what the map shows;
options left out keep their value:

```tsx {% title="resources/components/places-map.tsx" %}
import type { MapView } from "@sdxc/desktop/macos/maps";
import type { EntryComponent } from "remix/component";

import * as maps from "@sdxc/desktop/macos/maps";
import { isSuccess } from "@sdxc/result";
import { clientEntry, css, on, ref } from "remix/component";

export type PlacesMapProps = {
	places: { id: string; name: string; latitude: number; longitude: number }[];
};

export const PlacesMap: EntryComponent<PlacesMapProps> = clientEntry(
	"~/resources/components/places-map#PlacesMap",
	function PlacesMap(handle) {
		let view: MapView | undefined;
		let selected = "";

		let attach = ref(async (node, signal) => {
			let markers = handle.props.places.map((place) => ({
				...place,
				title: place.name,
			}));
			let attached = await maps.attach(node, { markers, signal });
			if (isSuccess(attached)) view = attached.data;
		});

		return () => (
			<section>
				<div
					mix={[
						attach,
						css({ height: "320px", borderRadius: "8px" }),
						on("map:select", (event) => {
							let place = handle.props.places.find(
								(entry) => entry.id === event.id,
							);
							if (place === undefined) return;
							selected = place.name;
							void view?.set({ center: place, radius: 300 });
							void handle.update();
						}),
					]}
				/>
				<p>{selected}</p>
			</section>
		);
	},
);
```

| Option        | Means                                                                            |
| ------------- | -------------------------------------------------------------------------------- |
| `center`      | The point at the middle; without it the map frames every marker and route        |
| `radius`      | Meters from the center to the nearest edge, 1000 by default                      |
| `markers`     | Pins; one with an `id` reports taps as `map:select`                              |
| `routes`      | Lines as `{ polyline, color, width }`; a `Route` from `directions` fits as it is |
| `appearance`  | `light` or `dark`; follows the system when left out                              |
| `interactive` | `false` leaves the scroll wheel to the page and keeps pin taps                   |

Two bubbling events reach the element: `map:select` with the tapped marker's `id`, and `map:region`
with the `center` and `radius` shown after the person pans or zooms, or after a `set()` that frames
the map again. The map draws above the page, so it hides while an open dialog or popover overlaps
the element and while a modal dialog is open. It trails the page by a frame while scrolling, which
reads best in a fixed pane.

## Open the Maps app

`maps.open(target)` shows a point (with an optional `name`) or a search in the Maps app, and with
`directions` the route there from the Mac's position by that transport:

```typescript {% title="app/http/controllers/place-open.ts" %}
import * as maps from "@sdxc/desktop/macos/maps";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.places.open, async (ctx) => {
	let place = await ctx.places.find(ctx.params.id);
	if (place === null) return new Response(null, { status: 404 });
	let opened = await maps.open({ ...place, directions: "walking" });
	return new Response(null, { status: isFailure(opened) ? 503 : 204 });
});
```

`maps.open({ query: "pharmacy" })` runs a search in Maps instead.

## Failures

Every call fails with a `NativeError` whose `code` is one of these:

| Code          | Means                                                                  |
| ------------- | ---------------------------------------------------------------------- |
| `offline`     | The Mac has no network                                                 |
| `throttled`   | Apple is limiting the app's requests; try again later                  |
| `not-found`   | `resolve`, `reverseGeocode` or `eta` found no place or route           |
| `invalid`     | An argument is out of range, such as a snapshot wider than 4096 points |
| `aborted`     | The `signal` aborted, or `set()` ran on a map already removed          |
| `unavailable` | The call ran outside the app, or `attach` ran on the server            |

## Pattern: Pin a note's addresses on a live map

A note marks each address with a 📍 line. The route geocodes them together and passes the places to
an island, which pins them on a live map and draws the walking route between the first two:

```typescript {% title="app/services/note-places.ts" %}
import type { Coordinate, Route } from "@sdxc/desktop/macos/maps";

import * as maps from "@sdxc/desktop/macos/maps";
import { isSuccess } from "@sdxc/result";

const PLACE_MARK = "📍";

export interface NotePlace extends Coordinate {
	id: string;
	name: string;
}

export async function notePlaces(
	body: string,
	signal: AbortSignal,
): Promise<NotePlace[]> {
	let lines = body
		.split("\n")
		.map((line) => line.trim())
		.filter((line) => line.startsWith(PLACE_MARK))
		.map((line) => line.slice(PLACE_MARK.length).trim());
	let found = await Promise.all(
		lines.map(async (name, index) => {
			let places = await maps.geocode(name, { signal });
			let place = isSuccess(places) ? places.data[0] : undefined;
			if (place === undefined) return undefined;
			return {
				id: String(index),
				name,
				latitude: place.latitude,
				longitude: place.longitude,
			};
		}),
	);
	return found.filter((place) => place !== undefined);
}

export async function walkBetween(
	places: NotePlace[],
	signal: AbortSignal,
): Promise<Route | null> {
	let [from, to] = places;
	if (from === undefined || to === undefined) return null;
	let routes = await maps.directions(
		{ from, to, transport: "walking" },
		{ signal },
	);
	return isSuccess(routes) ? (routes.data[0] ?? null) : null;
}
```

```tsx {% title="resources/components/note-map.tsx" %}
import type { Route } from "@sdxc/desktop/macos/maps";
import type { EntryComponent } from "remix/component";

import * as maps from "@sdxc/desktop/macos/maps";
import { clientEntry, css, ref } from "remix/component";

import type { NotePlace } from "~/app/services/note-places";

export type NoteMapProps = { places: NotePlace[]; route: Route | null };

export const NoteMap: EntryComponent<NoteMapProps> = clientEntry(
	"~/resources/components/note-map#NoteMap",
	function NoteMap(handle) {
		let attach = ref((node, signal) => {
			let { places, route } = handle.props;
			void maps.attach(node, {
				markers: places.map((place) => ({ ...place, title: place.name })),
				routes: route === null ? [] : [{ ...route, color: "orange" }],
				signal,
			});
		});

		return () => <div mix={[attach, css({ height: "280px" })]} />;
	},
);
```

## Pattern: Address suggestions as the person types

A page island calls `maps.complete` as the person types, aborting the lookup a newer keystroke
replaces, and resolves the suggestion picked into a place the form posts:

```tsx {% title="resources/components/address-field.tsx" %}
import type { Completion, Place } from "@sdxc/desktop/macos/maps";
import type { EntryComponent } from "remix/component";

import * as maps from "@sdxc/desktop/macos/maps";
import { isSuccess } from "@sdxc/result";
import { clientEntry, on } from "remix/component";

export const AddressField: EntryComponent = clientEntry(
	"~/resources/components/address-field#AddressField",
	function AddressField(handle) {
		let suggestions: Completion[] = [];
		let picked: Place | null = null;
		let typing: AbortController | undefined;

		async function suggest(fragment: string) {
			typing?.abort();
			typing = new AbortController();
			let found = await maps.complete(fragment, { signal: typing.signal });
			suggestions = isSuccess(found) ? found.data : [];
			await handle.update();
		}

		async function pick(completion: Completion) {
			let place = await maps.resolve(completion, { signal: handle.signal });
			picked = isSuccess(place) ? place.data : null;
			suggestions = [];
			await handle.update();
		}

		return () => (
			<div>
				<input
					type="search"
					name="address"
					autocomplete="off"
					mix={on(
						"input",
						(event) => void suggest(event.currentTarget.value),
					)}
				/>
				<ul>
					{suggestions.map((completion) => (
						<li>
							<button
								type="button"
								mix={on("click", () => void pick(completion))}
							>
								{completion.title}{" "}
								<small>{completion.subtitle}</small>
							</button>
						</li>
					))}
				</ul>
				{picked === null ? null : (
					<input
						type="hidden"
						name="place"
						value={JSON.stringify(picked)}
					/>
				)}
			</div>
		);
	},
);
```

## Where to go next

[Weather](/pkg/desktop/guides/macos/weather), [Spotlight](/pkg/desktop/guides/macos/spotlight) and
[Maps, on-device AI and vision](/pkg/desktop/guides/maps-ai-and-vision).
