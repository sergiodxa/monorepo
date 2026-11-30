/**
 * Live preview for `RouteMap`: a week in Lisbon fitted to its own five stops, three of them a
 * street apart in the old town. Their pins step apart with a tether to where each stands, and
 * their labels move off each other, so every stop stays legible and linkable.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { RouteMap } from "@sdxc/ui/map";

/** The source the page shows, matching the markup below. */
const CODE = `import { RouteMap } from "@sdxc/ui/map";

<RouteMap
	items={days}
	positionOf={(day) => [day.lng, day.lat]}
	labelOf={(day) => day.place.toUpperCase()}
	color="#d4682f"
	aria-label="Route of Lisbon by tram, 5 days"
>
	{(day, index) => (
		<RouteMap.Stop key={day.place} href={\`#day-\${index + 1}\`} aria-label={\`Day \${index + 1}, \${day.place}\`}>
			{day.place.toUpperCase()}
		</RouteMap.Stop>
	)}
</RouteMap>`;

/** The days of the trip, in the order travelled. */
const DAYS = [
	{ place: "Alfama", lng: -9.13, lat: 38.711 },
	{ place: "Tram 28", lng: -9.142, lat: 38.714 },
	{ place: "Sintra", lng: -9.38, lat: 38.8 },
	{ place: "Cascais", lng: -9.421, lat: 38.697 },
	{ place: "Bairro Alto", lng: -9.145, lat: 38.713 },
];

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "30rem" })]}>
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
};
