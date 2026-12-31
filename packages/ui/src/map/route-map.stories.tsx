/**
 * A trip drawn from its days alone, with stops close enough for their labels to make room, and a
 * short one of two stops.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { RouteMap } from "./route-map.js";

/** The days of the trip, in the order travelled. */
const DAYS = [
	{ place: "Alfama", lng: -9.13, lat: 38.711 },
	{ place: "Tram 28", lng: -9.142, lat: 38.714 },
	{ place: "Sintra", lng: -9.38, lat: 38.8 },
	{ place: "Cascais", lng: -9.421, lat: 38.697 },
	{ place: "Bairro Alto", lng: -9.145, lat: 38.713 },
];

export default {
	fiveDays: () => (
		<div mix={css({ maxInlineSize: "30rem" })}>
			<RouteMap
				items={DAYS}
				positionOf={(day) => [day.lng, day.lat]}
				labelOf={(day) => day.place.toUpperCase()}
				color="#d4682f"
				aria-label="Route of Lisbon by tram, 5 days"
			>
				{(day, index) => (
					<RouteMap.Stop href={`#day-${index + 1}`} aria-label={`Day ${index + 1}, ${day.place}`}>
						{day.place.toUpperCase()}
					</RouteMap.Stop>
				)}
			</RouteMap>
		</div>
	),
	twoStops: () => (
		<div mix={css({ maxInlineSize: "30rem" })}>
			<RouteMap
				items={[DAYS[0], DAYS[3]].filter((day) => day !== undefined)}
				positionOf={(day) => [day.lng, day.lat]}
				labelOf={(day) => day.place.toUpperCase()}
				aria-label="From Alfama to Cascais"
			>
				{(day) => <RouteMap.Stop>{day.place.toUpperCase()}</RouteMap.Stop>}
			</RouteMap>
		</div>
	),
} satisfies Stories;
