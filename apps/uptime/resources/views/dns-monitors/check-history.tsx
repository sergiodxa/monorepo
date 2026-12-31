/**
 * A DNS monitor's latest sweeps, one row each: what changed, went missing or appeared, the queries that
 * failed apart from those findings, and how long the resolver took.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { SemanticColor } from "@sdxc/ui/utils";
import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { fontSize, overflowWrap, weight } from "@sdxc/u/typography";
import { Empty, Table } from "@sdxc/ui/app";

import type { SelectDnsMonitorResult } from "~/database/schema";

/** The dot color each sweep outcome is drawn in. */
const STATUS_COLOR: Record<string, SemanticColor> = {
	ok: "success",
	changed: "warning",
	error: "danger",
};

/**
 * Sums the record-level outcomes a check found something to say about. A record with a
 * failed query was never evaluated, so it carries no finding and stays out of this
 * total.
 */
function findings(result: SelectDnsMonitorResult): number {
	return result.records_changed + result.records_missing + result.records_new;
}

export namespace DnsMonitorCheckHistory {
	export interface Props {
		/** The latest sweeps, newest first. */
		results: SelectDnsMonitorResult[];
		intl: I18n;
		locale: string;
		/** The moment the times read relative to; the clock when unset. */
		now?: number;
	}
}

/** Renders the table, or a line saying nothing was checked yet. */
export default function DnsMonitorCheckHistory(handle: Handle<DnsMonitorCheckHistory.Props>) {
	return () => {
		let { results, intl, locale, now } = handle.props;

		return (
			<section mix={[vstack({ gap: 3 })]}>
				<h2 mix={[m(0), fontSize("md"), weight("semibold")]}>
					{intl.t("page.dnsMonitorDetail.results.title")}
				</h2>
				{results.length === 0 ? (
					<Empty size="compact">
						<Empty.Description>{intl.t("page.dnsMonitorDetail.results.empty")}</Empty.Description>
					</Empty>
				) : (
					<Table.Container>
						<Table aria-label={intl.t("page.dnsMonitorDetail.results.title")}>
							<Table.Header>
								<Table.Row>
									<Table.Column>
										{intl.t("page.dnsMonitorDetail.results.table.columns.checkedAt")}
									</Table.Column>
									<Table.Column>
										{intl.t("page.dnsMonitorDetail.results.table.columns.status")}
									</Table.Column>
									<Table.Column>
										{intl.t("page.dnsMonitorDetail.results.table.columns.findings")}
									</Table.Column>
									<Table.Column numeric>
										{intl.t("page.dnsMonitorDetail.results.table.columns.responseTime")}
									</Table.Column>
								</Table.Row>
							</Table.Header>
							<Table.Body>
								{results.map((result) => (
									<Table.Row key={result.id}>
										<Table.DateCell date={result.checked_at} now={now} locale={locale} local />
										<Table.StatusCell color={STATUS_COLOR[result.status] ?? "neutral"}>
											{intl.t(`page.dnsMonitorDetail.records.state.${result.status}`)}
										</Table.StatusCell>
										<Table.Cell>
											<div mix={[vstack({ gap: 1 })]}>
												{result.error_message ? (
													<code mix={[fontSize("sm"), overflowWrap("anywhere")]}>
														{result.error_message}
													</code>
												) : (
													findings(result) !== 0 && (
														<span>
															{intl.t("page.dnsMonitorDetail.results.findings", {
																changed: result.records_changed,
																missing: result.records_missing,
																new: result.records_new,
															})}
														</span>
													)
												)}
												{result.queries_failed > 0 && (
													<span mix={[fg("neutral.muted"), fontSize("sm")]}>
														{intl.t("page.dnsMonitorDetail.results.queriesFailed", {
															count: result.queries_failed,
														})}
													</span>
												)}
												{result.error_message === null &&
													findings(result) === 0 &&
													result.queries_failed === 0 &&
													intl.t("page.dnsMonitorDetail.results.noFindings")}
											</div>
										</Table.Cell>
										<Table.NumberCell
											value={result.response_time_ms}
											locale={locale}
											format={{ style: "unit", unit: "millisecond", unitDisplay: "short" }}
										/>
									</Table.Row>
								))}
							</Table.Body>
						</Table>
					</Table.Container>
				)}
			</section>
		);
	};
}
