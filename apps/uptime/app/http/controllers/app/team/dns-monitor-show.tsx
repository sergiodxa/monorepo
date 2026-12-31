/**
 * DNS monitor detail page controller. Draws the monitor's streamed results, uptime history,
 * tracked records and check log beside its configuration and registration, with the check,
 * edit, review and delete actions in the page header. 404s for another team's monitor.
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
import DnsMonitorDetailView, {
	STATUS_COLOR,
	DELETE_DIALOG_ID,
} from "~/resources/views/dns-monitors/detail";
import routes from "~/routes/web";

/** `id` shared between the overflow menu and the button that opens it. */
const ACTIONS_MENU_ID = "dns-monitor-actions";

/**
 * GET /app/:team/dns/:monitorId — a DNS monitor's detail page.
 *
 * Records arrive already ordered by name, then type, then value, matching the table's
 * display grouping, so edits within one RRset appear together. Delete sits last in the
 * overflow menu and appears only for a member allowed to delete monitors.
 */
export default createAction(routes.app.team.dnsMonitors.show, {
	middleware: [requireUser, requireTeam, appShellData(), teamAccess],
	handler: async (ctx) => {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		let { monitorId } = s.parse(s.object({ monitorId: s.string() }), ctx.params);
		let monitor = await ctx.models.dnsMonitors.inTeam(ctx.team.id).where({ id: monitorId }).first();
		if (!monitor) return notFound("Not Found");

		await ctx.access.load(abilities.dnsMonitors.delete);
		let canDelete = ctx.access.can(abilities.dnsMonitors.delete);

		let records = await ctx.models.dnsMonitorRecords.listByMonitor(monitor.id);
		let monitorParams = { team: ctx.team.slug, monitorId: monitor.id };
		let statusColor = STATUS_COLOR[monitor.last_status ?? ""] ?? "neutral";
		let statusLabel =
			monitor.last_status === null
				? ctx.intl.t("page.dnsMonitorDetail.notChecked")
				: ctx.intl.t(`page.dnsMonitorDetail.records.state.${monitor.last_status}`);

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
					heading={ctx.intl.t("page.dnsMonitorDetail.header.title", { name: monitor.name })}
					description={<code>{monitor.domain}</code>}
					status={<StatusDot color={statusColor}>{statusLabel}</StatusDot>}
					breadcrumbs={[
						{
							label: ctx.intl.t("app.layout.sidebar.navigation.items.dnsMonitors"),
							href: routes.app.team.dnsMonitors.index.href({ team: ctx.team.slug }),
						},
					]}
					overflow={
						<>
							<Button
								type="button"
								variant="ghost"
								color="neutral"
								size="sm"
								commandfor={ACTIONS_MENU_ID}
								command="toggle-popover"
								aria-label={ctx.intl.t("page.dnsMonitorDetail.overflow.label")}
							>
								<EllipsisIcon size={16} aria-hidden="true" />
							</Button>
							<Menu
								id={ACTIONS_MENU_ID}
								placement="bottom-end"
								aria-label={ctx.intl.t("page.dnsMonitorDetail.overflow.label")}
								mix={[menuKeys()]}
							>
								<Menu.Item href={routes.app.team.dnsMonitors.review.href(monitorParams)}>
									{ctx.intl.t("page.dnsMonitorDetail.overflow.review")}
								</Menu.Item>
								<Menu.Item href={routes.app.team.dnsMonitors.show.href(monitorParams)}>
									{ctx.intl.t("page.dnsMonitorDetail.header.action.refresh")}
								</Menu.Item>
								{canDelete && (
									<>
										<Menu.Separator />
										<Menu.Item danger commandfor={DELETE_DIALOG_ID} command="show-modal">
											{ctx.intl.t("page.dnsMonitors.table.actions.delete")}
										</Menu.Item>
									</>
								)}
							</Menu>
						</>
					}
					actions={
						<LinkButton
							variant="outline"
							size="sm"
							href={routes.app.team.dnsMonitors.edit.href(monitorParams)}
						>
							<PencilIcon size={16} strokeWidth={1.5} />
							{ctx.intl.t("page.dnsMonitorDetail.header.action.edit")}
						</LinkButton>
					}
					primaryAction={
						<form
							method="post"
							action={routes.actions.monitor.dns.check.href({ team: ctx.team.slug })}
							mix={[m("0")]}
						>
							<input type="hidden" name="monitor_id" value={monitor.id} />
							<Button type="submit" size="sm">
								<PlayIcon size={16} strokeWidth={1.5} />
								{ctx.intl.t("page.dnsMonitorDetail.header.action.check")}
							</Button>
						</form>
					}
				>
					<DnsMonitorDetailView
						monitor={monitor}
						records={records}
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
