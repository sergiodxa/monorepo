/**
 * A headline number that counts up over a series that draws itself, as bars and as a line. Both
 * loop, and pause from the toggle or under the pointer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { DrawnChart } from "./drawn-chart.js";

export default {
	bars: () => (
		<div mix={css({ maxInlineSize: "32rem", marginInline: "auto" })}>
			<DrawnChart
				aria-label="Median time between checks, by how often a feed posts"
				pauseLabel="Pause the animation"
				series={[
					{ label: "Posts several times an hour", value: 15, display: "15 min" },
					{ label: "Posts hourly", value: 30, display: "30 min" },
					{ label: "Posts a few times a day", value: 120, display: "2 h" },
					{ label: "Posts daily or less", value: 240, display: "4 h" },
				]}
				highlight={0}
			>
				<DrawnChart.Metric value={18240} suffix=" feeds">
					Checked in the last hour
				</DrawnChart.Metric>
				<DrawnChart.Footnote>Median over the last 30 days</DrawnChart.Footnote>
			</DrawnChart>
		</div>
	),
	line: () => (
		<div mix={css({ maxInlineSize: "32rem", marginInline: "auto" })}>
			<DrawnChart
				variant="line"
				aria-label="Median response time by month"
				pauseLabel="Pause the animation"
				series={[
					{ label: "Jul", value: 412, display: "412 ms" },
					{ label: "Aug", value: 365, display: "365 ms" },
					{ label: "Sep", value: 371, display: "371 ms" },
					{ label: "Oct", value: 248, display: "248 ms" },
					{ label: "Nov", value: 196, display: "196 ms" },
					{ label: "Dec", value: 142, display: "142 ms" },
				]}
				highlight={5}
			>
				<DrawnChart.Metric value={142} suffix=" ms">
					Median response time in December
				</DrawnChart.Metric>
				<DrawnChart.Footnote>After the edge cache shipped in October</DrawnChart.Footnote>
			</DrawnChart>
		</div>
	),
} satisfies Stories;
