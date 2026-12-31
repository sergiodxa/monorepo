/**
 * One bar per period of a monitor's life: ninety days with two outages and the days before it began,
 * and one bar of each status.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { is, maxIs, mbs } from "@sdxc/u/size";

import { StatusStrip } from "./status-strip.js";

/** How a day is named in its tooltip. */
const DAY = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

/** Ninety days ending Oct 31, 2026, oldest first. */
const DAYS: StatusStrip.Period[] = Array.from({ length: 90 }, (_, index) => {
	let label = DAY.format(Date.UTC(2026, 7, 3 + index));
	if (index < 6) return { status: "no-data", label, value: "No data" };
	if (index === 38) return { status: "down", label, value: "97.2% · 40 min down" };
	if (index === 71) return { status: "down", label, value: "99.1% · 13 min down" };
	if (index === 55) return { status: "degraded", label, value: "100% · slow responses" };
	return { status: "up", label, value: "100%" };
});

/** One hour in each status. */
const EVERY_STATUS: StatusStrip.Period[] = [
	{ status: "no-data", label: "09:00", value: "No data" },
	{ status: "paused", label: "10:00", value: "Paused" },
	{ status: "up", label: "11:00", value: "100%" },
	{ status: "degraded", label: "12:00", value: "Slow responses" },
	{ status: "down", label: "13:00", value: "12 min down" },
];

export default {
	ninetyDays: () => (
		<StatusStrip
			label="api.acme.dev uptime, last 90 days"
			periods={DAYS}
			mix={[is("100%"), maxIs("40rem"), mbs("2rem")]}
		>
			<StatusStrip.Caption>
				<StatusStrip.Start>90 days ago</StatusStrip.Start>
				<StatusStrip.Summary>99.95% uptime</StatusStrip.Summary>
				<StatusStrip.End>Today</StatusStrip.End>
			</StatusStrip.Caption>
		</StatusStrip>
	),
	everyStatus: () => (
		<StatusStrip
			label="api.acme.dev, last 5 hours"
			periods={EVERY_STATUS}
			mix={[is("100%"), maxIs("12rem"), mbs("2rem")]}
		/>
	),
} satisfies Stories;
