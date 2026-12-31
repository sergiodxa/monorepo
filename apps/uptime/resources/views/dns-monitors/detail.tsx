/**
 * One DNS monitor: its figures, its 90-day history and its latest sweeps, each loaded on its own after
 * the page, around the records it tracks, beside what is known of the domain's registration. The page
 * around it names the monitor and holds its actions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { SemanticColor } from "@sdxc/ui/utils";
import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { flex, flexWrap, gap, vstack } from "@sdxc/u/layout";
import { is, m } from "@sdxc/u/size";
import { fontSize, nowrap, overflowWrap, weight } from "@sdxc/u/typography";
import { Badge, Button, Confirm, PropertyList, RelativeTime, StatusDot } from "@sdxc/ui";
import { Empty, StatCard, Table } from "@sdxc/ui/app";
import { css, Frame } from "remix/component";

import type { SelectDnsMonitor, SelectDnsMonitorRecord } from "~/database/schema";
import type { BadgeTone } from "~/resources/components/badge";

import { hiddenByRegistry } from "~/app/services/registration-redaction";
import { badgeVariant } from "~/resources/components/badge";
import RegistrationBadge from "~/resources/components/registration-badge";
import WrappingCode from "~/resources/components/wrapping-code";
import routes from "~/routes/web";

/** The dot color each sweep outcome is drawn in; a monitor never checked reads neutral. */
export const STATUS_COLOR: Record<string, SemanticColor> = {
	ok: "success",
	changed: "warning",
	error: "danger",
};

/** `id` shared between the overflow menu's Delete item and the confirmation it opens. */
export const DELETE_DIALOG_ID = "delete-dns-monitor";

/**
 * The sentence explaining why there is no current registration data, keyed by the last
 * lookup's error: the two answers about the name each name their own fix, and every other
 * failure is an outage retried on its own. `null` when the last lookup succeeded.
 */
function registrationReasonKey(
	monitor: SelectDnsMonitor,
): "notFound" | "unsupportedTld" | "failing" | null {
	if (monitor.registration_error === null) return null;
	if (monitor.registration_error === "not-found") return "notFound";
	if (monitor.registration_error === "unsupported-tld") return "unsupportedTld";
	return "failing";
}

/**
 * A disabled record reads neutral, since nobody has committed to watching it, so
 * whatever it currently looks like is expected. A `new` record keeps the attention
 * tone regardless, since it still awaits a person's decision to watch or delete it.
 */
function recordStateTone(record: SelectDnsMonitorRecord): BadgeTone {
	if (record.status === "new") return "degraded";
	if (record.status === "error") return "down";
	if (!record.is_enabled) return "neutral";
	if (record.status === "missing") return "down";
	if (record.status === "changed") return "degraded";
	return "up";
}

export namespace DnsMonitorDetailView {
	export interface Props {
		monitor: SelectDnsMonitor;
		/** The records it tracks, ordered by name, then type, then value, so edits in one set sit together. */
		records: SelectDnsMonitorRecord[];
		/** Whether the viewer may delete monitors, which adds the confirmation the page's menu opens. */
		canDelete: boolean;
		team: { slug: string };
		intl: I18n;
		locale: string;
		/** The moment the times read relative to; the clock when unset. */
		now?: number;
	}
}

/** Renders the records, the configuration, the registration, and the dialog that confirms deleting. */
export default function DnsMonitorDetailView(handle: Handle<DnsMonitorDetailView.Props>) {
	return () => {
		let { monitor, records, canDelete, team, intl, locale, now } = handle.props;
		let monitorParams = { team: team.slug, monitorId: monitor.id };
		let statusColor = STATUS_COLOR[monitor.last_status ?? ""] ?? "neutral";
		let statusLabel =
			monitor.last_status === null
				? intl.t("page.dnsMonitorDetail.notChecked")
				: intl.t(`page.dnsMonitorDetail.records.state.${monitor.last_status}`);

		let watchedCount = records.filter((record) => record.is_enabled).length;
		let registrationReason = registrationReasonKey(monitor);
		/** Names the registry chose to withhold, so a blank reads as hidden rather than unpublished. */
		let withheld = (fields: Parameters<typeof hiddenByRegistry>[1]) =>
			intl.t(
				hiddenByRegistry(monitor.registration_redacted, fields)
					? "page.dnsMonitorDetail.registration.hiddenByRegistry"
					: "page.dnsMonitorDetail.registration.notPublished",
			);

		return (
			<>
				<div
					mix={[
						css({
							display: "grid",
							gap: "2rem",
							gridTemplateColumns: "minmax(0, 1fr)",
							alignItems: "start",
							"@media (min-width: 72rem)": {
								gridTemplateColumns: "minmax(0, 1fr) minmax(16rem, 22rem)",
							},
						}),
					]}
				>
					<div mix={[vstack({ gap: 8 })]}>
						<Frame
							name="dns-monitor-card-results"
							src={routes.app.team.dnsMonitors.cards.results.href(monitorParams)}
							fallback={
								<StatCard.Group columns={2} aria-busy="true">
									<StatCard.Skeleton
										label={intl.t("page.dnsMonitorDetail.stats.successRate.label")}
										delta={false}
										footer={false}
									/>
									<StatCard.Skeleton
										label={intl.t("page.dnsMonitorDetail.stats.totalChecks.label")}
										delta={false}
										footer={false}
									/>
								</StatCard.Group>
							}
						/>

						<Frame
							name="dns-monitor-card-uptime-history"
							src={routes.app.team.dnsMonitors.cards.uptimeHistory.href(monitorParams)}
							fallback={
								<StatCard.Group columns={1} aria-busy="true">
									<StatCard.Skeleton delta={false} />
								</StatCard.Group>
							}
						/>

						<section mix={[vstack({ gap: 3 })]}>
							<div mix={[vstack({ gap: 1 })]}>
								<h2 mix={[m(0), fontSize("md"), weight("semibold")]}>
									{intl.t("page.dnsMonitorDetail.records.title")}
								</h2>
								<p mix={[m(0), fontSize("sm"), fg("neutral.muted")]}>
									{intl.t("page.dnsMonitorDetail.records.description")}
								</p>
							</div>

							{records.length === 0 ? (
								<Empty size="compact">
									<Empty.Description>
										{intl.t("page.dnsMonitorDetail.records.empty")}
									</Empty.Description>
								</Empty>
							) : (
								<Table.Container>
									<Table aria-label={intl.t("page.dnsMonitorDetail.records.title")}>
										<Table.Header>
											<Table.Row>
												<Table.Column>
													{intl.t("page.dnsMonitorDetail.records.table.columns.name")}
												</Table.Column>
												<Table.Column>
													{intl.t("page.dnsMonitorDetail.records.table.columns.type")}
												</Table.Column>
												<Table.Column>
													{intl.t("page.dnsMonitorDetail.records.table.columns.value")}
												</Table.Column>
												<Table.Column>
													{intl.t("page.dnsMonitorDetail.records.table.columns.source")}
												</Table.Column>
												<Table.Column>
													{intl.t("page.dnsMonitorDetail.records.table.columns.state")}
												</Table.Column>
												<Table.Column mix={[is("1%"), nowrap()]}>
													{intl.t("page.dnsMonitorDetail.records.table.columns.watched")}
												</Table.Column>
											</Table.Row>
										</Table.Header>
										<Table.Body>
											{records.map((record) => (
												<Table.Row key={record.id}>
													<Table.Cell>
														<code>{record.name}</code>
													</Table.Cell>
													<Table.Cell>{record.record_type}</Table.Cell>
													<Table.Cell>
														<WrappingCode text={record.value} />
													</Table.Cell>
													<Table.Cell>
														{intl.t(`page.dnsMonitorDetail.records.source.${record.source}`)}
													</Table.Cell>
													<Table.Cell>
														<Badge {...badgeVariant(recordStateTone(record))}>
															{intl.t(`page.dnsMonitorDetail.records.state.${record.status}`)}
														</Badge>
													</Table.Cell>
													<Table.Cell mix={[is("1%"), nowrap()]}>
														<form
															method="post"
															action={routes.actions.monitor.dns.toggleRecord.href({
																team: team.slug,
															})}
															mix={[m("0")]}
														>
															<input type="hidden" name="monitor_id" value={monitor.id} />
															<input type="hidden" name="record_id" value={record.id} />
															<input
																type="hidden"
																name="is_enabled"
																value={record.is_enabled ? "false" : "true"}
															/>
															<Button type="submit" variant="outline" size="sm">
																{record.is_enabled
																	? intl.t("page.dnsMonitorDetail.records.actions.disable")
																	: intl.t("page.dnsMonitorDetail.records.actions.enable")}
															</Button>
														</form>
													</Table.Cell>
												</Table.Row>
											))}
										</Table.Body>
									</Table>
								</Table.Container>
							)}
						</section>

						<Frame
							name="dns-monitor-card-check-history"
							src={routes.app.team.dnsMonitors.cards.checkHistory.href(monitorParams)}
							fallback={
								<StatCard.Group columns={1} aria-busy="true">
									<StatCard.Skeleton delta={false} />
								</StatCard.Group>
							}
						/>
					</div>

					<aside mix={[vstack({ gap: 8 })]}>
						<section mix={[vstack({ gap: 3 })]}>
							<h2 mix={[m(0), fontSize("md"), weight("semibold")]}>
								{intl.t("page.dnsMonitorDetail.configuration")}
							</h2>
							<PropertyList>
								<PropertyList.Item>
									<PropertyList.Label>
										{intl.t("page.dnsMonitorDetail.info.domain")}
									</PropertyList.Label>
									<PropertyList.Value>
										<code mix={[overflowWrap("anywhere")]}>{monitor.domain}</code>
									</PropertyList.Value>
								</PropertyList.Item>
								<PropertyList.Item>
									<PropertyList.Label>
										{intl.t("page.dnsMonitorDetail.info.status")}
									</PropertyList.Label>
									<PropertyList.Value>
										<StatusDot color={statusColor}>{statusLabel}</StatusDot>
									</PropertyList.Value>
								</PropertyList.Item>
								<PropertyList.Item>
									<PropertyList.Label>
										{intl.t("page.dnsMonitorDetail.info.recordsWatched")}
									</PropertyList.Label>
									<PropertyList.Value>
										{intl.t("page.dnsMonitorDetail.info.recordsWatchedValue", {
											enabled: watchedCount,
											total: records.length,
										})}
									</PropertyList.Value>
								</PropertyList.Item>
								<PropertyList.Item>
									<PropertyList.Label>
										{intl.t("page.dnsMonitorDetail.info.zoneFileImported")}
									</PropertyList.Label>
									<PropertyList.Value>
										{monitor.zone_file_imported_at === null ? (
											intl.t("page.dnsMonitorDetail.info.zoneFileNeverImported")
										) : (
											<RelativeTime
												date={monitor.zone_file_imported_at}
												locale={locale}
												now={now}
												local
											/>
										)}
									</PropertyList.Value>
								</PropertyList.Item>
							</PropertyList>
						</section>

						<section mix={[vstack({ gap: 3 })]}>
							<div mix={[vstack({ gap: 1 })]}>
								<h2 mix={[m(0), fontSize("md"), weight("semibold")]}>
									{intl.t("page.dnsMonitorDetail.registration.title")}
								</h2>
								<p mix={[m(0), fontSize("sm"), fg("neutral.muted")]}>
									{intl.t("page.dnsMonitorDetail.registration.description", {
										days: monitor.registration_warning_days,
									})}
								</p>
							</div>

							<PropertyList>
								<PropertyList.Item>
									<PropertyList.Label>
										{intl.t("page.dnsMonitorDetail.registration.status")}
									</PropertyList.Label>
									<PropertyList.Value>
										<RegistrationBadge status={monitor.registration_status} intl={intl} />
									</PropertyList.Value>
								</PropertyList.Item>
								<PropertyList.Item>
									<PropertyList.Label>
										{intl.t("page.dnsMonitorDetail.registration.expiresAt")}
									</PropertyList.Label>
									<PropertyList.Value>
										{monitor.registration_expires_at === null ? (
											intl.t("page.dnsMonitorDetail.registration.notPublished")
										) : (
											<RelativeTime
												date={monitor.registration_expires_at}
												locale={locale}
												now={now}
												local
											/>
										)}
									</PropertyList.Value>
								</PropertyList.Item>
								<PropertyList.Item>
									<PropertyList.Label>
										{intl.t("page.dnsMonitorDetail.registration.registrar")}
									</PropertyList.Label>
									<PropertyList.Value>
										{monitor.registrar ?? withheld(["registrar.name", "registrar.organization"])}
									</PropertyList.Value>
								</PropertyList.Item>
								<PropertyList.Item>
									<PropertyList.Label>
										{intl.t("page.dnsMonitorDetail.registration.registrant")}
									</PropertyList.Label>
									<PropertyList.Value>
										{monitor.registrant ?? withheld(["registrant.name", "registrant.organization"])}
									</PropertyList.Value>
								</PropertyList.Item>
								<PropertyList.Item>
									<PropertyList.Label>
										{intl.t("page.dnsMonitorDetail.registration.checkedAt")}
									</PropertyList.Label>
									<PropertyList.Value>
										{monitor.registration_checked_at === null ? (
											intl.t("page.dnsMonitorDetail.registration.never")
										) : (
											<RelativeTime
												date={monitor.registration_checked_at}
												locale={locale}
												now={now}
												local
											/>
										)}
									</PropertyList.Value>
								</PropertyList.Item>
								{monitor.registration_epp_statuses &&
								monitor.registration_epp_statuses.length > 0 ? (
									<PropertyList.Item>
										<PropertyList.Label>
											{intl.t("page.dnsMonitorDetail.registration.eppStatuses")}
										</PropertyList.Label>
										<PropertyList.Value>
											<div mix={[flex(), flexWrap(), gap("4px")]}>
												{monitor.registration_epp_statuses.map((status) => (
													<Badge key={status} {...badgeVariant("neutral")}>
														<code>{status}</code>
													</Badge>
												))}
											</div>
										</PropertyList.Value>
									</PropertyList.Item>
								) : null}
							</PropertyList>

							{registrationReason === null ? null : (
								<p mix={[m(0), fontSize("sm"), fg("neutral.muted")]}>
									{intl.t(`page.dnsMonitorDetail.registration.reasons.${registrationReason}`, {
										code: monitor.registration_error ?? "",
									})}
								</p>
							)}
						</section>
					</aside>
				</div>

				{canDelete && (
					<Confirm id={DELETE_DIALOG_ID} color="danger">
						<Confirm.Form
							action={routes.actions.monitor.dns.delete.href({ team: team.slug })}
							method="post"
						>
							<input type="hidden" name="_method" value="DELETE" />
							<input type="hidden" name="monitor_id" value={monitor.id} />
							<Confirm.Header>
								<Confirm.Title>
									{intl.t("app.confirm.deleteDnsMonitor.title", { name: monitor.name })}
								</Confirm.Title>
								<Confirm.Description>
									{intl.t("page.editDnsMonitor.dangerZone.deleteDescription")}
								</Confirm.Description>
							</Confirm.Header>
							<Confirm.Footer>
								<Confirm.Cancel>{intl.t("page.editDnsMonitor.form.cancel")}</Confirm.Cancel>
								<Confirm.Action>{intl.t("app.confirm.deleteMonitor.action")}</Confirm.Action>
							</Confirm.Footer>
						</Confirm.Form>
					</Confirm>
				)}
			</>
		);
	};
}
