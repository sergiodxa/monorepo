/**
 * A dashboard's numbers: cards with a change toned by what it means, ruled columns, cards that pick
 * what a chart shows, and the group while it loads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { vstack } from "@sdxc/u/layout";

import { Chart } from "./chart.js";
import { Sparkline } from "./sparkline.js";
import { StatCard } from "./stat-card.js";

/** Hourly p95 latency over half a day, in milliseconds. */
const LATENCY = [164, 160, 158, 161, 166, 170, 175, 172, 169, 171, 178, 182];

/** Requests per hour over the last twelve hours, in thousands. */
const REQUESTS = [42, 40, 38, 37, 41, 48, 56, 61, 64, 63, 60, 58];

/** One week's numbers, each with its change from the last. */
const WEEK = [
	{ label: "Checks run", value: "1.21M", delta: "+4.1%", trend: "up" },
	{ label: "Monitors down", value: "1", delta: "−2", trend: "down" },
	{ label: "Mean response", value: "143 ms", delta: "−9 ms", trend: "down" },
	{ label: "Alerts sent", value: "38", delta: "+11", trend: "up" },
] as const;

export default {
	group: () => (
		<StatCard.Group aria-label="Last 7 days">
			<StatCard>
				<StatCard.Label>Uptime</StatCard.Label>
				<StatCard.Value>99.98%</StatCard.Value>
				<StatCard.Delta trend="up" trendLabel="Up">
					<StatCard.Change>+0.02%</StatCard.Change>
					<StatCard.Comparison>vs last week</StatCard.Comparison>
				</StatCard.Delta>
				<StatCard.Footer>One 4-minute outage on Tuesday</StatCard.Footer>
			</StatCard>
			<StatCard>
				<StatCard.Label>p95 latency</StatCard.Label>
				<StatCard.Value>182 ms</StatCard.Value>
				<StatCard.Delta trend="up" invert trendLabel="Up">
					<StatCard.Change>+12 ms</StatCard.Change>
					<StatCard.Comparison>vs last week</StatCard.Comparison>
				</StatCard.Delta>
				<StatCard.Chart>
					<Sparkline
						values={LATENCY}
						label="p95 latency, rising over the last 12 hours"
						area
						tone="warning"
					/>
				</StatCard.Chart>
				<StatCard.Footer>Slowest in eu-west since the 14:02 deploy</StatCard.Footer>
			</StatCard>
			<StatCard>
				<StatCard.Label>Error rate</StatCard.Label>
				<StatCard.Value>0.4%</StatCard.Value>
				<StatCard.Delta trend="down" invert trendLabel="Down">
					<StatCard.Change>−0.3%</StatCard.Change>
					<StatCard.Comparison>vs last week</StatCard.Comparison>
				</StatCard.Delta>
				<StatCard.Footer>Mostly 502s from the billing API</StatCard.Footer>
			</StatCard>
			<StatCard>
				<StatCard.Label>Open incidents</StatCard.Label>
				<StatCard.Value>2</StatCard.Value>
				<StatCard.Delta trend="flat" trendLabel="No change">
					<StatCard.Change>0</StatCard.Change>
					<StatCard.Comparison>vs yesterday</StatCard.Comparison>
				</StatCard.Delta>
				<StatCard.Footer>Both on checkout, oldest 3h 12m</StatCard.Footer>
			</StatCard>
		</StatCard.Group>
	),
	ruled: () => (
		<StatCard.Group variant="ruled" aria-label="This week">
			{WEEK.map((stat) => (
				<StatCard key={stat.label}>
					<StatCard.Label>{stat.label}</StatCard.Label>
					<StatCard.Value>{stat.value}</StatCard.Value>
					<StatCard.Delta trend={stat.trend} invert={stat.label !== "Checks run"}>
						<StatCard.Change>{stat.delta}</StatCard.Change>
						<StatCard.Comparison>from last week</StatCard.Comparison>
					</StatCard.Delta>
				</StatCard>
			))}
		</StatCard.Group>
	),
	chartTabs: () => (
		<div mix={vstack({ gap: 3, align: "stretch" })}>
			<StatCard.Group variant="tabs" columns={3} aria-label="Metric shown in the chart">
				<StatCard href="/dashboard?metric=requests" current>
					<StatCard.Label>Requests</StatCard.Label>
					<StatCard.Value>610k</StatCard.Value>
					<StatCard.Delta trend="up">
						<StatCard.Change>+8%</StatCard.Change>
						<StatCard.Comparison>vs yesterday</StatCard.Comparison>
					</StatCard.Delta>
				</StatCard>
				<StatCard href="/dashboard?metric=errors">
					<StatCard.Label>Errors</StatCard.Label>
					<StatCard.Value>2,431</StatCard.Value>
					<StatCard.Delta trend="up" invert>
						<StatCard.Change>+14%</StatCard.Change>
						<StatCard.Comparison>vs yesterday</StatCard.Comparison>
					</StatCard.Delta>
				</StatCard>
				<StatCard href="/dashboard?metric=latency">
					<StatCard.Label>p95 latency</StatCard.Label>
					<StatCard.Value>182 ms</StatCard.Value>
					<StatCard.Delta trend="down" invert>
						<StatCard.Change>−6 ms</StatCard.Change>
						<StatCard.Comparison>vs yesterday</StatCard.Comparison>
					</StatCard.Delta>
				</StatCard>
			</StatCard.Group>
			<Chart
				width={480}
				height={140}
				xDomain={[0, 11]}
				yDomain={[0, 80]}
				aria-label="Requests per hour, last 12 hours"
			>
				<Chart.Area
					points={REQUESTS.map((y, x) => ({ x, y, label: `${12 - x}h ago: ${y}k requests` }))}
				/>
			</Chart>
		</div>
	),
	loading: () => (
		<StatCard.Group aria-label="Loading stats" aria-busy="true">
			<StatCard.Skeleton />
			<StatCard.Skeleton chart />
			<StatCard.Skeleton />
			<StatCard.Skeleton />
		</StatCard.Group>
	),
} satisfies Stories;
