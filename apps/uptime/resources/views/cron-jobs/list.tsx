/**
 * The team's cron jobs: the search and status filters, one row per job, and what to show when there
 * is none yet or none matches. The filters are URL parameters read over the jobs it is given, so a
 * filtered list is a link someone can send.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { PencilIcon, PlusIcon } from "@sdxc/icons";
import { vstack } from "@sdxc/u/layout";
import { Badge, LinkButton } from "@sdxc/ui";
import { Empty, Table } from "@sdxc/ui/app";

import type { SelectCronJobMonitor } from "~/database/schema";

import { describeSchedule } from "~/app/services/cron-text";
import { withPrefix } from "~/app/services/prefixed-translate";
import { badgeVariant } from "~/resources/components/badge";
import RecordName from "~/resources/components/record-name";
import { ListFilterBar } from "~/resources/views/shared/list-filter-bar";
import ListKeys from "~/resources/views/shared/list-keys";
import { hugWhenNarrow, wideOnly, wrapWhenNarrow } from "~/resources/views/shared/narrow-table";
import routes from "~/routes/web";

/** Every status a cron job reports, in the order the status facet offers them. */
const CRON_JOB_STATUSES = ["missed", "late", "healthy", "new"] as const;

/** The dot colour of each status: a missed run is the outage, a late one the warning. */
const STATUS_COLOR: Record<string, NonNullable<Table.StatusCellProps["color"]>> = {
	healthy: "success",
	late: "warning",
	missed: "danger",
	new: "neutral",
};

export namespace CronJobListView {
	export interface Props {
		/** Every job of the team, in the order to list them. */
		monitors: SelectCronJobMonitor[];
		team: { slug: string };
		/** The address of the page, whose `q` and repeatable `status` filter the list. */
		url: URL;
		intl: I18n;
		locale: string;
		/** The moment the times read relative to; the reader's own clock when unset. */
		now?: number;
	}
}

/** Renders the list. Each status counts the jobs the search leaves, so a count says how many rows it would add. */
export default function CronJobListView(handle: Handle<CronJobListView.Props>) {
	return () => {
		let { monitors, team, url, intl, locale, now } = handle.props;
		let t = withPrefix(intl.t, "page.cronJobs");
		let newHref = routes.app.team.cronJobs.new.href({ team: team.slug });

		let query = (url.searchParams.get("q") ?? "").trim();
		let statuses = url.searchParams.getAll("status");
		let searched = monitors.filter((monitor) =>
			monitor.name.toLowerCase().includes(query.toLowerCase()),
		);
		let rows = searched.filter(
			(monitor) => statuses.length === 0 || statuses.includes(monitor.status),
		);

		let listHref = routes.app.team.cronJobs.index.href({ team: team.slug });

		return monitors.length === 0 ? (
			<Empty kind="first-run">
				<Empty.Title>{t("empty.title")}</Empty.Title>
				<Empty.Description>{t("empty.description")}</Empty.Description>
				<Empty.Action>
					<LinkButton href={newHref}>
						<PlusIcon size={16} strokeWidth={1.5} />
						{t("empty.cta")}
					</LinkButton>
				</Empty.Action>
			</Empty>
		) : (
			<div mix={[vstack({ gap: 4, align: "stretch" })]}>
				<ListFilterBar
					id="cron-jobs"
					url={url}
					locale={locale}
					collapse
					search={{
						label: t("filters.search.label"),
						placeholder: t("filters.search.placeholder"),
					}}
					facets={[
						{
							name: "status",
							label: t("filters.status"),
							options: CRON_JOB_STATUSES.map((status) => ({
								value: status,
								label: t(`table.status.${status}`),
								count: searched.filter((monitor) => monitor.status === status).length,
							})),
						},
					]}
					toolbar={t("filters.toolbar")}
					t={intl.t}
				/>

				{rows.length === 0 ? (
					<Empty kind="no-results">
						<Empty.Title>{t("noResults.title")}</Empty.Title>
						<Empty.Description>{t("noResults.description")}</Empty.Description>
						<Empty.Action>
							<LinkButton href={listHref} variant="outline">
								{intl.t("app.layout.filters.clear")}
							</LinkButton>
						</Empty.Action>
					</Empty>
				) : (
					<Table.Container>
						<ListKeys t={intl.t} filterBar="cron-jobs" />
						<Table aria-label={t("table.label")}>
							<Table.Header>
								<Table.Row>
									<Table.Column>{t("table.columns.name")}</Table.Column>
									<Table.Column mix={[hugWhenNarrow()]}>{t("table.columns.status")}</Table.Column>
									<Table.Column mix={[wideOnly()]}>{t("table.columns.schedule")}</Table.Column>
									<Table.Column mix={[wideOnly()]}>{t("table.columns.lastPing")}</Table.Column>
									<Table.Column mix={[wideOnly()]}>{t("table.columns.nextExpected")}</Table.Column>
									<Table.ActionsColumn label={t("table.columns.actions")} />
								</Table.Row>
							</Table.Header>
							<Table.Body>
								{rows.map((monitor) => (
									<Table.Row key={monitor.id}>
										<Table.Cell mix={[wrapWhenNarrow()]}>
											<Table.RowLink
												href={routes.app.team.cronJobs.show.href({
													team: team.slug,
													monitorId: monitor.id,
												})}
											>
												<RecordName text={monitor.name} />
											</Table.RowLink>{" "}
											{monitor.enabled_at === null && (
												<Badge {...badgeVariant("neutral")}>{t("table.disabled")}</Badge>
											)}
										</Table.Cell>
										<Table.StatusCell
											mix={[hugWhenNarrow()]}
											color={STATUS_COLOR[monitor.status] ?? "neutral"}
										>
											{t(`table.status.${monitor.status}`)}
										</Table.StatusCell>
										<Table.Cell mix={[wideOnly()]}>
											{describeSchedule(monitor.cron_expression, {
												locale,
												t: intl.t,
											})}
										</Table.Cell>
										<Table.DateCell
											mix={[wideOnly()]}
											date={monitor.last_ping_at}
											locale={locale}
											now={now}
											timeZone={monitor.timezone}
											local
										/>
										<Table.DateCell
											mix={[wideOnly()]}
											date={monitor.enabled_at === null ? null : monitor.next_expected_at}
											locale={locale}
											now={now}
											timeZone={monitor.timezone}
											local
										/>
										<Table.Actions>
											<LinkButton
												href={routes.app.team.cronJobs.edit.href({
													team: team.slug,
													monitorId: monitor.id,
												})}
												variant="ghost"
												color="neutral"
												size="sm"
												aria-label={t("table.actions.editNamed", { name: monitor.name })}
											>
												<PencilIcon size={16} strokeWidth={1.5} aria-hidden="true" />
												{t("table.actions.edit")}
											</LinkButton>
										</Table.Actions>
									</Table.Row>
								))}
							</Table.Body>
						</Table>
					</Table.Container>
				)}
			</div>
		);
	};
}
