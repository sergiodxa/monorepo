/**
 * A monitor's last 90 days as one strip with a title over it, a bar per day. The summary totals the
 * window's checks, so a busy day weighs more than a quiet one, and it is left out until the window
 * holds a check.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { formatDate, lastNDays } from "@sdxc/dates";
import { m } from "@sdxc/u/size";
import { fontSize, weight } from "@sdxc/u/typography";
import { StatusStrip } from "@sdxc/ui/app";

import type { SelectMonitorDailyStats } from "~/database/schema";

import { UPTIME_WINDOW_DAYS } from "~/app/models/monitor-daily-stats";

/** The strip status each recorded day status draws as. */
const DAY_STATUS: Record<string, StatusStrip.Status> = {
	up: "up",
	degraded: "degraded",
	down: "down",
};

/**
 * One strip period per UTC day of the window, oldest first. Days are keyed by the UTC day
 * `monitor_daily_stats.date` uses, and a day with no row reads as no data rather than as down.
 */
function uptimePeriods(
	days: readonly SelectMonitorDailyStats[],
	intl: I18n,
	locale: string,
	from: Date | undefined,
): StatusStrip.Period[] {
	let byDate = new Map(days.map((day) => [day.date, day]));

	return lastNDays(UPTIME_WINDOW_DAYS, { from, timeZone: "UTC" }).map(
		({ key }): StatusStrip.Period => {
			let day = byDate.get(key);
			let label = formatDate(new Date(`${key}T00:00:00Z`), { locale, timeZone: "UTC" });
			if (!day || day.total_checks === 0) {
				return { status: "no-data", label, value: intl.t("statusPage.uptimeBar.tooltip.noData") };
			}
			return {
				status: DAY_STATUS[day.status] ?? "no-data",
				label,
				value: intl.t("statusPage.uptimeBar.tooltip.uptime", {
					percentage: uptimePercentage(day.successful_checks, day.total_checks),
				}),
			};
		},
	);
}

/** A success ratio as the caption prints it: whole at 100%, two decimals otherwise. */
function uptimePercentage(successful: number, total: number): string {
	let percentage = (successful / total) * 100;
	return percentage.toFixed(percentage === 100 ? 0 : 2);
}

export namespace UptimeHistory {
	export interface Props {
		title: string;
		/** The stored totals, one per day that had checks, in any order. */
		dailyStats: SelectMonitorDailyStats[];
		intl: I18n;
		locale: string;
		/** The moment the last day of the strip holds; the clock when unset. */
		now?: number;
	}
}

/** Renders the strip, whose days with no checks read as no data, apart from downtime. */
export default function UptimeHistory(handle: Handle<UptimeHistory.Props>) {
	return () => {
		let { title, dailyStats, intl, locale, now } = handle.props;
		let from = now === undefined ? undefined : new Date(now);
		let periods = uptimePeriods(dailyStats, intl, locale, from);
		let windowKeys = new Set(
			lastNDays(UPTIME_WINDOW_DAYS, { from, timeZone: "UTC" }).map((day) => day.key),
		);
		let inWindow = dailyStats.filter((day) => windowKeys.has(day.date));
		let total = inWindow.reduce((sum, day) => sum + day.total_checks, 0);
		let successful = inWindow.reduce((sum, day) => sum + day.successful_checks, 0);

		return (
			<section>
				<h2 mix={[m(0), fontSize("md"), weight("semibold")]}>{title}</h2>
				<StatusStrip periods={periods} label={title}>
					<StatusStrip.Caption>
						<StatusStrip.Start>{intl.t("statusPage.uptimeBar.daysAgo")}</StatusStrip.Start>
						{total === 0 ? null : (
							<StatusStrip.Summary>
								{intl.t("statusPage.uptimeBar.tooltip.uptime", {
									percentage: uptimePercentage(successful, total),
								})}
							</StatusStrip.Summary>
						)}
						<StatusStrip.End>{intl.t("statusPage.uptimeBar.today")}</StatusStrip.End>
					</StatusStrip.Caption>
				</StatusStrip>
			</section>
		);
	};
}
