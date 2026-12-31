/**
 * The figures of a monitor's page, one small card each. Every card loads on its own after the page, so
 * each takes the figure ready to show and says what stands in for one that could not be read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { StatCard } from "@sdxc/ui/app";

export namespace UsageCard {
	export interface Props {
		/** Checks made this month; `null` when the count could not be read. */
		consumed: number | null;
		/** Checks the interval comes to over the month; `null` when it could not be read. */
		estimated: number | null;
		intl: I18n;
		locale: string;
	}
}

/** The checks the monitor made this month and how many it is heading for. */
export function UsageCard(handle: Handle<UsageCard.Props>) {
	return () => {
		let { consumed, estimated, intl, locale } = handle.props;

		return (
			<StatCard>
				<StatCard.Label>{intl.t("page.monitor.stats.monitors.label")}</StatCard.Label>
				<StatCard.Value>{consumed === null ? "—" : consumed.toLocaleString(locale)}</StatCard.Value>
				<StatCard.Footer>
					{estimated === null
						? intl.t("page.monitor.stats.monitors.estimateUnavailable")
						: intl.t("page.monitor.stats.monitors.description", {
								estimated: estimated.toLocaleString(locale),
							})}
				</StatCard.Footer>
			</StatCard>
		);
	};
}

export namespace SlowestResultCard {
	export interface Props {
		/** The slowest answer, in milliseconds; `null` when there is none or it could not be read. */
		slowestResultMs: number | null;
		intl: I18n;
	}
}

/** The slowest answer the monitor got. */
export function SlowestResultCard(handle: Handle<SlowestResultCard.Props>) {
	return () => {
		let { slowestResultMs, intl } = handle.props;

		return (
			<StatCard>
				<StatCard.Label>{intl.t("page.monitor.stats.slowestResult.label")}</StatCard.Label>
				<StatCard.Value>
					{slowestResultMs === null ? "N/A" : `${Math.round(slowestResultMs)}ms`}
				</StatCard.Value>
				<StatCard.Footer>{intl.t("page.monitor.stats.slowestResult.description")}</StatCard.Footer>
			</StatCard>
		);
	};
}

export namespace P99ResponseTimeCard {
	export interface Props {
		/** The p99 of the last 24 hours, in milliseconds; `null` when there is none or it could not be read. */
		p99ResponseTimeMs: number | null;
		intl: I18n;
	}
}

/** The time 99 of every 100 answers came within. */
export function P99ResponseTimeCard(handle: Handle<P99ResponseTimeCard.Props>) {
	return () => {
		let { p99ResponseTimeMs, intl } = handle.props;

		return (
			<StatCard>
				<StatCard.Label>{intl.t("page.monitor.stats.p99ResponseTime.label")}</StatCard.Label>
				<StatCard.Value>
					{p99ResponseTimeMs === null
						? "—"
						: intl.t("page.monitor.stats.p99ResponseTime.value", {
								value: Math.round(p99ResponseTimeMs),
							})}
				</StatCard.Value>
				<StatCard.Footer>
					{intl.t("page.monitor.stats.p99ResponseTime.description")}
				</StatCard.Footer>
			</StatCard>
		);
	};
}

export namespace UptimeCard {
	export interface Props {
		/** The share of checks that passed, from 0 to 100; `null` before the first one. */
		uptimePercent: number | null;
		intl: I18n;
	}
}

/** The share of the monitor's checks that passed. */
export function UptimeCard(handle: Handle<UptimeCard.Props>) {
	return () => {
		let { uptimePercent, intl } = handle.props;

		return (
			<StatCard>
				<StatCard.Label>{intl.t("page.monitor.stats.uptime.label")}</StatCard.Label>
				<StatCard.Value>{uptimePercent === null ? "—" : `${uptimePercent}%`}</StatCard.Value>
				<StatCard.Footer>{intl.t("page.monitor.stats.uptime.description")}</StatCard.Footer>
			</StatCard>
		);
	};
}
