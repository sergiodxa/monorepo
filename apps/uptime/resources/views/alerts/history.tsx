/**
 * The team's latest notices as an incident log: when each one went out, what happened to which monitor,
 * the alert behind it, and whether it arrived. The event and delivery filters are URL parameters, so a
 * filtered log is a link someone can send.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n, Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { BellIcon, RotateCcwClockIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { is, m, maxIs } from "@sdxc/u/size";
import { fontSize, overflowWrap, whiteSpace } from "@sdxc/u/typography";
import { Badge, LinkButton } from "@sdxc/ui";
import { clearFiltersHref, Empty, paramValues, Table } from "@sdxc/ui/app";

import type { SelectAlert, SelectAlertEvent } from "~/database/schema";
import type { BadgeTone } from "~/resources/components/badge";

import { badgeVariant } from "~/resources/components/badge";
import ClippedText from "~/resources/components/clipped-text";
import { ListFilterBar } from "~/resources/views/shared/list-filter-bar";
import ListKeys from "~/resources/views/shared/list-keys";
import routes from "~/routes/web";

export const HISTORY_LIMIT = 100;

/** The URL parameters the facets own, which "Clear filters" removes together. */
const FILTER_PARAMS = ["event", "status"];

/** Event types in the order an incident runs, which the event facet lists them in. */
const EVENT_TYPES = ["down", "degraded", "up"] as const;

/** Delivery outcomes the status facet offers; every `skipped_*` reason files under `skipped`. */
const DELIVERY_STATUSES = ["sent", "failed", "pending", "skipped"] as const;

/**
 * Only the two settled outcomes carry a tone: `pending` and every suppression reason
 * (`skipped_cooldown`, `skipped_cap`, and whichever `skipped_*` comes next) take the
 * neutral default, so adding one needs no edit here.
 */
const STATUS_BADGE_TONE: Record<string, BadgeTone> = {
	sent: "up",
	failed: "down",
};

/** The status dot's role per event type; an event type added later reads as neutral. */
const EVENT_COLOR: Record<string, "danger" | "warning" | "success"> = {
	down: "danger",
	degraded: "warning",
	up: "success",
};

/**
 * The translated label for an alert event's status. Every status the database accepts has
 * copy, so a status added to the schema fails to compile until the locales name it.
 */
function statusLabel(t: Translate, status: SelectAlertEvent["status"]): string {
	return t(`page.alertHistory.table.status.${status}`);
}

/** The facet value a stored delivery status files under, folding every suppression into `skipped`. */
function statusFacet(status: string): string {
	return status.startsWith("skipped") ? "skipped" : status;
}

export namespace AlertHistoryView {
	export interface Props {
		/** Every alert of the team, which name the one behind each notice. */
		alerts: SelectAlert[];
		/** The latest notices, newest first. */
		events: SelectAlertEvent[];
		team: { slug: string };
		/** The address of the page, whose repeatable `event` and `status` filter the log. */
		url: URL;
		intl: I18n;
		locale: string;
		/** The moment the times read relative to; the clock when unset. */
		now?: number;
	}
}

/** Renders the log. The counts beside each filter describe the notices it is given. */
export default function AlertHistoryView(handle: Handle<AlertHistoryView.Props>) {
	return () => {
		let { alerts, events, team, url, intl, locale, now } = handle.props;
		let { t } = intl;
		let alertsById = new Map(alerts.map((alert) => [alert.id, alert]));
		let eventFilter = paramValues(url, "event");
		let statusFilter = paramValues(url, "status");

		/**
		 * The facets narrow the rows already loaded, so the counts beside each option describe
		 * the same latest {@link HISTORY_LIMIT} deliveries the table draws from.
		 */
		let shown = events.filter(
			(event) =>
				(eventFilter.length === 0 || eventFilter.includes(event.event_type)) &&
				(statusFilter.length === 0 || statusFilter.includes(statusFacet(event.status))),
		);

		return events.length === 0 ? (
			<Empty kind="first-run">
				<Empty.Icon>
					<RotateCcwClockIcon size={24} strokeWidth={1.5} />
				</Empty.Icon>
				<Empty.Title>{t("page.alertHistory.empty.title")}</Empty.Title>
				<Empty.Description>{t("page.alertHistory.empty.description")}</Empty.Description>
				<Empty.Action>
					<LinkButton href={routes.app.team.alerts.index.href({ team: team.slug })}>
						<BellIcon size={16} strokeWidth={1.5} />
						{t("page.alertHistory.empty.cta")}
					</LinkButton>
				</Empty.Action>
			</Empty>
		) : (
			<div mix={[vstack({ gap: 4 })]}>
				<ListFilterBar
					id="alert-history"
					url={url}
					locale={locale}
					collapse
					facets={[
						{
							name: "event",
							label: t("page.alertHistory.filters.event"),
							options: EVENT_TYPES.map((type) => ({
								value: type,
								label: t(`page.alertHistory.table.eventType.${type}`),
								count: events.filter((event) => event.event_type === type).length,
							})),
						},
						{
							name: "status",
							label: t("page.alertHistory.filters.status"),
							options: DELIVERY_STATUSES.map((status) => ({
								value: status,
								label: t(`page.alertHistory.table.status.${status}`),
								count: events.filter((event) => statusFacet(event.status) === status).length,
							})),
						},
					]}
					toolbar={t("page.alertHistory.filters.toolbar")}
					t={intl.t}
				/>

				{shown.length === 0 ? (
					<Empty kind="no-results" size="compact">
						<Empty.Title>{t("page.alertHistory.noResults.title")}</Empty.Title>
						<Empty.Description>{t("page.alertHistory.noResults.description")}</Empty.Description>
						<Empty.Action>
							<LinkButton
								href={clearFiltersHref(url, FILTER_PARAMS)}
								variant="outline"
								color="neutral"
							>
								{intl.t("app.layout.filters.clear")}
							</LinkButton>
						</Empty.Action>
					</Empty>
				) : (
					<Table.Container>
						<ListKeys t={intl.t} filterBar="alert-history" />
						<Table aria-label={t("page.alertHistory.table.label")}>
							<Table.Header>
								<Table.Row>
									<Table.Column>{t("page.alertHistory.table.columns.sentAt")}</Table.Column>
									<Table.Column>{t("page.alertHistory.table.columns.eventType")}</Table.Column>
									<Table.Column>{t("page.alertHistory.table.columns.monitor")}</Table.Column>
									<Table.Column>{t("page.alertHistory.table.columns.alert")}</Table.Column>
									<Table.Column>{t("page.alertHistory.table.columns.status")}</Table.Column>
								</Table.Row>
							</Table.Header>
							<Table.Body>
								{shown.map((event) => {
									let alert = alertsById.get(event.alert_id);

									return (
										<Table.Row key={event.id}>
											<Table.DateCell date={event.sent_at} locale={locale} now={now} local />
											<Table.StatusCell color={EVENT_COLOR[event.event_type] ?? "neutral"}>
												{t(`page.alertHistory.table.eventType.${event.event_type}`)}
											</Table.StatusCell>
											<Table.Cell>
												<ClippedText
													text={event.monitor_name ?? t("page.alertHistory.table.unknownMonitor")}
												/>
											</Table.Cell>
											<Table.Cell>
												{alert ? (
													<Table.RowLink
														href={routes.app.team.alerts.edit.href({
															team: team.slug,
															alertId: alert.id,
														})}
													>
														<ClippedText text={alert.name} />
													</Table.RowLink>
												) : (
													t("page.alertHistory.table.unknownAlert")
												)}
											</Table.Cell>
											<Table.Cell>
												<div mix={[vstack({ gap: 1, align: "start" })]}>
													<Badge {...badgeVariant(STATUS_BADGE_TONE[event.status] ?? "neutral")}>
														{statusLabel(t, event.status)}
													</Badge>
													{event.error_message && (
														<p
															mix={[
																m(0),
																is("max-content"),
																maxIs("32ch"),
																fontSize("0.8125rem"),
																fg("neutral.muted"),
																whiteSpace("normal"),
																overflowWrap("anywhere"),
															]}
														>
															{event.error_message}
														</p>
													)}
												</div>
											</Table.Cell>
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
