/**
 * A navigator's sheet with the journeys taken from a home port, and one without them, ruled more
 * finely around a single place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { PlottingChart } from "./plotting-chart.js";

/** Home port, as longitude and latitude. */
const HOME = [4.48, 51.92] as const;

/** The journeys pinned on the sheet. */
const JOURNEYS = [
	{ slug: "lisbon", title: "LISBON", at: [-9.14, 38.72], color: "#d4682f" },
	{ slug: "lofoten", title: "LOFOTEN", at: [14.55, 68.0], color: "#4b8a66" },
	{ slug: "kyoto", title: "KYOTO", at: [135.77, 35.01], color: "#c8352b" },
	{ slug: "tbilisi", title: "TBILISI", at: [44.79, 41.72], color: "#3d6fb0" },
] as const;

export default {
	journeysFromHome: () => (
		<div mix={css({ maxInlineSize: "48rem" })}>
			<PlottingChart
				bounds={{ west: -20, east: 150, south: 30, north: 70 }}
				aria-label="Every journey, with its course from Rotterdam"
			>
				<PlottingChart.Graticule step={10} />
				{JOURNEYS.map((journey) => (
					<PlottingChart.Course
						key={journey.slug}
						from={HOME}
						to={journey.at}
						color={journey.color}
					/>
				))}
				<PlottingChart.Pin at={HOME} shape="ring">
					HOME
				</PlottingChart.Pin>
				{JOURNEYS.map((journey) => (
					<PlottingChart.Pin
						key={journey.slug}
						at={journey.at}
						color={journey.color}
						href={`#${journey.slug}`}
					>
						{journey.title}
					</PlottingChart.Pin>
				))}
				<PlottingChart.CompassRose corner="top-end" />
			</PlottingChart>
		</div>
	),
	onePlace: () => (
		<div mix={css({ maxInlineSize: "48rem" })}>
			<PlottingChart
				bounds={{ west: -24, east: 2, south: 34, north: 46 }}
				aria-label="Lisbon on the coast of Portugal"
			>
				<PlottingChart.Graticule step={2} />
				<PlottingChart.Pin at={[-9.14, 38.72]} color="#d4682f">
					LISBON
				</PlottingChart.Pin>
				<PlottingChart.CompassRose corner="bottom-start" />
			</PlottingChart>
		</div>
	),
} satisfies Stories;
