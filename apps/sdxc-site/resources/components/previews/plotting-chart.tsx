/**
 * Live preview for `PlottingChart`: every journey on a plotting sheet with no basemap, a
 * graticule of real latitude and longitude, each course plotted from home as a dashed arc,
 * each pin a link to its journey, and a compass rose in the corner.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { PlottingChart } from "@sdxc/ui/map";

/** The source the page shows, matching the markup below. */
const CODE = `import { PlottingChart } from "@sdxc/ui/map";

<PlottingChart
	bounds={{ west: -20, east: 150, south: 30, north: 68 }}
	aria-label="Every journey, with its course from Rotterdam"
>
	<PlottingChart.Graticule step={10} />
	{journeys.map((journey) => (
		<PlottingChart.Course key={journey.slug} from={HOME} to={journey.start} color={journey.color} />
	))}
	<PlottingChart.Pin at={HOME} shape="ring">HOME</PlottingChart.Pin>
	{journeys.map((journey) => (
		<PlottingChart.Pin key={journey.slug} at={journey.start} color={journey.color} href={\`/journeys/\${journey.slug}\`}>
			{journey.title}
		</PlottingChart.Pin>
	))}
	<PlottingChart.CompassRose corner="top-end" />
</PlottingChart>`;

/** Home port, as longitude and latitude. */
const HOME = [4.48, 51.92] as const;

/** The journeys pinned on the sheet. */
const JOURNEYS = [
	{ slug: "lisbon", title: "LISBON", at: [-9.14, 38.72], color: "#d4682f" },
	{ slug: "lofoten", title: "LOFOTEN", at: [14.55, 68.0], color: "#3a6b4f" },
	{ slug: "kyoto", title: "KYOTO", at: [135.77, 35.01], color: "#c8352b" },
	{ slug: "tbilisi", title: "TBILISI", at: [44.79, 41.72], color: "#3d6fb0" },
] as const;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "48rem" })]}>
			<PlottingChart
				bounds={{ west: -20, east: 150, south: 30, north: 70 }}
				aria-label="Every journey, with its course from Rotterdam"
			>
				<PlottingChart.Graticule step={10} />
				{JOURNEYS.map((journey) => (
					<PlottingChart.Course from={HOME} to={journey.at} color={journey.color} />
				))}
				<PlottingChart.Pin at={HOME} shape="ring">
					HOME
				</PlottingChart.Pin>
				{JOURNEYS.map((journey) => (
					<PlottingChart.Pin at={journey.at} color={journey.color} href={`#${journey.slug}`}>
						{journey.title}
					</PlottingChart.Pin>
				))}
				<PlottingChart.CompassRose corner="top-end" />
			</PlottingChart>
		</div>
	),
};
