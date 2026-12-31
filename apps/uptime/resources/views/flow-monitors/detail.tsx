/**
 * One flow monitor: how often it runs and when it last did, over its latest runs, which load on their
 * own after the page. The page around it names the monitor and holds its actions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { vstack } from "@sdxc/u/layout";
import { AlertDialog, Button, PropertyList, RelativeTime } from "@sdxc/ui";
import { StatCard } from "@sdxc/ui/app";
import { Frame } from "remix/component";

import type { SelectFlowMonitor } from "~/database/schema";

import { withPrefix } from "~/app/services/prefixed-translate";
import { FLOW_RESULTS_FRAME } from "~/resources/components/run-flow-button";
import { flowIntervalLabel } from "~/resources/views/flow-monitors/interval-label";
import routes from "~/routes/web";

/** Stable id for the delete confirmation, which the overflow menu's Delete opens. */
export const DELETE_DIALOG_ID = "delete-flow-monitor";

export namespace FlowMonitorDetailView {
	export interface Props {
		monitor: SelectFlowMonitor;
		/** Whether the viewer may delete monitors, which adds the confirmation the page's menu opens. */
		canDelete: boolean;
		team: { slug: string };
		intl: I18n;
		locale: string;
		/** The moment the times read relative to; the clock when unset. */
		now?: number;
	}
}

/** Renders the facts, the placeholder of the runs, and the dialog that confirms deleting. */
export default function FlowMonitorDetailView(handle: Handle<FlowMonitorDetailView.Props>) {
	return () => {
		let { monitor, canDelete, team, intl, locale, now } = handle.props;
		let t = withPrefix(intl.t, "page.flowMonitorDetail");

		return (
			<>
				<div mix={[vstack({ gap: 8, align: "stretch" })]}>
					<PropertyList>
						<PropertyList.Item>
							<PropertyList.Label>{t("info.interval")}</PropertyList.Label>
							<PropertyList.Value>
								{flowIntervalLabel(intl.t, locale, monitor.interval_seconds)}
							</PropertyList.Value>
						</PropertyList.Item>
						<PropertyList.Item>
							<PropertyList.Label>{t("info.lastChecked")}</PropertyList.Label>
							<PropertyList.Value>
								{monitor.last_checked_at === null ? null : (
									<RelativeTime date={monitor.last_checked_at} locale={locale} now={now} local />
								)}
							</PropertyList.Value>
						</PropertyList.Item>
						<PropertyList.Item>
							<PropertyList.Label>{t("info.monitoring")}</PropertyList.Label>
							<PropertyList.Value>
								{monitor.is_enabled
									? t("info.active")
									: intl.t("page.flowMonitors.table.status.disabled")}
							</PropertyList.Value>
						</PropertyList.Item>
					</PropertyList>

					<Frame
						name={FLOW_RESULTS_FRAME}
						src={routes.app.team.flowMonitors.cards.results.href({
							team: team.slug,
							monitorId: monitor.id,
						})}
						fallback={
							<StatCard.Group columns={3}>
								<StatCard.Skeleton delta={false} />
								<StatCard.Skeleton delta={false} />
								<StatCard.Skeleton delta={false} />
							</StatCard.Group>
						}
					/>
				</div>

				{canDelete ? (
					<AlertDialog
						id={DELETE_DIALOG_ID}
						aria-labelledby={`${DELETE_DIALOG_ID}-title`}
						aria-describedby={`${DELETE_DIALOG_ID}-description`}
					>
						<AlertDialog.Header>
							<AlertDialog.Title id={`${DELETE_DIALOG_ID}-title`}>
								{intl.t("app.confirm.deleteFlowMonitor.title", {
									name: monitor.name,
								})}
							</AlertDialog.Title>
							<AlertDialog.Description id={`${DELETE_DIALOG_ID}-description`}>
								{intl.t("page.editFlowMonitor.danger.description")}
							</AlertDialog.Description>
						</AlertDialog.Header>
						<form
							method="post"
							action={routes.actions.monitor.flow.delete.href({ team: team.slug })}
						>
							<input type="hidden" name="_method" value="DELETE" />
							<input type="hidden" name="monitor_id" value={monitor.id} />
							<AlertDialog.Footer>
								<AlertDialog.Cancel type="button" commandfor={DELETE_DIALOG_ID}>
									{intl.t("page.editFlowMonitor.form.cancel")}
								</AlertDialog.Cancel>
								<Button type="submit" color="danger">
									{intl.t("app.confirm.deleteFlowMonitor.action")}
								</Button>
							</AlertDialog.Footer>
						</form>
					</AlertDialog>
				) : null}
			</>
		);
	};
}
