/**
 * One TCP monitor: its 90-day history and its latest checks, each loaded on its own after the page,
 * beside the endpoint it connects to. The page around it names the monitor and holds its actions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { SemanticColor } from "@sdxc/ui/utils";
import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { fontSize, overflowWrap, weight } from "@sdxc/u/typography";
import { Confirm, PropertyList, RelativeTime, StatusDot } from "@sdxc/ui";
import { StatCard } from "@sdxc/ui/app";
import { css, Frame } from "remix/component";

import type { SelectTcpMonitor } from "~/database/schema";

import routes from "~/routes/web";

/** The dot color each last outcome is drawn in; a monitor never checked reads neutral. */
export const STATUS_COLOR: Record<string, SemanticColor> = {
	up: "success",
	timeout: "warning",
	down: "danger",
};

/** `id` shared between the overflow menu's Delete item and the confirmation it opens. */
export const DELETE_DIALOG_ID = "delete-tcp-monitor";

export namespace TcpMonitorDetailView {
	export interface Props {
		monitor: SelectTcpMonitor;
		/** Whether the viewer may delete monitors, which adds the confirmation the page's menu opens. */
		canDelete: boolean;
		team: { slug: string };
		intl: I18n;
		locale: string;
		/** The moment the times read relative to; the clock when unset. */
		now?: number;
	}
}

/** Renders the placeholders of what loads later, the configuration, and the dialog that confirms deleting. */
export default function TcpMonitorDetailView(handle: Handle<TcpMonitorDetailView.Props>) {
	return () => {
		let { monitor, canDelete, team, intl, locale, now } = handle.props;
		let statusLabel = intl.t(`page.tcpMonitors.table.status.${monitor.last_status ?? "pending"}`);
		let endpoint = `${monitor.host}:${monitor.port}`;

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
								gridTemplateColumns: "minmax(0, 1fr) minmax(16rem, 20rem)",
							},
						}),
					]}
				>
					<div mix={[vstack({ gap: 8 })]}>
						<Frame
							name="tcp-monitor-card-uptime-history"
							src={routes.app.team.tcpMonitors.cards.uptimeHistory.href({
								team: team.slug,
								monitorId: monitor.id,
							})}
							fallback={
								<StatCard.Group aria-busy="true" columns={1}>
									<StatCard.Skeleton delta={false} />
								</StatCard.Group>
							}
						/>

						<Frame
							name="tcp-monitor-card-results"
							src={routes.app.team.tcpMonitors.cards.results.href({
								team: team.slug,
								monitorId: monitor.id,
							})}
							fallback={
								<StatCard.Group aria-busy="true">
									<StatCard.Skeleton
										label={intl.t("page.tcpMonitorDetail.stats.uptime.label")}
										delta={false}
										footer={false}
									/>
									<StatCard.Skeleton
										label={intl.t("page.tcpMonitorDetail.stats.avgResponseTime.label")}
										delta={false}
										footer={false}
									/>
									<StatCard.Skeleton
										label={intl.t("page.tcpMonitorDetail.stats.totalChecks.label")}
										delta={false}
										footer={false}
									/>
								</StatCard.Group>
							}
						/>
					</div>

					<section mix={[vstack({ gap: 3 })]}>
						<h2 mix={[m(0), fontSize("md"), weight("semibold")]}>
							{intl.t("page.tcpMonitorDetail.info.title")}
						</h2>
						<PropertyList>
							<PropertyList.Item>
								<PropertyList.Label>
									{intl.t("page.tcpMonitorDetail.info.endpoint")}
								</PropertyList.Label>
								<PropertyList.Value>
									<code mix={[overflowWrap("anywhere")]}>{endpoint}</code>
								</PropertyList.Value>
							</PropertyList.Item>
							<PropertyList.Item>
								<PropertyList.Label>
									{intl.t("page.tcpMonitorDetail.info.status")}
								</PropertyList.Label>
								<PropertyList.Value>
									<StatusDot color={STATUS_COLOR[monitor.last_status ?? ""] ?? "neutral"}>
										{statusLabel}
									</StatusDot>
								</PropertyList.Value>
							</PropertyList.Item>
							<PropertyList.Item>
								<PropertyList.Label>
									{intl.t("page.tcpMonitorDetail.info.interval")}
								</PropertyList.Label>
								<PropertyList.Value>{`${monitor.interval_seconds}s`}</PropertyList.Value>
							</PropertyList.Item>
							<PropertyList.Item>
								<PropertyList.Label>
									{intl.t("page.tcpMonitorDetail.info.timeout")}
								</PropertyList.Label>
								<PropertyList.Value>{`${monitor.timeout_ms}ms`}</PropertyList.Value>
							</PropertyList.Item>
							<PropertyList.Item>
								<PropertyList.Label>
									{intl.t("page.tcpMonitors.table.columns.lastChecked")}
								</PropertyList.Label>
								<PropertyList.Value>
									{monitor.last_checked_at === null ? null : (
										<RelativeTime date={monitor.last_checked_at} locale={locale} now={now} local />
									)}
								</PropertyList.Value>
							</PropertyList.Item>
						</PropertyList>
					</section>
				</div>

				{canDelete && (
					<Confirm id={DELETE_DIALOG_ID} color="danger">
						<Confirm.Form
							action={routes.actions.monitor.tcp.delete.href({ team: team.slug })}
							method="post"
						>
							<input type="hidden" name="_method" value="DELETE" />
							<input type="hidden" name="monitor_id" value={monitor.id} />
							<Confirm.Header>
								<Confirm.Title>
									{intl.t("app.confirm.deleteTcpMonitor.title", { name: monitor.name })}
								</Confirm.Title>
								<Confirm.Description>
									{intl.t("page.editTcpMonitor.danger.description")}
								</Confirm.Description>
							</Confirm.Header>
							<Confirm.Footer>
								<Confirm.Cancel>{intl.t("page.editTcpMonitor.form.cancel")}</Confirm.Cancel>
								<Confirm.Action>{intl.t("app.confirm.deleteMonitor.action")}</Confirm.Action>
							</Confirm.Footer>
						</Confirm.Form>
					</Confirm>
				)}
			</>
		);
	};
}
