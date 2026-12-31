/**
 * The team's DNS monitors: the search and status filters, one row per monitor with its last check,
 * and what to show when there is none yet or none matches. The filters are URL parameters read over
 * the monitors it is given, so a filtered list is a link someone can send.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { SemanticColor } from "@sdxc/ui/utils";
import type { Handle } from "remix/component";

import { GlobeIcon, PlusIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { flex, flexWrap, gap, items, vstack } from "@sdxc/u/layout";
import { fontSize } from "@sdxc/u/typography";
import { Badge, LinkButton, RelativeTime, StatusDot } from "@sdxc/ui";
import { clearFiltersHref, Empty, paramValues, Table } from "@sdxc/ui/app";

import type { SelectDnsMonitor } from "~/database/schema";

import { badgeVariant } from "~/resources/components/badge";
import ClippedText from "~/resources/components/clipped-text";
import RecordName from "~/resources/components/record-name";
import RegistrationBadge from "~/resources/components/registration-badge";
import { ListFilterBar } from "~/resources/views/shared/list-filter-bar";
import ListKeys from "~/resources/views/shared/list-keys";
import { hugWhenNarrow, wideOnly, wrapWhenNarrow } from "~/resources/views/shared/narrow-table";
import routes from "~/routes/web";

/** A monitor's status as the list filters it: its last sweep's outcome, or `pending` before any. */
export type DnsListStatus = "ok" | "changed" | "error" | "pending";

/** The status facet's values, from settled to unknown. */
export const STATUS_ORDER: readonly DnsListStatus[] = ["ok", "changed", "error", "pending"];

/** The dot color each status is drawn in, shared by the facet and the status column. */
const STATUS_COLOR: Record<DnsListStatus, SemanticColor> = {
	ok: "success",
	changed: "warning",
	error: "danger",
	pending: "neutral",
};

/** Every query parameter this list filters by, which "Clear filters" removes together. */
const FILTER_PARAMS = ["q", "status"];

/** Reads a monitor's filterable status, folding a never-checked monitor into `pending`. */
export function listStatus(monitor: SelectDnsMonitor): DnsListStatus {
	return STATUS_ORDER.find((status) => status === monitor.last_status) ?? "pending";
}

/**
 * Keeps the monitors matching the URL's filters: `q` matches the name or domain without
 * regard to case, and each `status` value widens the set, so an empty filter keeps them all.
 */
function filterMonitors(
	monitors: SelectDnsMonitor[],
	query: string,
	statuses: string[],
): SelectDnsMonitor[] {
	let needle = query.trim().toLowerCase();

	return monitors.filter((monitor) => {
		if (statuses.length > 0 && !statuses.includes(listStatus(monitor))) return false;
		if (needle === "") return true;
		return (
			monitor.name.toLowerCase().includes(needle) || monitor.domain.toLowerCase().includes(needle)
		);
	});
}

/** How many records a monitor tracks, and how many of those a deviation would alert on. */
export interface RecordCounts {
	total: number;
	watched: number;
}

export namespace DnsMonitorListView {
	export interface Props {
		/** Every DNS monitor of the team, in the order to list them. */
		monitors: SelectDnsMonitor[];
		/** The records of each monitor by its id; one that has none is absent. */
		counts: Map<string, RecordCounts>;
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
export default function DnsMonitorListView(handle: Handle<DnsMonitorListView.Props>) {
	return () => {
		let { monitors, counts, team, url, intl, locale, now } = handle.props;
		let newHref = routes.app.team.dnsMonitors.new.href({ team: team.slug });
		let query = url.searchParams.get("q") ?? "";
		let statuses = paramValues(url, "status");
		let visible = filterMonitors(monitors, query, statuses);
		let statusLabel = (status: DnsListStatus) =>
			status === "pending"
				? intl.t("page.dnsMonitors.table.notChecked")
				: intl.t(`page.dnsMonitorDetail.records.state.${status}`);

		return monitors.length === 0 ? (
			<Empty kind="first-run">
				<Empty.Icon>
					<GlobeIcon size={24} strokeWidth={1.5} />
				</Empty.Icon>
				<Empty.Title>{intl.t("page.dnsMonitors.empty.title")}</Empty.Title>
				<Empty.Description>{intl.t("page.dnsMonitors.empty.description")}</Empty.Description>
				<Empty.Action>
					<LinkButton href={newHref}>
						<PlusIcon size={20} strokeWidth={1.5} />
						{intl.t("page.dnsMonitors.empty.cta")}
					</LinkButton>
				</Empty.Action>
			</Empty>
		) : (
			<div mix={[vstack({ gap: 4, align: "stretch" })]}>
				<ListFilterBar
					id="dns-monitors-filters"
					url={url}
					locale={locale}
					search={{
						label: intl.t("page.dnsMonitors.filters.search"),
						placeholder: intl.t("page.dnsMonitors.filters.searchPlaceholder"),
					}}
					facets={[
						{
							name: "status",
							label: intl.t("page.dnsMonitors.filters.status"),
							options: STATUS_ORDER.map((status) => ({
								value: status,
								label: statusLabel(status),
								count: monitors.filter((monitor) => listStatus(monitor) === status).length,
								icon: <StatusDot color={STATUS_COLOR[status]} />,
							})),
						},
					]}
					toolbar={intl.t("page.dnsMonitors.filters.toolbar")}
					t={intl.t}
				/>

				{visible.length === 0 ? (
					<Empty kind="no-results">
						<Empty.Title>{intl.t("page.dnsMonitors.noResults.title")}</Empty.Title>
						<Empty.Description>
							{intl.t("page.dnsMonitors.noResults.description")}
						</Empty.Description>
						<Empty.Action>
							<LinkButton variant="outline" href={clearFiltersHref(url, FILTER_PARAMS)}>
								{intl.t("app.layout.filters.clear")}
							</LinkButton>
						</Empty.Action>
					</Empty>
				) : (
					<Table.Container>
						<ListKeys t={intl.t} filterBar="dns-monitors-filters" />
						<Table aria-label={intl.t("page.dnsMonitors.table.label")}>
							<Table.Header>
								<Table.Row>
									<Table.Column>{intl.t("page.dnsMonitors.table.columns.name")}</Table.Column>
									<Table.Column mix={[wideOnly()]}>
										{intl.t("page.dnsMonitors.table.columns.domain")}
									</Table.Column>
									<Table.Column mix={[hugWhenNarrow()]}>
										{intl.t("page.dnsMonitors.table.columns.status")}
									</Table.Column>
									<Table.Column mix={[wideOnly()]}>
										{intl.t("page.dnsMonitors.table.columns.records")}
									</Table.Column>
									<Table.Column mix={[wideOnly()]}>
										{intl.t("page.dnsMonitors.table.columns.registration")}
									</Table.Column>
									<Table.Column mix={[wideOnly()]}>
										{intl.t("page.dnsMonitors.table.columns.lastChecked")}
									</Table.Column>
									<Table.ActionsColumn label={intl.t("page.dnsMonitors.table.columns.actions")} />
								</Table.Row>
							</Table.Header>
							<Table.Body>
								{visible.map((monitor) => {
									let count = counts.get(monitor.id);

									return (
										<Table.Row key={monitor.id}>
											<Table.Cell mix={[wrapWhenNarrow()]}>
												<Table.RowLink
													href={routes.app.team.dnsMonitors.show.href({
														team: team.slug,
														monitorId: monitor.id,
													})}
												>
													<RecordName text={monitor.name} />
												</Table.RowLink>{" "}
												{!monitor.is_enabled && (
													<Badge {...badgeVariant("neutral")}>
														{intl.t("page.dnsMonitors.table.disabled")}
													</Badge>
												)}
											</Table.Cell>
											<Table.Cell mix={[wideOnly()]}>
												<code mix={[fontSize("sm"), fg("neutral.muted")]}>
													<ClippedText text={monitor.domain} />
												</code>
											</Table.Cell>
											<Table.StatusCell
												mix={[hugWhenNarrow()]}
												color={STATUS_COLOR[listStatus(monitor)]}
											>
												{statusLabel(listStatus(monitor))}
											</Table.StatusCell>
											<Table.Cell mix={[wideOnly()]}>
												{count === undefined
													? intl.t("page.dnsMonitors.table.noRecords")
													: intl.t("page.dnsMonitors.table.records", {
															enabled: count.watched,
															total: count.total,
														})}
											</Table.Cell>
											<Table.Cell mix={[wideOnly()]}>
												<div mix={[flex(), flexWrap(), items("center"), gap("8px")]}>
													<RegistrationBadge status={monitor.registration_status} intl={intl} />
													{monitor.registration_expires_at !== null && (
														<RelativeTime
															date={monitor.registration_expires_at}
															now={now}
															locale={locale}
															local
															mix={[fontSize("sm"), fg("neutral.muted")]}
														/>
													)}
												</div>
											</Table.Cell>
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
													href={routes.app.team.dnsMonitors.edit.href({
														team: team.slug,
														monitorId: monitor.id,
													})}
												>
													{intl.t("page.dnsMonitors.table.actions.edit")}
												</LinkButton>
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
