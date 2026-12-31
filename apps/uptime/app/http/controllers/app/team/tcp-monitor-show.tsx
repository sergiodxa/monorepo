/**
 * TCP monitor detail page controller. Draws the monitor's configuration beside its streamed
 * results and uptime history, with the check, edit and delete actions in the page header.
 * Requires `requireUser` + `requireTeam`; 404s when the monitor isn't the current team's.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { notFound } from "@sdxc/http/response/html";
import { EllipsisIcon, PencilIcon, PlayIcon } from "@sdxc/icons";
import { m } from "@sdxc/u/size";
import { Button, LinkButton, Menu, StatusDot } from "@sdxc/ui";
import { menuKeys } from "@sdxc/ui/mixins";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import { teamAccess } from "~/app/http/middleware/access";
import appShellData from "~/app/http/middleware/app-shell-data";
import { getViewer } from "~/app/http/middleware/auth";
import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import abilities from "~/app/policies/abilities";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import TcpMonitorDetailView, {
	STATUS_COLOR,
	DELETE_DIALOG_ID,
} from "~/resources/views/tcp-monitors/detail";
import routes from "~/routes/web";

/** `id` shared between the overflow menu and the button that opens it. */
const ACTIONS_MENU_ID = "tcp-monitor-actions";

/**
 * GET /app/:team/tcp/:monitorId — a TCP monitor's detail page. Delete sits last in the
 * overflow menu and appears only for a member allowed to delete monitors, so nobody is
 * offered an action that would answer 403.
 */
export default createAction(routes.app.team.tcpMonitors.show, {
	middleware: [requireUser, requireTeam, appShellData(), teamAccess],
	handler: async (ctx) => {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		let { monitorId } = s.parse(s.object({ monitorId: s.string() }), ctx.params);
		let monitor = await ctx.models.tcpMonitors.inTeam(ctx.team.id).where({ id: monitorId }).first();
		if (!monitor) return notFound("Not Found");

		await ctx.access.load(abilities.tcpMonitors.delete);
		let canDelete = ctx.access.can(abilities.tcpMonitors.delete);

		let statusLabel = ctx.intl.t(
			`page.tcpMonitors.table.status.${monitor.last_status ?? "pending"}`,
		);
		let endpoint = `${monitor.host}:${monitor.port}`;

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
					description={<code>{endpoint}</code>}
					status={
						<StatusDot color={STATUS_COLOR[monitor.last_status ?? ""] ?? "neutral"}>
							{statusLabel}
						</StatusDot>
					}
					breadcrumbs={[
						{
							label: ctx.intl.t("app.layout.sidebar.navigation.items.dashboard"),
							href: routes.app.team.dashboard.index.href({ team: ctx.team.slug }),
						},
						{
							label: ctx.intl.t("page.tcpMonitorDetail.header.breadcrumb.tcpMonitors"),
							href: routes.app.team.tcpMonitors.index.href({ team: ctx.team.slug }),
						},
					]}
					overflow={
						canDelete ? (
							<>
								<Button
									type="button"
									variant="ghost"
									color="neutral"
									size="sm"
									commandfor={ACTIONS_MENU_ID}
									command="toggle-popover"
									aria-label={ctx.intl.t("page.tcpMonitorDetail.overflow.label")}
								>
									<EllipsisIcon size={16} aria-hidden="true" />
								</Button>
								<Menu
									id={ACTIONS_MENU_ID}
									placement="bottom-end"
									aria-label={ctx.intl.t("page.tcpMonitorDetail.overflow.label")}
									mix={[menuKeys()]}
								>
									<Menu.Item danger commandfor={DELETE_DIALOG_ID} command="show-modal">
										{ctx.intl.t("page.tcpMonitors.table.actions.delete")}
									</Menu.Item>
								</Menu>
							</>
						) : undefined
					}
					actions={
						<LinkButton
							variant="outline"
							size="sm"
							href={routes.app.team.tcpMonitors.edit.href({
								team: ctx.team.slug,
								monitorId: monitor.id,
							})}
						>
							<PencilIcon size={16} strokeWidth={1.5} />
							{ctx.intl.t("page.tcpMonitorDetail.header.action.edit")}
						</LinkButton>
					}
					primaryAction={
						<form
							method="post"
							action={routes.actions.monitor.tcp.check.href({ team: ctx.team.slug })}
							mix={[m("0")]}
						>
							<input type="hidden" name="monitor_id" value={monitor.id} />
							<Button type="submit" size="sm">
								<PlayIcon size={16} strokeWidth={1.5} />
								{ctx.intl.t("page.tcpMonitorDetail.header.action.checkNow")}
							</Button>
						</form>
					}
				>
					<TcpMonitorDetailView
						monitor={monitor}
						canDelete={canDelete}
						team={ctx.team}
						intl={ctx.intl}
						locale={ctx.locale}
					/>
				</AppShell>
			</DocumentLayout>,
		);
	},
});
