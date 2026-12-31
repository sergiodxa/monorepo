/**
 * The team's flow monitors: the search and status filters, one row per monitor with what its last run
 * concluded, and what to show when there is none yet or none matches. The filters are URL parameters
 * read over the monitors it is given, so a filtered list is a link someone can send.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { EyeIcon, PencilIcon, PlusIcon, TrashIcon } from "@sdxc/icons";
import { vstack } from "@sdxc/u/layout";
import { AlertDialog, Badge, Button, LinkButton, Menu } from "@sdxc/ui";
import { Empty, Table } from "@sdxc/ui/app";

import type { SelectFlowMonitor } from "~/database/schema";

import { withPrefix } from "~/app/services/prefixed-translate";
import { badgeVariant } from "~/resources/components/badge";
import RecordName from "~/resources/components/record-name";
import RowMenu from "~/resources/components/row-menu";
import { flowIntervalLabel } from "~/resources/views/flow-monitors/interval-label";
import { ListFilterBar } from "~/resources/views/shared/list-filter-bar";
import ListKeys from "~/resources/views/shared/list-keys";
import { hugWhenNarrow, wideOnly, wrapWhenNarrow } from "~/resources/views/shared/narrow-table";
import routes from "~/routes/web";

/** A last run's status, `pending` standing for a monitor that has not run yet. */
export type RunStatus = "up" | "down" | "error" | "pending";

/** Every status the facet offers, failures first since those are what someone filters for. */
const RUN_STATUSES: readonly RunStatus[] = ["down", "error", "up", "pending"];

/**
 * `error` is neutral and not `danger`: it means this app could not find out — an unparseable
 * spec, a host no verified domain covers — and colouring it as an outage would put our own
 * misconfiguration in a customer's incident history.
 */
const STATUS_COLOR: Record<RunStatus, NonNullable<Table.StatusCellProps["color"]>> = {
	up: "success",
	down: "danger",
	error: "neutral",
	pending: "neutral",
};

export namespace FlowMonitorListView {
	export interface Props {
		/** Every flow monitor of the team, in the order to list them. */
		monitors: SelectFlowMonitor[];
		/** Whether the viewer may delete monitors, which adds it to each row's menu. */
		canDelete: boolean;
		team: { slug: string };
		/** The address of the page, whose `q` and repeatable `status` filter the list. */
		url: URL;
		intl: I18n;
		locale: string;
		/** The moment the times read relative to; the clock when unset. */
		now?: number;
	}
}

/** Renders the list. The facet counts describe the whole team, whatever the status filter leaves. */
export default function FlowMonitorListView(handle: Handle<FlowMonitorListView.Props>) {
	return () => {
		let { monitors, canDelete, team, url, intl, locale, now } = handle.props;
		let t = withPrefix(intl.t, "page.flowMonitors");
		let newHref = routes.app.team.flowMonitors.new.href({ team: team.slug });
		let query = (url.searchParams.get("q") ?? "").trim();
		let statuses = url.searchParams.getAll("status");
		let searched = monitors.filter((monitor) =>
			monitor.name.toLowerCase().includes(query.toLowerCase()),
		);
		let rows = searched.filter(
			(monitor) => statuses.length === 0 || statuses.includes(monitor.last_status ?? "pending"),
		);

		let listHref = routes.app.team.flowMonitors.index.href({ team: team.slug });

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
					id="flow-monitors"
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
							options: RUN_STATUSES.map((status) => ({
								value: status,
								label: t(`table.status.${status}`),
								count: searched.filter((monitor) => (monitor.last_status ?? "pending") === status)
									.length,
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
						<ListKeys t={intl.t} filterBar="flow-monitors" />
						<Table aria-label={t("table.label")}>
							<Table.Header>
								<Table.Row>
									<Table.Column>{t("table.columns.name")}</Table.Column>
									<Table.Column mix={[hugWhenNarrow()]}>{t("table.columns.status")}</Table.Column>
									<Table.Column mix={[wideOnly()]}>{t("table.columns.interval")}</Table.Column>
									<Table.Column mix={[wideOnly()]}>{t("table.columns.lastChecked")}</Table.Column>
									<Table.ActionsColumn label={t("table.columns.actions")} />
								</Table.Row>
							</Table.Header>
							<Table.Body>
								{rows.map((monitor) => {
									let status: RunStatus = monitor.last_status ?? "pending";
									let showHref = routes.app.team.flowMonitors.show.href({
										team: team.slug,
										monitorId: monitor.id,
									});
									let deleteDialogId = `delete-flow-monitor-${monitor.id}`;
									let titleId = `${deleteDialogId}-title`;
									let descriptionId = `${deleteDialogId}-description`;
									let menuId = `row-menu-${deleteDialogId}`;

									return (
										<Table.Row key={monitor.id}>
											<Table.Cell mix={[wrapWhenNarrow()]}>
												<Table.RowLink href={showHref}>
													<RecordName text={monitor.name} />
												</Table.RowLink>{" "}
												{!monitor.is_enabled && (
													<Badge {...badgeVariant("neutral")}>{t("table.status.disabled")}</Badge>
												)}
											</Table.Cell>
											<Table.StatusCell mix={[hugWhenNarrow()]} color={STATUS_COLOR[status]}>
												{t(`table.status.${status}`)}
											</Table.StatusCell>
											<Table.Cell mix={[wideOnly()]}>
												{flowIntervalLabel(intl.t, locale, monitor.interval_seconds)}
											</Table.Cell>
											<Table.DateCell
												mix={[wideOnly()]}
												date={monitor.last_checked_at}
												locale={locale}
												now={now}
												local
											/>
											<Table.Actions>
												<RowMenu id={menuId} label={t("table.actions.menu")}>
													<Menu.Item href={showHref}>
														<EyeIcon size={16} strokeWidth={1.5} />
														{t("table.actions.view")}
													</Menu.Item>
													<Menu.Item
														href={routes.app.team.flowMonitors.edit.href({
															team: team.slug,
															monitorId: monitor.id,
														})}
													>
														<PencilIcon size={16} strokeWidth={1.5} />
														{t("table.actions.edit")}
													</Menu.Item>
													{canDelete ? (
														<>
															<Menu.Separator />
															<Menu.Item danger commandfor={deleteDialogId} command="show-modal">
																<TrashIcon size={16} strokeWidth={1.5} />
																{t("table.actions.delete")}
															</Menu.Item>
														</>
													) : null}
												</RowMenu>

												{canDelete ? (
													<AlertDialog
														id={deleteDialogId}
														aria-labelledby={titleId}
														aria-describedby={descriptionId}
													>
														<AlertDialog.Header>
															<AlertDialog.Title id={titleId}>
																{intl.t("app.confirm.deleteFlowMonitor.title", {
																	name: monitor.name,
																})}
															</AlertDialog.Title>
															<AlertDialog.Description id={descriptionId}>
																{intl.t("page.editFlowMonitor.danger.description")}
															</AlertDialog.Description>
														</AlertDialog.Header>
														<form
															method="post"
															action={routes.actions.monitor.flow.delete.href({
																team: team.slug,
															})}
														>
															<input type="hidden" name="_method" value="DELETE" />
															<input type="hidden" name="monitor_id" value={monitor.id} />
															<AlertDialog.Footer>
																<AlertDialog.Cancel type="button" commandfor={deleteDialogId}>
																	{intl.t("page.editFlowMonitor.form.cancel")}
																</AlertDialog.Cancel>
																<Button type="submit" color="danger">
																	{intl.t("app.confirm.deleteFlowMonitor.action")}
																</Button>
															</AlertDialog.Footer>
														</form>
													</AlertDialog>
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
