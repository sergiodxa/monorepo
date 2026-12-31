/**
 * Support volume as bars with a legend whose rows strike a series out, latency
 * against last week with a threshold and an incident, and the two ways a missing reading draws.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { clientEntry } from "@remix-run/component";
import { fg } from "@sdxc/u/color";
import { basis, grow, hstack, vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";
import { text, textAlign, weight } from "@sdxc/u/typography";

import { ariaChecked } from "../mixins/index.js";

import { Chart } from "./chart.js";

/** Two quarters of support volume, one row per month and one value per series. */
const VOLUME = [
	{ month: "Apr", opened: 1840, resolved: 1710 },
	{ month: "May", opened: 2120, resolved: 2040 },
	{ month: "Jun", opened: 2460, resolved: 2180 },
	{ month: "Jul", opened: 2310, resolved: 2290 },
	{ month: "Aug", opened: 1980, resolved: 1960 },
	{ month: "Sep", opened: 2640, resolved: 2470 },
];

/** How a value is read out in a bar's `<title>`. */
const COUNT = new Intl.NumberFormat("en-US");

/** Two series of support volume with a legend of toggles, hydrated so each row reports its state. */
export const SupportVolume = clientEntry(import.meta.url, function SupportVolume() {
	return () => (
		<div mix={[vstack({ gap: 3, align: "stretch" }), is("100%"), maxIs("32rem")]}>
			<Chart.Bar
				aria-label="Tickets opened and resolved, April through September"
				width={480}
				height={200}
				domain={[0, 3000]}
				tickCount={4}
				series={["opened", "resolved"]}
				data={VOLUME.map((row) => ({
					category: row.month,
					values: {
						opened: {
							value: row.opened,
							label: `${row.month} opened: ${COUNT.format(row.opened)}`,
						},
						resolved: {
							value: row.resolved,
							label: `${row.month} resolved: ${COUNT.format(row.resolved)}`,
						},
					},
				}))}
			/>

			<div mix={[hstack({ gap: 0, align: "center" })]} aria-hidden="true">
				{VOLUME.map((row) => (
					<span
						key={row.month}
						mix={[grow(), basis("0%"), textAlign("center"), text("xs"), fg("neutral.muted")]}
					>
						{row.month}
					</span>
				))}
			</div>

			<Chart.Legend aria-label="Series shown">
				<Chart.Legend.Item color={1} defaultChecked mix={[ariaChecked()]}>
					Opened
				</Chart.Legend.Item>
				<Chart.Legend.Item color={2} defaultChecked mix={[ariaChecked()]}>
					Resolved
				</Chart.Legend.Item>
			</Chart.Legend>

			<p mix={[text("sm"), fg("neutral")]}>
				<span mix={[weight("medium")]}>Backlog is growing.</span> September opened 2,640 and
				resolved 2,470. Tab into the plot to hear each bar, or a legend row to strike a series out.
			</p>
		</div>
	);
});

/** Today's hourly p95 latency in milliseconds, 08:00 to 19:00. */
const TODAY = [182, 176, 190, 240, 342, 318, 214, 190, 185, 182, 179, 181];

/** The same hours last week. */
const LAST_WEEK = [170, 168, 174, 181, 186, 183, 177, 172, 171, 169, 168, 170];

/** Turns a day's readings into points, naming each for the marker a reader tabs to. */
function points(values: readonly number[], day: string) {
	return values.map((y, x) => ({ x, y, label: `${day} ${x + 8}:00, ${y} ms` }));
}

/** Monthly revenue in dollars, `null` before the first sale. */
const REVENUE = [
	{ month: "May", amount: null },
	{ month: "Jun", amount: null },
	{ month: "Jul", amount: 1240 },
	{ month: "Aug", amount: 2310 },
	{ month: "Sep", amount: 2980 },
	{ month: "Oct", amount: 3620 },
];

/** How an amount reads in a bar's title. */
const DOLLARS = new Intl.NumberFormat("en-US", {
	style: "currency",
	currency: "USD",
	maximumFractionDigits: 0,
});

/** Hourly p95 latency in milliseconds, 08:00 to 19:00, `null` while the checker was down. */
const LATENCY = [182, 176, 190, 240, 268, null, null, null, 214, 190, 185, 181];

/** Turns the readings into readings, naming each for the marker a reader tabs to. */
function readings(values: readonly (number | null)[]) {
	return values.map((y, x) => ({
		x,
		y,
		label: y === null ? `${x + 8}:00, no data` : `${x + 8}:00, ${y} ms`,
	}));
}

export default {
	barsWithLegend: () => <SupportVolume />,
	comparisonAndThreshold: () => (
		<div mix={[vstack({ gap: 2, align: "stretch" }), is("100%"), maxIs("32rem")]}>
			<Chart
				width={480}
				height={200}
				xDomain={[0, 11]}
				yDomain={[0, 400]}
				aria-label="p95 latency today against last week"
			>
				<Chart.Band from={3.5} to={5.5} label="Incident #42" />
				<Chart.Line points={points(LAST_WEEK, "Last week")} comparison />
				<Chart.Line points={points(TODAY, "Today")} />
				<Chart.Threshold y={300} label="SLO 300 ms" tone="warning" />
			</Chart>
			<p mix={[text("sm"), fg("neutral.muted")]}>Solid: today. Dashed: the same hours last week.</p>
		</div>
	),
	barsWithNoData: () => (
		<Chart.Bar
			width={480}
			height={180}
			domain={[0, 4000]}
			aria-label="Revenue by month, May to October"
			series={["revenue"]}
			mix={[is("100%"), maxIs("32rem")]}
			data={REVENUE.map((row) => ({
				category: row.month,
				values: {
					revenue: {
						value: row.amount,
						label:
							row.amount === null
								? `${row.month}: no data`
								: `${row.month}: ${DOLLARS.format(row.amount)}`,
					},
				},
			}))}
		/>
	),
	lineWithGap: () => (
		<div mix={[vstack({ gap: 2, align: "stretch" }), is("100%"), maxIs("32rem")]}>
			<Chart
				width={480}
				height={200}
				xDomain={[0, 11]}
				yDomain={[0, 400]}
				aria-label="p95 latency today, with a gap in the checks"
			>
				<Chart.Band from={4.5} to={7.5} label="No data" variant="hatched" />
				<Chart.Line points={readings(LATENCY)} />
				<Chart.Threshold y={300} label="SLO 300 ms" tone="warning" />
			</Chart>
			<p mix={[text("sm"), fg("neutral.muted")]}>
				The line breaks where no check ran; the hatched band marks those hours as unknown.
			</p>
		</div>
	),
} satisfies Stories;
