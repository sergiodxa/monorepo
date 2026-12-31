/**
 * A flow monitor's latest runs: the figures they add up to, why the last one failed, the spec with the
 * failing line marked, and one row per run. A run this app could not carry out counts in the total and
 * leaves the pass rate alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { bg, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { grid, gridTemplate, sticky, vstack } from "@sdxc/u/layout";
import { overflow } from "@sdxc/u/overflow";
import { m, mbe, p, pb, pie, pis } from "@sdxc/u/size";
import { font, fontSize, overflowWrap, weight, whiteSpace } from "@sdxc/u/typography";
import { Link } from "@sdxc/ui";
import { Empty, StatCard, Table } from "@sdxc/ui/app";
import { Fragment } from "remix/component";

import type { SelectFlowMonitor, SelectFlowMonitorResult } from "~/database/schema";

import routes from "~/routes/web";

/** `error` is `neutral` because this app could not find out. */
const STATUS_COLOR: Record<string, NonNullable<Table.StatusCellProps["color"]>> = {
	up: "success",
	down: "danger",
	error: "neutral",
};

/** Durations read as milliseconds in the viewer's locale ("1,240 ms"). */
const MILLISECONDS: Intl.NumberFormatOptions = { style: "unit", unit: "millisecond" };

namespace SourceListing {
	export interface Props {
		/** The spec text, as the customer wrote it. */
		source: string;
		/** The 1-based line the last failure happened on, when there was one. */
		failedAtLine: number | null;
	}
}

/**
 * Renders `source` as a numbered-line grid with `failedAtLine` marked, so a run's failing
 * line is easy to find. Numbers live in their own sticky gutter column, so copying a line
 * copies only the code, and long lines scroll, keeping each gutter number aligned with its line.
 */
function SourceListing(handle: Handle<SourceListing.Props>) {
	return () => {
		let { source, failedAtLine } = handle.props;
		let lines = source.split("\n");
		let gutterWidth = String(lines.length).length;

		return (
			<div
				mix={[
					grid(),
					gridTemplate({ columns: "auto 1fr" }),
					pb("12px"),
					rounded("md"),
					bg("neutral.tint"),
					font("mono"),
					fontSize("sm"),
					overflow("auto"),
				]}
			>
				{lines.map((line, index) => {
					let number = index + 1;
					let failed = number === failedAtLine;

					return (
						<Fragment key={number}>
							<span
								aria-hidden="true"
								mix={[
									sticky(),
									raw({ insetInlineStart: 0 }),
									bg("neutral.tint"),
									pis("12px"),
									pie("12px"),
									fg(failed ? "danger" : "neutral.muted"),
									whiteSpace("pre"),
								]}
							>
								{failed ? "›" : " "}
								{String(number).padStart(gutterWidth, " ")}
							</span>
							<span
								mix={[
									whiteSpace("pre"),
									pie("12px"),
									...(failed ? [fg("danger"), weight(600)] : []),
								]}
							>
								{line === "" ? " " : line}
							</span>
						</Fragment>
					);
				})}
			</div>
		);
	};
}

export namespace FlowMonitorResults {
	export interface Props {
		monitor: SelectFlowMonitor;
		/** The latest runs, newest first. */
		results: SelectFlowMonitorResult[];
		team: { slug: string };
		intl: I18n;
		locale: string;
		/** The moment the times read relative to; the clock when unset. */
		now?: number;
	}
}

/** Renders the figures, the failure when the last run has one, the spec, and the runs. */
export default function FlowMonitorResults(handle: Handle<FlowMonitorResults.Props>) {
	return () => {
		let { monitor, results, team, intl, locale, now } = handle.props;
		let last = results[0];

		let totalRuns = results.length;
		let ran = results.filter((result) => result.status !== "error");
		let passed = ran.filter((result) => result.status === "up").length;
		let passRate = ran.length > 0 ? Math.round((passed / ran.length) * 100) : null;
		let timed = results.filter((result) => result.duration_ms !== null);
		let avgDuration =
			timed.length > 0
				? Math.round(
						timed.reduce((sum, result) => sum + (result.duration_ms ?? 0), 0) / timed.length,
					)
				: null;

		return (
			<div mix={[vstack({ gap: 8, align: "stretch" })]}>
				<StatCard.Group columns={3}>
					<StatCard>
						<StatCard.Label>{intl.t("page.flowMonitorDetail.stats.passRate.label")}</StatCard.Label>
						<StatCard.Value>{passRate === null ? "—" : `${passRate}%`}</StatCard.Value>
					</StatCard>
					<StatCard>
						<StatCard.Label>
							{intl.t("page.flowMonitorDetail.stats.avgDuration.label")}
						</StatCard.Label>
						<StatCard.Value>
							{avgDuration === null
								? "—"
								: new Intl.NumberFormat(locale, MILLISECONDS).format(avgDuration)}
						</StatCard.Value>
					</StatCard>
					<StatCard>
						<StatCard.Label>
							{intl.t("page.flowMonitorDetail.stats.totalRuns.label")}
						</StatCard.Label>
						<StatCard.Value>{totalRuns}</StatCard.Value>
					</StatCard>
				</StatCard.Group>

				{last !== undefined && (last.failure_detail ?? last.error_message) !== null && (
					<section>
						<h2>{intl.t("page.flowMonitorDetail.failure.title")}</h2>
						{last.failed_test !== null && (
							<p mix={[m(0), mbe("8px"), fontSize("sm"), weight(600)]}>
								{intl.t("page.flowMonitorDetail.failure.failedTest", {
									test: last.failed_test,
									line: last.failed_at_line ?? 0,
								})}
							</p>
						)}
						<pre
							mix={[
								m(0),
								p("12px"),
								rounded("md"),
								bg("neutral.tint"),
								font("mono"),
								fontSize("sm"),
								fg("danger"),
								whiteSpace("pre-wrap"),
								overflowWrap("anywhere"),
							]}
						>
							{last.failure_detail ?? last.error_message}
						</pre>
					</section>
				)}

				<section>
					<h2>{intl.t("page.flowMonitorDetail.source.title")}</h2>
					<SourceListing source={monitor.source} failedAtLine={last?.failed_at_line ?? null} />
				</section>

				<section>
					<h2>{intl.t("page.flowMonitorDetail.results.title")}</h2>
					{results.length === 0 ? (
						<Empty size="compact">
							<Empty.Description>
								{intl.t("page.flowMonitorDetail.results.empty")}
							</Empty.Description>
						</Empty>
					) : (
						<Table.Container>
							<Table aria-label={intl.t("page.flowMonitorDetail.results.label")}>
								<Table.Header>
									<Table.Row>
										<Table.Column>
											{intl.t("page.flowMonitorDetail.results.columns.time")}
										</Table.Column>
										<Table.Column>
											{intl.t("page.flowMonitorDetail.results.columns.status")}
										</Table.Column>
										<Table.Column numeric>
											{intl.t("page.flowMonitorDetail.results.columns.tests")}
										</Table.Column>
										<Table.Column numeric>
											{intl.t("page.flowMonitorDetail.results.columns.requests")}
										</Table.Column>
										<Table.Column numeric>
											{intl.t("page.flowMonitorDetail.results.columns.duration")}
										</Table.Column>
										<Table.Column>
											{intl.t("page.flowMonitorDetail.results.columns.trace")}
										</Table.Column>
									</Table.Row>
								</Table.Header>
								<Table.Body>
									{results.map((result) => (
										<Table.Row key={result.id}>
											<Table.DateCell date={result.checked_at} locale={locale} now={now} local />
											<Table.StatusCell color={STATUS_COLOR[result.status] ?? "neutral"}>
												{intl.t(`page.flowMonitors.table.status.${result.status}`)}
											</Table.StatusCell>
											<Table.Cell numeric>
												{result.tests_passed}/{result.tests_total}
											</Table.Cell>
											<Table.NumberCell value={result.requests_made} locale={locale} />
											<Table.NumberCell
												value={result.duration_ms}
												locale={locale}
												format={MILLISECONDS}
											/>
											<Table.Cell>
												{result.trace_key === null ? (
													"—"
												) : (
													<Link
														href={routes.app.team.flowMonitors.trace.href({
															team: team.slug,
															monitorId: monitor.id,
															resultId: result.id,
														})}
													>
														{intl.t("page.flowMonitorDetail.trace.download")}
													</Link>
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
