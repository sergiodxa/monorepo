/**
 * A monitor's last 90 days as one strip, a bar per day. Days are keyed by UTC because the stored daily
 * totals are, and a day with no checks is hatched as "no data", apart from downtime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { formatDate, lastNDays } from "@sdxc/dates";
import { StatusStrip } from "@sdxc/ui/app";

import type { SelectMonitorDailyStats } from "~/database/schema";

import { UPTIME_WINDOW_DAYS } from "~/app/models/monitor-daily-stats";

/**
 * Formats a success share as a percentage with two decimals, or none at a clean 100, so a
 * near-perfect day reads as "99.93" rather than rounding up to a perfect one.
 */
function formatPercentage(successful: number, total: number): string {
	let percentage = (successful / total) * 100;
	return percentage.toFixed(percentage === 100 ? 0 : 2);
}

/** Narrows a stored day's classification to a bar state; anything unrecognised reads as no data. */
function dayStatus(status: string): StatusStrip.Status {
	return status === "up" || status === "degraded" || status === "down" ? status : "no-data";
}

export namespace MonitorUptimeHistory {
	export interface Props {
		/** The stored totals, one per day that had checks, in any order. */
		dailyStats: SelectMonitorDailyStats[];
		intl: I18n;
		locale: string;
		/** The moment the last day of the strip holds; the clock when unset. */
		now?: number;
	}
}

/** Renders the strip with the uptime of the whole window under it, left out when nothing was checked. */
export default function MonitorUptimeHistory(handle: Handle<MonitorUptimeHistory.Props>) {
	return () => {
		let { dailyStats, intl, locale, now } = handle.props;
		let t = intl.t;
		let byDate = new Map(dailyStats.map((day) => [day.date, day]));
		let days = lastNDays(UPTIME_WINDOW_DAYS, {
			from: now === undefined ? undefined : new Date(now),
			timeZone: "UTC",
		});

		let totalChecks = 0;
		let successfulChecks = 0;
		let periods: StatusStrip.Period[] = days.map((day) => {
			let label = formatDate(day.date, { locale, timeZone: "UTC" });
			let stats = byDate.get(day.key);
			if (!stats || stats.total_checks === 0) {
				return { status: "no-data", label, value: t("page.monitorDetail.history.noData") };
			}

			totalChecks += stats.total_checks;
			successfulChecks += stats.successful_checks;
			return {
				status: dayStatus(stats.status),
				label,
				value: t("page.monitorDetail.history.period", {
					percentage: formatPercentage(stats.successful_checks, stats.total_checks),
					successful: stats.successful_checks,
					total: stats.total_checks,
				}),
			};
		});

		return (
			<StatusStrip periods={periods} label={t("page.monitorDetail.history.label")}>
				<StatusStrip.Caption>
					<StatusStrip.Start>{t("statusPage.uptimeBar.daysAgo")}</StatusStrip.Start>
					{totalChecks === 0 ? null : (
						<StatusStrip.Summary>
							{t("statusPage.uptimeBar.tooltip.uptime", {
								percentage: formatPercentage(successfulChecks, totalChecks),
							})}
						</StatusStrip.Summary>
					)}
					<StatusStrip.End>{t("statusPage.uptimeBar.today")}</StatusStrip.End>
				</StatusStrip.Caption>
			</StatusStrip>
		);
	};
}
