/**
 * A TCP monitor's latest checks: the figures they add up to and one row per check. A figure with no
 * checks behind it reads as a dash, apart from a port that is down or answers at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { SemanticColor } from "@sdxc/ui/utils";
import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { fontSize, overflowWrap, weight } from "@sdxc/u/typography";
import { Empty, StatCard, Table } from "@sdxc/ui/app";

import type { SelectTcpMonitorResult } from "~/database/schema";

/** The dot color each check outcome is drawn in. */
const STATUS_COLOR: Record<string, SemanticColor> = {
	up: "success",
	timeout: "warning",
	down: "danger",
};

/** Formats a millisecond figure with its unit in the reader's locale. */
const MILLISECONDS: Intl.NumberFormatOptions = {
	style: "unit",
	unit: "millisecond",
	unitDisplay: "short",
};

export namespace TcpMonitorResults {
	export interface Props {
		/** The latest checks, newest first. */
		results: SelectTcpMonitorResult[];
		intl: I18n;
		locale: string;
		/** The moment the times read relative to; the clock when unset. */
		now?: number;
	}
}

/** Renders the figures over the table, or over a line saying nothing was checked yet. */
export default function TcpMonitorResults(handle: Handle<TcpMonitorResults.Props>) {
	return () => {
		let { results, intl, locale, now } = handle.props;
		let totalChecks = results.length;
		let upChecks = results.filter((result) => result.status === "up").length;
		let uptimePercent = totalChecks > 0 ? Math.round((upChecks / totalChecks) * 100) : null;
		let timedResults = results.filter((result) => result.response_time_ms !== null);
		let avgResponseTime =
			timedResults.length > 0
				? Math.round(
						timedResults.reduce((sum, result) => sum + (result.response_time_ms ?? 0), 0) /
							timedResults.length,
					)
				: null;
		let numbers = new Intl.NumberFormat(locale, MILLISECONDS);

		return (
			<div mix={[vstack({ gap: 6 })]}>
				<StatCard.Group aria-label={intl.t("page.tcpMonitorDetail.results.title")}>
					<StatCard>
						<StatCard.Label>{intl.t("page.tcpMonitorDetail.stats.uptime.label")}</StatCard.Label>
						<StatCard.Value>{uptimePercent === null ? "—" : `${uptimePercent}%`}</StatCard.Value>
					</StatCard>
					<StatCard>
						<StatCard.Label>
							{intl.t("page.tcpMonitorDetail.stats.avgResponseTime.label")}
						</StatCard.Label>
						<StatCard.Value>
							{avgResponseTime === null ? "—" : numbers.format(avgResponseTime)}
						</StatCard.Value>
					</StatCard>
					<StatCard>
						<StatCard.Label>
							{intl.t("page.tcpMonitorDetail.stats.totalChecks.label")}
						</StatCard.Label>
						<StatCard.Value>{totalChecks}</StatCard.Value>
					</StatCard>
				</StatCard.Group>

				<section mix={[vstack({ gap: 3 })]}>
					<h2 mix={[m(0), fontSize("md"), weight("semibold")]}>
						{intl.t("page.tcpMonitorDetail.results.title")}
					</h2>
					{results.length === 0 ? (
						<Empty size="compact">
							<Empty.Description>{intl.t("page.tcpMonitorDetail.results.empty")}</Empty.Description>
						</Empty>
					) : (
						<Table.Container>
							<Table aria-label={intl.t("page.tcpMonitorDetail.results.label")}>
								<Table.Header>
									<Table.Row>
										<Table.Column>
											{intl.t("page.tcpMonitorDetail.results.columns.time")}
										</Table.Column>
										<Table.Column>
											{intl.t("page.tcpMonitorDetail.results.columns.status")}
										</Table.Column>
										<Table.Column numeric>
											{intl.t("page.tcpMonitorDetail.results.columns.responseTime")}
										</Table.Column>
										<Table.Column>
											{intl.t("page.tcpMonitorDetail.results.columns.error")}
										</Table.Column>
									</Table.Row>
								</Table.Header>
								<Table.Body>
									{results.map((result) => (
										<Table.Row key={result.id}>
											<Table.DateCell date={result.checked_at} now={now} locale={locale} local />
											<Table.StatusCell color={STATUS_COLOR[result.status] ?? "neutral"}>
												{intl.t(`page.tcpMonitors.table.status.${result.status}`)}
											</Table.StatusCell>
											<Table.NumberCell
												value={result.response_time_ms}
												locale={locale}
												format={MILLISECONDS}
											/>
											<Table.Cell>
												{result.error_message === null ? (
													"—"
												) : (
													<code mix={[fontSize("sm"), overflowWrap("anywhere")]}>
														{result.error_message}
													</code>
												)}
											</Table.Cell>
										</Table.Row>
									))}
								</Table.Body>
							</Table>
						</Table.Container>
					)}
				</section>
			</div>
		);
	};
}
