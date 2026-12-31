/**
 * Compact uptime bar: a row of thin bars covering the last {@link
 * UPTIME_WINDOW_DAYS} days, one per day, colored by that day's
 * `monitor_daily_stats.status`, with a range/uptime caption above and a status
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { lastNDays } from "@sdxc/dates";
import { bg, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { hstack } from "@sdxc/u/layout";
import { bs, is, mbe, mbs, minIs } from "@sdxc/u/size";
import { fontSize, nowrap } from "@sdxc/u/typography";

import type { SelectMonitorDailyStats } from "~/database/schema";

import { UPTIME_WINDOW_DAYS } from "~/app/models/monitor-daily-stats";

/**
 * The last {@link UPTIME_WINDOW_DAYS} UTC days up to `now` as day keys, oldest first,
 * counted in UTC because `monitor_daily_stats.date` is keyed by the UTC day.
 */
function buildLastNDays(now: number): string[] {
	return lastNDays(UPTIME_WINDOW_DAYS, { timeZone: "UTC", from: new Date(now) }).map(
		(day) => day.key,
	);
}

/**
 * Aggregate uptime across `days` as a formatted percentage string (no unit or
 * copy attached; pass it through {@link UptimeBar.Props.formatUptime}), or
 * `null` when there's no data — filtered by `dates` so a wider `days` window still matches the rendered bars.
 */
function calculateUptimePercentage(days: UptimeBar.Day[], dates: string[]): string | null {
	let windowDates = new Set(dates);
	let totalChecks = 0;
	let successfulChecks = 0;

	for (let day of days) {
		if (!windowDates.has(day.date)) continue;
		totalChecks += day.total_checks;
		successfulChecks += day.successful_checks;
	}

	if (totalChecks === 0) return null;

	let percentage = (successfulChecks / totalChecks) * 100;
	return percentage.toFixed(percentage === 100 ? 0 : 2);
}

namespace UptimeBar {
	/** The fields of a day's stats the bar reads, so a theme's sanitized history fits too. */
	export type Day = Pick<
		SelectMonitorDailyStats,
		"date" | "status" | "total_checks" | "successful_checks"
	>;

	export interface Props {
		days: Day[];
		/** Pre-translated captions and legend labels, shared across every bar on a page. */
		labels: {
			daysAgo: string;
			today: string;
			legend: {
				full: string;
				partial: string;
				down: string;
				noData: string;
			};
		};
		/** Formats a {@link calculateUptimePercentage} result into the translated "X% uptime" caption. */
		formatUptime: (percentage: string) => string;
		/**
		 * The moment the bar ends at, in epoch milliseconds, so a page draws every date from one
		 * clock.
		 * @default Date.now()
		 */
		now?: number;
	}
}

/**
 * Renders the last-{@link UPTIME_WINDOW_DAYS}-days bar row for `days`, with a
 * range/uptime caption above it and a status-color legend below it. Bars and the gaps between
 * them narrow with the column, so every day fits a phone.
 */
export default function UptimeBar(handle: Handle<UptimeBar.Props>) {
	return () => {
		let { labels, formatUptime, now = Date.now() } = handle.props;
		let byDate = new Map(handle.props.days.map((day) => [day.date, day]));
		let dates = buildLastNDays(now);
		let uptime = calculateUptimePercentage(handle.props.days, dates);

		return (
			<div>
				<div mix={[hstack({ align: "center", gap: "8px" }), mbe("6px")]}>
					<span mix={[fontSize("0.75rem"), fg("neutral.muted"), nowrap()]}>{labels.daysAgo}</span>
					<div mix={[raw({ flex: "1" }), bs("1px"), bg("neutral.border")]} />
					{uptime !== null && (
						<span mix={[fontSize("0.75rem"), fg("neutral.muted"), nowrap()]}>
							{formatUptime(uptime)}
						</span>
					)}
					<div mix={[raw({ flex: "1" }), bs("1px"), bg("neutral.border")]} />
					<span mix={[fontSize("0.75rem"), fg("neutral.muted"), nowrap()]}>{labels.today}</span>
				</div>

				<div mix={[hstack({ align: "stretch", gap: "min(2px, 0.3%)" }), bs("32px")]}>
					{dates.map((date) => {
						let day = byDate.get(date);
						let fill = bg("neutral.border");
						if (day?.status === "up") fill = bg("success.solid");
						else if (day?.status === "degraded") fill = bg("warning.solid");
						else if (day?.status === "down") fill = bg("danger.solid");
						return (
							<div
								key={date}
								title={
									day
										? `${date}: ${day.status} (${day.successful_checks}/${day.total_checks})`
										: date
								}
								mix={[raw({ flex: "1" }), minIs(0), rounded("1px"), fill]}
							/>
						);
					})}
				</div>

				<div
					mix={[
						hstack({ align: "center", justify: "end", gap: "4px 12px" }),
						raw({ flexWrap: "wrap" }),
						mbs("6px"),
					]}
				>
					<div mix={[hstack({ align: "center", gap: "4px" })]}>
						<div mix={[is("10px"), bs("10px"), rounded("2px"), bg("success.solid")]} />
						<span mix={[fontSize("0.75rem"), fg("neutral.muted"), nowrap()]}>
							{labels.legend.full}
						</span>
					</div>
					<div mix={[hstack({ align: "center", gap: "4px" })]}>
						<div mix={[is("10px"), bs("10px"), rounded("2px"), bg("warning.solid")]} />
						<span mix={[fontSize("0.75rem"), fg("neutral.muted"), nowrap()]}>
							{labels.legend.partial}
						</span>
					</div>
					<div mix={[hstack({ align: "center", gap: "4px" })]}>
						<div mix={[is("10px"), bs("10px"), rounded("2px"), bg("danger.solid")]} />
						<span mix={[fontSize("0.75rem"), fg("neutral.muted"), nowrap()]}>
							{labels.legend.down}
						</span>
					</div>
					<div mix={[hstack({ align: "center", gap: "4px" })]}>
						<div mix={[is("10px"), bs("10px"), rounded("2px"), bg("neutral.border")]} />
						<span mix={[fontSize("0.75rem"), fg("neutral.muted"), nowrap()]}>
							{labels.legend.noData}
						</span>
					</div>
				</div>
			</div>
		);
	};
}
