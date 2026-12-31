/**
 * HTTP monitor detail page controller. Shows the monitor's stat cards, its 90-day status
 * strip, its configuration and SSL certificate as property lists, plus run/edit/delete
 * actions in the page header; 404s when the monitor doesn't belong to the current team.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { notFound } from "@sdxc/http/response/html";
import { IntlProvider } from "@sdxc/i18n/ui";
import { EllipsisIcon, PencilIcon, RefreshCwIcon, TrashIcon } from "@sdxc/icons";
import { font, fontSize } from "@sdxc/u/typography";
import { AlertDialog, Button, LinkButton, Menu } from "@sdxc/ui";
import { menuKeys } from "@sdxc/ui/mixins";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";
import { Session } from "remix/session";

import type { SelectMonitor } from "~/database/schema";
import type { Intl } from "~/resources/views/monitors/detail";

import { teamAccess } from "~/app/http/middleware/access";
import appShellData from "~/app/http/middleware/app-shell-data";
import { getViewer } from "~/app/http/middleware/auth";
import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import abilities from "~/app/policies/abilities";
import { isFirstMonitorVisit } from "~/app/services/first-monitor";
import MonitorStatus from "~/resources/components/monitor-status";
import RunMonitorButton from "~/resources/components/run-monitor-button";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import MonitorDetailView from "~/resources/views/monitors/detail";
import routes from "~/routes/web";

/** Narrows the cached `last_status` column to a state the header draws; a paused one is `disabled`. */
function headerStatus(monitor: SelectMonitor) {
	if (monitor.enabled_at === null) return "disabled";
	let status = monitor.last_status;
	return status === "up" || status === "degraded" || status === "down" ? status : "unknown";
}

/** The id the overflow menu's Delete item opens, unique on the page. */
const DELETE_DIALOG_ID = "delete-monitor";

/** The overflow menu's popover id, which its trigger toggles. */
const OVERFLOW_MENU_ID = "monitor-overflow";

/**
 * GET /app/:team/monitors/:monitorId — a monitor's detail page. `RunMonitorButton`
 * is a `clientEntry` island rendered server-side too, so its `IntlProvider` wrapper
 * supplies the request-scoped `intl` its client-only module default lacks during SSR.
 * Delete sits last in the overflow menu, and only for a member allowed to delete.
 */
export default createAction(routes.app.team.monitors.show, {
	middleware: [requireUser, requireTeam, appShellData(), teamAccess],
	handler: async (ctx) => {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		let { monitorId } = s.parse(s.object({ monitorId: s.string() }), ctx.params);
		let monitor = await ctx.models.monitors.inTeam(ctx.team.id).find(monitorId);
		if (!monitor) return notFound("Not Found");

		await ctx.access.load(abilities.monitors.delete);
		let canDelete = ctx.access.can(abilities.monitors.delete);

		let t = ctx.intl.t;
		let params = { team: ctx.team.slug, monitorId: monitor.id };
		/** Monitoring is paused while the billing banner shows, so there is no first check to wait for. */
		let celebrate = !ctx.shell?.billingProblem && isFirstMonitorVisit(ctx.get(Session), monitor.id);

		return ctx.render(
			<DocumentLayout
				assets={ctx.assets}
				title={ctx.intl.t("app.titles.record", { team: ctx.team.name, name: monitor.name })}
			>
				<AppShell
					team={ctx.team}
					currentPath={ctx.url.pathname}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					heading={monitor.name}
					breadcrumbs={[
						{
							label: t("app.layout.sidebar.navigation.items.dashboard"),
							href: routes.app.team.dashboard.index.href({ team: ctx.team.slug }),
						},
						{
							label: t("page.httpMonitors.header.title"),
							href: routes.app.team.monitors.index.href({ team: ctx.team.slug }),
						},
					]}
					description={<code mix={[font("mono"), fontSize("sm")]}>{monitor.url}</code>}
					status={
						<IntlProvider intl={ctx.intl}>
							<MonitorStatus
								status={headerStatus(monitor)}
								statusUrl={routes.app.team.monitors.runStatus.href(params)}
								celebrate={celebrate}
							/>
						</IntlProvider>
					}
					overflow={
						<OverflowMenu
							intl={ctx.intl}
							refreshHref={ctx.url.pathname}
							deleteForm={
								canDelete ? (
									<DeleteMonitorDialog
										intl={ctx.intl}
										action={routes.actions.monitor.http.delete.href({ team: ctx.team.slug })}
										monitor={monitor}
									/>
								) : null
							}
						/>
					}
					actions={
						<IntlProvider intl={ctx.intl}>
							<RunMonitorButton
								action={routes.actions.monitor.http.play.href({ team: ctx.team.slug })}
								monitorId={monitor.id}
								name={monitor.name}
								statusUrl={routes.app.team.monitors.runStatus.href(params)}
							/>
						</IntlProvider>
					}
					primaryAction={
						<LinkButton href={routes.app.team.monitors.edit.href(params)}>
							<PencilIcon size={16} strokeWidth={1.5} />
							{t("page.monitor.header.action.edit")}
						</LinkButton>
					}
				>
					<MonitorDetailView
						monitor={monitor}
						team={ctx.team}
						intl={ctx.intl}
						locale={ctx.locale}
					/>
				</AppShell>
			</DocumentLayout>,
		);
	},
});

namespace OverflowMenu {
	export interface Props {
		intl: Intl;
		refreshHref: string;
		/** The delete confirmation, or `null` for a member who cannot delete, which hides the item. */
		deleteForm: RemixNode;
	}
}

/**
 * The header's "More actions" menu: Refresh, then Delete last in the danger tone. Delete
 * opens a confirmation naming the monitor rather than deleting on click.
 */
function OverflowMenu(handle: Handle<OverflowMenu.Props>) {
	return () => {
		let { intl, refreshHref, deleteForm } = handle.props;
		let label = intl.t("page.monitorDetail.more");

		return (
			<>
				<Button
					type="button"
					variant="ghost"
					color="neutral"
					aria-label={label}
					commandfor={OVERFLOW_MENU_ID}
					command="toggle-popover"
				>
					<EllipsisIcon size={16} strokeWidth={1.5} />
				</Button>
				<Menu id={OVERFLOW_MENU_ID} placement="bottom-end" aria-label={label} mix={[menuKeys()]}>
					<Menu.Item href={refreshHref}>
						<RefreshCwIcon size={16} strokeWidth={1.5} />
						{intl.t("page.monitor.header.action.refresh")}
					</Menu.Item>
					{deleteForm ? (
						<>
							<Menu.Separator />
							<Menu.Item danger commandfor={DELETE_DIALOG_ID} command="show-modal">
								<TrashIcon size={16} strokeWidth={1.5} />
								{intl.t("page.httpMonitors.table.actions.delete")}
							</Menu.Item>
						</>
					) : null}
				</Menu>
				{deleteForm}
			</>
		);
	};
}

namespace DeleteMonitorDialog {
	export interface Props {
		intl: Intl;
		action: string;
		monitor: SelectMonitor;
	}
}

/** The delete confirmation: names the monitor and what goes with it, then posts the delete. */
function DeleteMonitorDialog(handle: Handle<DeleteMonitorDialog.Props>) {
	return () => {
		let { intl, action, monitor } = handle.props;
		let titleId = `${DELETE_DIALOG_ID}-title`;
		let descriptionId = `${DELETE_DIALOG_ID}-description`;

		return (
			<AlertDialog id={DELETE_DIALOG_ID} aria-labelledby={titleId} aria-describedby={descriptionId}>
				<AlertDialog.Header>
					<AlertDialog.Title id={titleId}>
						{intl.t("app.confirm.deleteMonitor.title", { name: monitor.name })}
					</AlertDialog.Title>
					<AlertDialog.Description id={descriptionId}>
						{intl.t("page.httpMonitors.table.confirmation.deleteDescription")}
					</AlertDialog.Description>
				</AlertDialog.Header>
				<form method="post" action={action}>
					<input type="hidden" name="_method" value="DELETE" />
					<input type="hidden" name="monitor_id" value={monitor.id} />
					<AlertDialog.Footer>
						<AlertDialog.Cancel type="button" commandfor={DELETE_DIALOG_ID}>
							{intl.t("page.editMonitor.form.cancel")}
						</AlertDialog.Cancel>
						<Button type="submit" color="danger">
							{intl.t("app.confirm.deleteMonitor.action")}
						</Button>
					</AlertDialog.Footer>
				</form>
			</AlertDialog>
		);
	};
}
