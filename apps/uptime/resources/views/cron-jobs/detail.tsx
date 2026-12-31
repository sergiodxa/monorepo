/**
 * One cron job: when it last reported and when it is due, its schedule, how a script reports a run,
 * and its recorded history. The page around it names the job and holds its actions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { formatDuration, lastNDays } from "@sdxc/dates";
import { IntlProvider, Trans } from "@sdxc/i18n/ui";
import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { flex, gap, items, justify, vstack } from "@sdxc/u/layout";
import { overflowX } from "@sdxc/u/overflow";
import { m, mbe, p } from "@sdxc/u/size";
import { font, fontSize, weight } from "@sdxc/u/typography";
import { AlertDialog, Button, Link, PropertyList, RelativeTime } from "@sdxc/ui";
import { Empty, StatCard, StatusStrip, Table } from "@sdxc/ui/app";

import type {
	SelectCronJobMonitor,
	SelectCronJobPing,
	SelectMonitorDailyStats,
} from "~/database/schema";

import { UPTIME_WINDOW_DAYS } from "~/app/models/monitor-daily-stats";
import { describeSchedule } from "~/app/services/cron-text";
import { withPrefix } from "~/app/services/prefixed-translate";
import CopyButton from "~/resources/components/copy-button";
import routes from "~/routes/web";

/** A recorded day's status as the strip draws it; an unknown value reads as no data. */
const DAY_STATUS: Record<string, StatusStrip.Status> = {
	up: "up",
	degraded: "degraded",
	down: "down",
};

/** Stable id for the delete confirmation, which the overflow menu's Delete opens. */
export const DELETE_DIALOG_ID = "delete-cron-job";

/**
 * The last {@link UPTIME_WINDOW_DAYS} UTC days as strip periods, oldest first. Days are keyed
 * by the UTC day `monitor_daily_stats.date` uses, and a day with no row reads as no data, not
 * as an outage.
 */
function historyPeriods(
	days: SelectMonitorDailyStats[],
	locale: string,
	now: number | undefined,
	formatUptime: (percentage: string) => string,
	noData: string,
): StatusStrip.Period[] {
	let byDate = new Map(days.map((day) => [day.date, day]));
	let format = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" });

	return lastNDays(UPTIME_WINDOW_DAYS, {
		from: now === undefined ? undefined : new Date(now),
		timeZone: "UTC",
	}).map(({ key }): StatusStrip.Period => {
		let day = byDate.get(key);
		let label = format.format(new Date(`${key}T00:00:00Z`));
		if (!day || day.total_checks === 0) return { status: "no-data", label, value: noData };
		return {
			status: DAY_STATUS[day.status] ?? "no-data",
			label,
			value: formatUptime(uptimePercentage(day.successful_checks, day.total_checks)),
		};
	});
}

/** A share of successful checks as the status page words it: whole at 100, two decimals below. */
function uptimePercentage(successful: number, total: number): string {
	let percentage = (successful / total) * 100;
	return percentage.toFixed(percentage === 100 ? 0 : 2);
}

namespace Section {
	export interface Props {
		title: string;
		children: RemixNode;
	}
}

/** Renders one titled block below the stat cards, at the same heading weight every section on this page shares. */
function Section(handle: Handle<Section.Props>) {
	return () => (
		<section>
			<h2 mix={[m("0"), mbe("12px"), fontSize("1.125rem"), weight(700)]}>{handle.props.title}</h2>
			{handle.props.children}
		</section>
	);
}

namespace Snippet {
	export interface Props {
		label: string;
		copyLabel: string;
		code: string;
	}
}

/** Renders one runnable shell snippet as a scrollable code block with its own copy button, taking the copied value from the same string it displays. */
function Snippet(handle: Handle<Snippet.Props>) {
	return () => {
		let { label, copyLabel, code } = handle.props;

		return (
			<div mix={[mbe("16px")]}>
				<div mix={[flex(), items("center"), justify("between"), gap("12px"), mbe("8px")]}>
					<span mix={[fontSize("0.8125rem"), weight(600), fg("neutral.emphasis")]}>{label}</span>
					<CopyButton value={code} label={copyLabel} />
				</div>
				<pre
					mix={[
						m("0"),
						p("12px"),
						rounded("8px"),
						bg("neutral.tint"),
						border({ color: "neutral.border", width: "1px" }),
						fontSize("0.8125rem"),
						overflowX("auto"),
					]}
				>
					<code>{code}</code>
				</pre>
			</div>
		);
	};
}

export namespace CronJobDetailView {
	export interface Props {
		monitor: SelectCronJobMonitor;
		/** The latest runs reported, newest first. */
		pings: SelectCronJobPing[];
		dailyStats: SelectMonitorDailyStats[];
		/** Where a script reports a run. */
		pingUrl: string;
		/** Whether the viewer may delete cron jobs, which adds the confirmation the page's menu opens. */
		canDelete: boolean;
		team: { slug: string };
		intl: I18n;
		locale: string;
		/** The moment the times and the days of history count from; the clock when unset. */
		now?: number;
	}
}

/** Renders the job's sections and, for who may use it, the dialog that confirms deleting it. */
export default function CronJobDetailView(handle: Handle<CronJobDetailView.Props>) {
	return () => {
		let { monitor, pings, dailyStats, pingUrl, canDelete, team, intl, locale, now } = handle.props;
		let t = withPrefix(intl.t, "page.cronJobDetail");
		let totalPings = pings.length;
		let onTimeCount = pings.filter((ping) => ping.was_on_time).length;
		let onTimeRate = totalPings > 0 ? Math.round((onTimeCount / totalPings) * 100) : null;

		let authHeader = `-H "Authorization: Bearer $UPTIME_API_KEY"`;
		let curlSnippet = `curl -X POST ${pingUrl} ${authHeader}`;
		let crontabSnippet = `0 * * * * your-job.sh && curl -fsS -X POST ${pingUrl} ${authHeader}`;

		/**
		 * Reuses the public status page's uptime wording instead of a second set, so the strip
		 * reads the same here as on a published status page.
		 */
		let formatUptime = (percentage: string) =>
			intl.t("statusPage.uptimeBar.tooltip.uptime", { percentage });
		let periods = historyPeriods(
			dailyStats,
			locale,
			now,
			formatUptime,
			intl.t("statusPage.uptimeBar.legend.noData"),
		);
		let windowChecks = dailyStats.reduce(
			(totals, day) => ({
				total: totals.total + day.total_checks,
				successful: totals.successful + day.successful_checks,
			}),
			{ total: 0, successful: 0 },
		);

		return (
			<>
				<div mix={[vstack({ gap: 8, align: "stretch" })]}>
					<StatCard.Group columns={4}>
						<StatCard>
							<StatCard.Label>{t("stats.lastPing.label")}</StatCard.Label>
							<StatCard.Value>
								{monitor.last_ping_at === null ? (
									t("stats.lastPing.never")
								) : (
									<RelativeTime
										date={monitor.last_ping_at}
										locale={locale}
										now={now}
										timeZone={monitor.timezone}
									/>
								)}
							</StatCard.Value>
						</StatCard>
						<StatCard>
							<StatCard.Label>{t("stats.nextExpected.label")}</StatCard.Label>
							<StatCard.Value>
								{monitor.next_expected_at === null ? (
									"—"
								) : (
									<RelativeTime
										date={monitor.next_expected_at}
										locale={locale}
										now={now}
										timeZone={monitor.timezone}
									/>
								)}
							</StatCard.Value>
						</StatCard>
						<StatCard>
							<StatCard.Label>{t("stats.onTimeRate.label")}</StatCard.Label>
							<StatCard.Value>{onTimeRate === null ? "—" : `${onTimeRate}%`}</StatCard.Value>
						</StatCard>
						<StatCard>
							<StatCard.Label>{t("stats.totalPings.label")}</StatCard.Label>
							<StatCard.Value>{totalPings}</StatCard.Value>
						</StatCard>
					</StatCard.Group>

					<Section title={t("info.title")}>
						<PropertyList>
							<PropertyList.Item>
								<PropertyList.Label>{t("info.schedule")}</PropertyList.Label>
								<PropertyList.Value>
									<span mix={[vstack({ gap: 0.5 })]}>
										<span>
											{describeSchedule(monitor.cron_expression, {
												locale,
												t: intl.t,
											})}
										</span>
										<span mix={[fontSize("sm"), fg("neutral.muted")]}>
											{monitor.timezone}
											{" · "}
											{t("info.gracePeriodValue", {
												duration: formatDuration(monitor.grace_period_seconds * 1000, {
													locale,
												}),
											})}
										</span>
									</span>
								</PropertyList.Value>
							</PropertyList.Item>
							<PropertyList.Item>
								<PropertyList.Label>{t("info.expression")}</PropertyList.Label>
								<PropertyList.Value>
									<code mix={[font("mono"), fontSize("sm")]}>{monitor.cron_expression}</code>
								</PropertyList.Value>
							</PropertyList.Item>
							<PropertyList.Item>
								<PropertyList.Label>{t("info.alertOnLate")}</PropertyList.Label>
								<PropertyList.Value>
									{monitor.alert_on_late ? t("info.on") : t("info.off")}
								</PropertyList.Value>
							</PropertyList.Item>
							<PropertyList.Item>
								<PropertyList.Label>{t("info.monitoring")}</PropertyList.Label>
								<PropertyList.Value>
									{monitor.enabled_at === null ? t("info.paused") : t("info.active")}
								</PropertyList.Value>
							</PropertyList.Item>
						</PropertyList>
					</Section>

					<Section title={t("ping.title")}>
						<p mix={[m("0"), mbe("16px"), fontSize("0.8125rem"), fg("neutral.muted")]}>
							<Trans
								intl={intl}
								i18nKey="page.cronJobDetail.ping.description"
								components={{ code: <code /> }}
							/>
						</p>
						<IntlProvider intl={intl}>
							<Snippet
								label={t("ping.snippet.curl")}
								copyLabel={t("ping.snippet.copyCurl")}
								code={curlSnippet}
							/>
							<Snippet
								label={t("ping.snippet.crontab")}
								copyLabel={t("ping.snippet.copyCrontab")}
								code={crontabSnippet}
							/>
						</IntlProvider>
						<p mix={[m("0"), fontSize("0.8125rem"), fg("neutral.muted")]}>
							{t("ping.apiKey.text")}{" "}
							<Link href={routes.app.team.apiKeys.new.href({ team: team.slug })}>
								{t("ping.apiKey.cta")}
							</Link>
						</p>
					</Section>

					<Section title={t("uptimeHistory")}>
						<StatusStrip periods={periods} label={t("history.label")}>
							<StatusStrip.Caption>
								<StatusStrip.Start>{intl.t("statusPage.uptimeBar.daysAgo")}</StatusStrip.Start>
								{windowChecks.total === 0 ? null : (
									<StatusStrip.Summary>
										{formatUptime(uptimePercentage(windowChecks.successful, windowChecks.total))}
									</StatusStrip.Summary>
								)}
								<StatusStrip.End>{intl.t("statusPage.uptimeBar.today")}</StatusStrip.End>
							</StatusStrip.Caption>
						</StatusStrip>
					</Section>

					<Section title={t("pings.title")}>
						{pings.length === 0 ? (
							<Empty size="compact">
								<Empty.Description>{t("pings.empty")}</Empty.Description>
							</Empty>
						) : (
							<Table.Container>
								<Table aria-label={t("pings.label")}>
									<Table.Header>
										<Table.Row>
											<Table.Column>{t("pings.columns.time")}</Table.Column>
											<Table.Column>{t("pings.columns.status")}</Table.Column>
											<Table.Column>{t("pings.columns.sourceIp")}</Table.Column>
										</Table.Row>
									</Table.Header>
									<Table.Body>
										{pings.map((ping) => (
											<Table.Row key={ping.id}>
												<Table.DateCell
													date={ping.created_at}
													locale={locale}
													now={now}
													timeZone={monitor.timezone}
												/>
												<Table.StatusCell color={ping.was_on_time ? "success" : "warning"}>
													{ping.was_on_time ? t("pings.status.onTime") : t("pings.status.late")}
												</Table.StatusCell>
												<Table.Cell>
													<span mix={[font("mono")]}>{ping.source_ip ?? "—"}</span>
												</Table.Cell>
											</Table.Row>
										))}
									</Table.Body>
								</Table>
							</Table.Container>
						)}
					</Section>
				</div>

				{canDelete ? (
					<AlertDialog
						id={DELETE_DIALOG_ID}
						aria-labelledby={`${DELETE_DIALOG_ID}-title`}
						aria-describedby={`${DELETE_DIALOG_ID}-description`}
					>
						<AlertDialog.Header>
							<AlertDialog.Title id={`${DELETE_DIALOG_ID}-title`}>
								{intl.t("app.confirm.deleteCronJob.title", { name: monitor.name })}
							</AlertDialog.Title>
							<AlertDialog.Description id={`${DELETE_DIALOG_ID}-description`}>
								{intl.t("page.editCronJob.danger.delete.confirmDescription")}
							</AlertDialog.Description>
						</AlertDialog.Header>
						<form method="post" action={routes.actions.cronJob.delete.href({ team: team.slug })}>
							<input type="hidden" name="_method" value="DELETE" />
							<input type="hidden" name="monitor_id" value={monitor.id} />
							<AlertDialog.Footer>
								<AlertDialog.Cancel commandfor={DELETE_DIALOG_ID}>
									{intl.t("page.editCronJob.form.cancel")}
								</AlertDialog.Cancel>
								<Button type="submit" color="danger">
									{intl.t("app.confirm.deleteMonitor.action")}
								</Button>
							</AlertDialog.Footer>
						</form>
					</AlertDialog>
				) : null}
			</>
		);
	};
}
