---
title: Show the weather
description: Read current conditions, alerts and forecasts by day, hour or minute from WeatherKit, and show Apple's attribution beside them.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Personal data and places
    order: 5
order: 57
lastUpdated: 2026-12-07
outcomes:
    - "How to turn on WeatherKit for the app and build with a provisioning profile"
    - "How to read current conditions, alerts and forecasts over a window"
    - "How to show the attribution Apple requires wherever the data appears"
---

`@sdxc/desktop/macos/weather` reads WeatherKit for a coordinate: the conditions now with the area's
alerts, and forecasts by day, hour or minute over a window you give as a duration. This guide stamps
a note with the weather where it was written and shows a five-day forecast on a trip note.

```bash
npm add @sdxc/desktop @sdxc/result
```

## Turn on WeatherKit

Declare the capability in the config. On the Certificates, Identifiers & Profiles page, enable
WeatherKit under Capabilities for the app's identifier, create a provisioning profile for it, and
build with `--profile`:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	capabilities: ["weatherkit"],
});
```

```bash
bunx @sdxc/desktop build bootstrap/server.ts --config config/app.ts \
	--profile Notes_Developer_ID.provisionprofile
```

Leave out `--profile` and the build picks an installed profile that fits the identifier, the
signing certificate and the capabilities. Without the capability in the config, every call fails
with `undeclared`; with it but a profile lacking WeatherKit, calls fail with `denied`.

## Read the conditions now

`weather.current({ latitude, longitude })` answers the conditions at a coordinate: `condition`,
a `description` in the person's language, an SF Symbol in `symbolName`, `temperature`,
`apparentTemperature`, `humidity` and `cloudCover` from 0 to 1, `wind`, `uvIndex`, `isDaylight`,
and the area's active `alerts`. Measurements follow the Mac's measurement system unless you pass
`units: "metric"` or `"imperial"`:

```typescript {% title="app/http/controllers/weather-now.ts" %}
import * as weather from "@sdxc/desktop/macos/weather";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.weather.now, async (ctx) => {
	let now = await weather.current({
		latitude: 41.3874,
		longitude: 2.1686,
		units: "metric",
		signal: ctx.request.signal,
	});
	if (isFailure(now))
		return Response.json({ error: now.error.code }, { status: 503 });
	let { temperature, description, symbolName, attribution } = now.data;
	return Response.json({ temperature, description, symbolName, attribution });
});
```

`alerts` is `null` where WeatherKit offers no alerts for the region, and each alert has a `summary`,
a `severity`, the issuing `source`, its `region`, and a `detailsURL` it must link to.

## Read a forecast

`weather.forecast({ latitude, longitude, by, in })` answers one entry per day, hour or minute the
window overlaps, the one in progress first, with the coordinate's `timeZone`. `by` is `day` (the
default, up to ten days ahead), `hour` (up to 240 hours) or `minute` (the next hour), and `in` is the
window from now as a duration such as `"12 hours"`. The entries are typed by `by`:

```typescript {% title="app/services/forecast.ts" %}
import type { Coordinate, DayForecast } from "@sdxc/desktop/macos/weather";

import * as weather from "@sdxc/desktop/macos/weather";
import { isFailure } from "@sdxc/result";

export async function nextDays(
	place: Coordinate,
	signal: AbortSignal,
): Promise<DayForecast[]> {
	let days = await weather.forecast({ ...place, by: "day", in: "5 days", signal });
	return isFailure(days) ? [] : days.data.entries;
}

export async function rainSoon(
	place: Coordinate,
	signal: AbortSignal,
): Promise<boolean> {
	let minutes = await weather.forecast({
		...place,
		by: "minute",
		in: "30 minutes",
		signal,
	});
	if (isFailure(minutes)) return false;
	return minutes.data.entries.some((minute) => minute.precipitationChance > 0.5);
}
```

A day has `high`, `low`, `precipitation`, `precipitationChance`, `sunrise` and `sunset`; an hour has
`temperature`, `precipitationChance` and `wind`; a minute has `precipitation` and its
`precipitationIntensity`. A window under a minute or past what `by` reaches fails with `invalid`
before reaching WeatherKit, and a minute forecast fails with `unsupported` where WeatherKit has
none.

## Show the attribution

Apple requires the Apple Weather mark, linked to its legal page, wherever WeatherKit data appears.
Every answer carries `attribution`: show `combinedMarkLightURL` on a light background or
`combinedMarkDarkURL` on a dark one, as a link to `legalPageURL`. `weather.attribution()` answers the
same object alone, for a page that shows weather it saved earlier:

```tsx {% title="resources/components/weather-attribution.tsx" %}
import type { WeatherAttribution } from "@sdxc/desktop/macos/weather";
import type { Handle } from "remix/component";

export function WeatherMark(handle: Handle<{ attribution: WeatherAttribution }>) {
	return () => {
		let { attribution } = handle.props;
		return (
			<a href={attribution.legalPageURL} target="_blank" rel="noreferrer">
				<picture>
					<source
						srcset={attribution.combinedMarkDarkURL}
						media="(prefers-color-scheme: dark)"
					/>
					<img
						src={attribution.combinedMarkLightURL}
						alt={attribution.serviceName}
						height="12"
					/>
				</picture>
			</a>
		);
	};
}
```

## Failures

Every call fails with a `WeatherError`, whose `code` is one of these:

| Code          | Means                                                               |
| ------------- | ------------------------------------------------------------------- |
| `offline`     | The Mac has no network                                              |
| `denied`      | The App ID or its provisioning profile lacks WeatherKit             |
| `undeclared`  | The config's `capabilities` leaves out `weatherkit`                 |
| `invalid`     | A coordinate off the globe, or a window the resolution cannot cover |
| `unsupported` | A minute forecast where WeatherKit has none                         |
| `aborted`     | The `signal` aborted                                                |
| `unavailable` | The call ran outside the app                                        |
| `bridge`      | The call never reached Swift, or its answer was unreadable          |
| `failed`      | WeatherKit answered with another error                              |

## Pattern: Stamp a note with the weather

When a note is saved, read the Mac's position, then the weather there, and store a short line with
the attribution link. Any failure leaves the note without a stamp:

```typescript {% title="app/services/weather-stamp.ts" %}
import * as location from "@sdxc/desktop/macos/location";
import * as weather from "@sdxc/desktop/macos/weather";
import { isFailure } from "@sdxc/result";

export interface WeatherStamp {
	line: string;
	symbol: string;
	legalPageURL: string;
}

export async function weatherStamp(
	signal: AbortSignal,
): Promise<WeatherStamp | null> {
	let here = await location.current({ signal });
	if (isFailure(here)) return null;
	let { latitude, longitude } = here.data;
	let now = await weather.current({ latitude, longitude, signal });
	if (isFailure(now)) return null;
	let unit = now.data.units === "metric" ? "C" : "F";
	return {
		line: `${Math.round(now.data.temperature)}°${unit}, ${now.data.description}`,
		symbol: now.data.symbolName,
		legalPageURL: now.data.attribution.legalPageURL,
	};
}
```

## Pattern: A trip forecast with severe alerts first

A trip note geocodes its destination, reads the alerts and the forecast together, and puts any
severe or extreme alert above the days:

```typescript {% title="app/http/controllers/trip-forecast.ts" %}
import * as maps from "@sdxc/desktop/macos/maps";
import * as weather from "@sdxc/desktop/macos/weather";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.trips.forecast, async (ctx) => {
	let signal = ctx.request.signal;
	let trip = await ctx.trips.find(ctx.params.id);
	if (trip === null) return new Response(null, { status: 404 });
	let places = await maps.geocode(trip.destination, { signal });
	let found = isFailure(places) ? undefined : places.data[0];
	if (found === undefined)
		return Response.json({ error: "not-found" }, { status: 404 });
	let place = { latitude: found.latitude, longitude: found.longitude };
	let [now, days] = await Promise.all([
		weather.current({ ...place, signal }),
		weather.forecast({ ...place, by: "day", in: "7 days", signal }),
	]);
	if (isFailure(now) || isFailure(days))
		return Response.json({ error: "weather" }, { status: 503 });
	let alerts = (now.data.alerts ?? []).filter(
		(alert) => alert.severity === "severe" || alert.severity === "extreme",
	);
	return Response.json({
		alerts: alerts.map(({ summary, detailsURL }) => ({ summary, detailsURL })),
		days: days.data.entries.map(
			({ date, high, low, symbolName, precipitationChance }) => ({
				date,
				high,
				low,
				symbolName,
				precipitationChance,
			}),
		),
		timeZone: days.data.timeZone,
		attribution: days.data.attribution,
	});
});
```

## Where to go next

[Search places and show maps](/pkg/desktop/guides/macos/maps), [Show your app in a widget](/pkg/desktop/guides/macos/widgets)
and [Music, song recognition, weather and your own Swift](/pkg/desktop/guides/music-recognition-and-weather).
