/**
 * The team's TCP monitors: the search and status filters, one row per monitor with its last check,
 * and what to show when there is none yet or none matches. The filters are URL parameters read over
 * the monitors it is given, so a filtered list is a link someone can send.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { SemanticColor } from "@sdxc/ui/utils";
import type { Handle } from "remix/component";

import { NetworkIcon, PlusIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { fontSize } from "@sdxc/u/typography";
import { Badge, LinkButton, StatusDot } from "@sdxc/ui";
import { clearFiltersHref, Empty, paramValues, Table } from "@sdxc/ui/app";

import type { SelectTcpMonitor } from "~/database/schema";

import { badgeVariant } from "~/resources/components/badge";
import ClippedText from "~/resources/components/clipped-text";
import RecordName from "~/resources/components/record-name";
import { ListFilterBar } from "~/resources/views/shared/list-filter-bar";
import ListKeys from "~/resources/views/shared/list-keys";
import { hugWhenNarrow, wideOnly, wrapWhenNarrow } from "~/resources/views/shared/narrow-table";
import routes from "~/routes/web";

/** A monitor's status as the list filters it: its last outcome, or `pending` before any check. */
export type TcpListStatus = "up" | "timeout" | "down" | "pending";

/** The status facet's values, worst outcome last so the facet reads as an escalation. */
export const STATUS_ORDER: readonly TcpListStatus[] = ["up", "timeout", "down", "pending"];

/** The dot color each status is drawn in, shared by the facet and the status column. */
const STATUS_COLOR: Record<TcpListStatus, SemanticColor> = {
	up: "success",
	timeout: "warning",
	down: "danger",
	pending: "neutral",
};

/** Every query parameter this list filters by, which "Clear filters" removes together. */
const FILTER_PARAMS = ["q", "status"];

/** Reads a monitor's filterable status, folding a never-checked monitor into `pending`. */
export function listStatus(monitor: SelectTcpMonitor): TcpListStatus {
	return STATUS_ORDER.find((status) => status === monitor.last_status) ?? "pending";
}

/**
 * Keeps the monitors matching the URL's filters: `q` matches the name or host without regard
 * to case, and each `status` value widens the set, so an empty filter keeps every monitor.
 */
function filterMonitors(
	monitors: SelectTcpMonitor[],
	query: string,
	statuses: string[],
): SelectTcpMonitor[] {
	let needle = query.trim().toLowerCase();

	return monitors.filter((monitor) => {
		if (statuses.length > 0 && !statuses.includes(listStatus(monitor))) return false;
		if (needle === "") return true;
		return (
			monitor.name.toLowerCase().includes(needle) || monitor.host.toLowerCase().includes(needle)
		);
	});
}

export namespace TcpMonitorListView {
	export interface Props {
		/** Every TCP monitor of the team, in the order to list them. */
		monitors: SelectTcpMonitor[];
		team: { slug: string };
		/** The address of the page, whose `q` and repeatable `status` filter the list. */
		url: URL;
		intl: I18n;
		locale: string;
		/** The moment the times read relative to; the clock when unset. */
		now?: number;
	}
}

/** Renders the list. The facet counts describe the whole team, whatever the filters leave. */
export default function TcpMonitorListView(handle: Handle<TcpMonitorListView.Props>) {
	return () => {
		let { monitors, team, url, intl, locale, now } = handle.props;
		let newHref = routes.app.team.tcpMonitors.new.href({ team: team.slug });
		let query = url.searchParams.get("q") ?? "";
		let statuses = paramValues(url, "status");
		let visible = filterMonitors(monitors, query, statuses);
		let statusLabel = (status: TcpListStatus) => intl.t(`page.tcpMonitors.table.status.${status}`);

		return monitors.length === 0 ? (
			<Empty kind="first-run">
				<Empty.Icon>
					<NetworkIcon size={24} strokeWidth={1.5} />
				</Empty.Icon>
				<Empty.Title>{intl.t("page.tcpMonitors.empty.title")}</Empty.Title>
				<Empty.Description>{intl.t("page.tcpMonitors.empty.description")}</Empty.Description>
				<Empty.Action>
					<LinkButton href={newHref}>
						<PlusIcon size={20} strokeWidth={1.5} />
						{intl.t("page.tcpMonitors.empty.cta")}
					</LinkButton>
				</Empty.Action>
			</Empty>
		) : (
			<div mix={[vstack({ gap: 4, align: "stretch" })]}>
				<ListFilterBar
					id="tcp-monitors-filters"
					url={url}
					locale={locale}
					search={{
						label: intl.t("page.tcpMonitors.filters.search"),
						placeholder: intl.t("page.tcpMonitors.filters.searchPlaceholder"),
					}}
					facets={[
						{
							name: "status",
							label: intl.t("page.tcpMonitors.filters.status"),
							options: STATUS_ORDER.map((status) => ({
								value: status,
								label: statusLabel(status),
								count: monitors.filter((monitor) => listStatus(monitor) === status).length,
								icon: <StatusDot color={STATUS_COLOR[status]} />,
							})),
						},
					]}
					toolbar={intl.t("page.tcpMonitors.filters.toolbar")}
					t={intl.t}
				/>

				{visible.length === 0 ? (
					<Empty kind="no-results">
						<Empty.Title>{intl.t("page.tcpMonitors.noResults.title")}</Empty.Title>
						<Empty.Description>
							{intl.t("page.tcpMonitors.noResults.description")}
						</Empty.Description>
						<Empty.Action>
							<LinkButton variant="outline" href={clearFiltersHref(url, FILTER_PARAMS)}>
								{intl.t("app.layout.filters.clear")}
							</LinkButton>
						</Empty.Action>
					</Empty>
				) : (
					<Table.Container>
						<ListKeys t={intl.t} filterBar="tcp-monitors-filters" />
						<Table aria-label={intl.t("page.tcpMonitors.table.label")}>
							<Table.Header>
								<Table.Row>
									<Table.Column>{intl.t("page.tcpMonitors.table.columns.name")}</Table.Column>
									<Table.Column mix={[wideOnly()]}>
										{intl.t("page.tcpMonitors.table.columns.endpoint")}
									</Table.Column>
									<Table.Column mix={[hugWhenNarrow()]}>
										{intl.t("page.tcpMonitors.table.columns.status")}
									</Table.Column>
									<Table.Column numeric mix={[wideOnly()]}>
										{intl.t("page.tcpMonitors.table.columns.responseTime")}
									</Table.Column>
									<Table.Column mix={[wideOnly()]}>
										{intl.t("page.tcpMonitors.table.columns.lastChecked")}
									</Table.Column>
									<Table.ActionsColumn label={intl.t("page.tcpMonitors.table.columns.actions")} />
								</Table.Row>
							</Table.Header>
							<Table.Body>
								{visible.map((monitor) => (
									<Table.Row key={monitor.id}>
										<Table.Cell mix={[wrapWhenNarrow()]}>
											<Table.RowLink
												href={routes.app.team.tcpMonitors.show.href({
													team: team.slug,
													monitorId: monitor.id,
												})}
											>
												<RecordName text={monitor.name} />
											</Table.RowLink>{" "}
											{!monitor.is_enabled && (
												<Badge {...badgeVariant("neutral")}>
													{intl.t("page.tcpMonitors.table.status.disabled")}
												</Badge>
											)}
										</Table.Cell>
										<Table.Cell mix={[wideOnly()]}>
											<code mix={[fontSize("sm"), fg("neutral.muted")]}>
												<ClippedText text={`${monitor.host}:${monitor.port}`} />
											</code>
										</Table.Cell>
										<Table.StatusCell
											mix={[hugWhenNarrow()]}
											color={STATUS_COLOR[listStatus(monitor)]}
										>
											{statusLabel(listStatus(monitor))}
										</Table.StatusCell>
										<Table.NumberCell
											mix={[wideOnly()]}
											value={monitor.last_response_time_ms}
											locale={locale}
											format={{ style: "unit", unit: "millisecond", unitDisplay: "short" }}
										/>
										<Table.DateCell
											mix={[wideOnly()]}
											date={monitor.last_checked_at}
											now={now}
											locale={locale}
											local
										/>
										<Table.Actions>
											<LinkButton
												variant="ghost"
												size="sm"
												href={routes.app.team.tcpMonitors.edit.href({
													team: team.slug,
													monitorId: monitor.id,
												})}
											>
												{intl.t("page.tcpMonitors.table.actions.edit")}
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
