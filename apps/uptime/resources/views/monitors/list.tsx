/**
 * The team's HTTP monitors: the search and status filters, one row per monitor with its last check,
 * and what to show when there is none yet or none matches. The filters are URL parameters read over
 * the monitors it is given, so a filtered list is a link someone can send.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { MonitorIcon, PencilIcon, PlusIcon, TrashIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { hstack, vstack } from "@sdxc/u/layout";
import { font, fontSize } from "@sdxc/u/typography";
import { AlertDialog, Badge, Button, LinkButton } from "@sdxc/ui";
import { clearFiltersHref, Empty, paramValues, Table } from "@sdxc/ui/app";

import type { SelectMonitor } from "~/database/schema";

import { badgeVariant } from "~/resources/components/badge";
import ClippedText from "~/resources/components/clipped-text";
import RecordName from "~/resources/components/record-name";
import { ListFilterBar } from "~/resources/views/shared/list-filter-bar";
import ListKeys from "~/resources/views/shared/list-keys";
import { hugWhenNarrow, wideOnly, wrapWhenNarrow } from "~/resources/views/shared/narrow-table";
import routes from "~/routes/web";

/** The states a row can show, in the order the status facet lists them. */
export const MONITOR_STATUSES = ["down", "degraded", "up", "unknown"] as const;

/** A row's state: the cached last check outcome, or `unknown` for a monitor never checked. */
export type MonitorStatus = (typeof MONITOR_STATUSES)[number];

/** The dot each state draws in the status column; a never-checked monitor stays neutral. */
const STATUS_COLOR: Record<MonitorStatus, NonNullable<Table.StatusCellProps["color"]>> = {
	up: "success",
	degraded: "warning",
	down: "danger",
	unknown: "neutral",
};

/** The query parameter the search field writes. */
const SEARCH_PARAM = "q";

/** The query parameter the status facet writes, once per selected state. */
const STATUS_PARAM = "status";

/** Narrows the cached `last_status` column to a state the list draws. */
export function monitorStatus(monitor: SelectMonitor): MonitorStatus {
	let status = monitor.last_status;
	return status === "up" || status === "degraded" || status === "down" ? status : "unknown";
}

/**
 * Keeps the monitors whose name or URL contains `query` (case-insensitively) and whose state
 * is one of `statuses`; an empty query or status list keeps everything, so the unfiltered URL
 * shows the whole team.
 */
function filterMonitors(
	monitors: SelectMonitor[],
	query: string,
	statuses: string[],
): SelectMonitor[] {
	let needle = query.trim().toLowerCase();
	return monitors.filter((monitor) => {
		if (statuses.length > 0 && !statuses.includes(monitorStatus(monitor))) return false;
		if (needle === "") return true;
		return (
			monitor.name.toLowerCase().includes(needle) || monitor.url.toLowerCase().includes(needle)
		);
	});
}

export namespace MonitorListView {
	export interface Props {
		/** Every HTTP monitor of the team, in the order to list them. */
		monitors: SelectMonitor[];
		/** Whether the viewer may delete monitors, which adds the action and its dialog to each row. */
		canDelete: boolean;
		team: { slug: string };
		/** The address of the page, whose `q` and repeatable `status` filter the list. */
		url: URL;
		intl: I18n;
		locale: string;
		/** The moment the times read relative to; the reader's own clock when unset. */
		now?: number;
	}
}

/** Renders the list. The facet counts describe the whole team, whatever the filters leave. */
export default function MonitorListView(handle: Handle<MonitorListView.Props>) {
	return () => {
		let { monitors, canDelete, team, url, intl, locale, now } = handle.props;
		let t = intl.t;
		let newHref = routes.app.team.monitors.new.href({ team: team.slug });

		let query = url.searchParams.get(SEARCH_PARAM) ?? "";
		let statuses = paramValues(url, STATUS_PARAM);
		let rows = filterMonitors(monitors, query, statuses);

		return monitors.length === 0 ? (
			<Empty kind="first-run">
				<Empty.Icon>
					<MonitorIcon size={20} strokeWidth={1.5} />
				</Empty.Icon>
				<Empty.Title>{t("page.httpMonitors.empty.title")}</Empty.Title>
				<Empty.Description>{t("page.httpMonitors.empty.description")}</Empty.Description>
				<Empty.Action>
					<LinkButton href={newHref}>
						<PlusIcon size={16} strokeWidth={1.5} />
						{t("page.httpMonitors.empty.cta")}
					</LinkButton>
				</Empty.Action>
			</Empty>
		) : (
			<div mix={[vstack({ gap: 4, align: "stretch" })]}>
				<ListFilterBar
					id="http-monitors"
					url={url}
					collapse
					locale={locale}
					search={{
						name: SEARCH_PARAM,
						label: t("page.httpMonitorsList.filters.search.label"),
						placeholder: t("page.httpMonitorsList.filters.search.placeholder"),
					}}
					facets={[
						{
							name: STATUS_PARAM,
							label: t("page.httpMonitorsList.filters.status"),
							options: MONITOR_STATUSES.map((status) => ({
								value: status,
								label: t(`page.httpMonitors.table.status.${status}`),
								count: monitors.filter((monitor) => monitorStatus(monitor) === status).length,
							})),
						},
					]}
					toolbar={t("page.httpMonitorsList.filters.toolbar")}
					t={intl.t}
				/>

				{rows.length === 0 ? (
					<Empty kind="no-results">
						<Empty.Title>{t("page.httpMonitorsList.noResults.title")}</Empty.Title>
						<Empty.Description>
							{t("page.httpMonitorsList.noResults.description")}
							{query.trim() === "" ? null : (
								<>
									{" "}
									<Empty.Query>{query.trim()}</Empty.Query>
								</>
							)}
						</Empty.Description>
						<Empty.Action>
							<LinkButton
								href={clearFiltersHref(url, [SEARCH_PARAM, STATUS_PARAM])}
								variant="outline"
								color="neutral"
							>
								{intl.t("app.layout.filters.clear")}
							</LinkButton>
						</Empty.Action>
					</Empty>
				) : (
					<Table.Container>
						<ListKeys t={intl.t} filterBar="http-monitors" />
						<Table aria-label={t("page.httpMonitors.table.label")}>
							<Table.Header>
								<Table.Row>
									<Table.Column>{t("page.httpMonitors.table.columns.name")}</Table.Column>
									<Table.Column mix={[wideOnly()]}>
										{t("page.httpMonitors.table.columns.url")}
									</Table.Column>
									<Table.Column mix={[hugWhenNarrow()]}>
										{t("page.httpMonitors.table.columns.status")}
									</Table.Column>
									<Table.Column numeric mix={[wideOnly()]}>
										{t("page.httpMonitors.table.columns.responseTime")}
									</Table.Column>
									<Table.Column mix={[wideOnly()]}>
										{t("page.httpMonitors.table.columns.lastChecked")}
									</Table.Column>
									<Table.ActionsColumn label={t("page.httpMonitors.table.columns.actions")} />
								</Table.Row>
							</Table.Header>
							<Table.Body>
								{rows.map((monitor) => {
									let status = monitorStatus(monitor);
									let deleteDialogId = `delete-monitor-${monitor.id}`;
									let titleId = `${deleteDialogId}-title`;
									let descriptionId = `${deleteDialogId}-description`;

									return (
										<Table.Row key={monitor.id}>
											<Table.Cell>
												<span mix={[hstack({ gap: 2, align: "center" }), wrapWhenNarrow()]}>
													<Table.RowLink
														href={routes.app.team.monitors.show.href({
															team: team.slug,
															monitorId: monitor.id,
														})}
													>
														<RecordName text={monitor.name} />
													</Table.RowLink>
													{monitor.enabled_at === null && (
														<Badge {...badgeVariant("neutral")}>
															{t("page.httpMonitors.table.disabled")}
														</Badge>
													)}
												</span>
											</Table.Cell>
											<Table.Cell mix={[wideOnly()]}>
												<code mix={[font("mono"), fontSize("xs"), fg("neutral.muted")]}>
													<ClippedText text={monitor.url} />
												</code>
											</Table.Cell>
											<Table.StatusCell mix={[hugWhenNarrow()]} color={STATUS_COLOR[status]}>
												{t(`page.httpMonitors.table.status.${status}`)}
											</Table.StatusCell>
											<Table.NumberCell
												mix={[wideOnly()]}
												value={monitor.last_response_time_ms}
												locale={locale}
												format={{
													style: "unit",
													unit: "millisecond",
													unitDisplay: "narrow",
												}}
											/>
											{monitor.last_checked_at === null ? (
												<Table.Cell mix={[fg("neutral.muted"), wideOnly()]}>
													{t("page.httpMonitors.table.neverChecked")}
												</Table.Cell>
											) : (
												<Table.DateCell
													mix={[wideOnly()]}
													date={monitor.last_checked_at}
													locale={locale}
													now={now}
													local
												/>
											)}
											<Table.Actions>
												<LinkButton
													href={routes.app.team.monitors.edit.href({
														team: team.slug,
														monitorId: monitor.id,
													})}
													size="sm"
													variant="ghost"
													color="neutral"
												>
													<PencilIcon size={16} strokeWidth={1.5} />
													{t("page.httpMonitors.table.actions.edit")}
												</LinkButton>
												{canDelete ? (
													<>
														<Button
															type="button"
															size="sm"
															variant="ghost"
															color="danger"
															commandfor={deleteDialogId}
															command="show-modal"
														>
															<TrashIcon size={16} strokeWidth={1.5} />
															{t("page.httpMonitors.table.actions.delete")}
														</Button>
														<AlertDialog
															id={deleteDialogId}
															aria-labelledby={titleId}
															aria-describedby={descriptionId}
														>
															<AlertDialog.Header>
																<AlertDialog.Title id={titleId}>
																	{t("app.confirm.deleteMonitor.title", {
																		name: monitor.name,
																	})}
																</AlertDialog.Title>
																<AlertDialog.Description id={descriptionId}>
																	{t("page.httpMonitors.table.confirmation.deleteDescription")}
																</AlertDialog.Description>
															</AlertDialog.Header>
															<form
																method="post"
																action={routes.actions.monitor.http.delete.href({
																	team: team.slug,
																})}
															>
																<input type="hidden" name="_method" value="DELETE" />
																<input type="hidden" name="monitor_id" value={monitor.id} />
																<AlertDialog.Footer>
																	<AlertDialog.Cancel type="button" commandfor={deleteDialogId}>
																		{t("page.editMonitor.form.cancel")}
																	</AlertDialog.Cancel>
																	<Button type="submit" color="danger">
																		{t("app.confirm.deleteMonitor.action")}
																	</Button>
																</AlertDialog.Footer>
															</form>
														</AlertDialog>
													</>
												) : null}
											</Table.Actions>
										</Table.Row>
									);
								})}
							</Table.Body>
						</Table>
					</Table.Container>
				)}
			</div>
		);
	};
}
