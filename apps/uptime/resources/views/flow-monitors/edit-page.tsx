/**
 * The edit flow monitor page, drawn by the edit route and again by the update action when it
 * refuses a submission, so a rejected form comes back holding everything that was typed with
 * an issue beside each field to fix. Deleting sits last, behind a confirmation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { getContext } from "remix/middleware/async-context";

import type { FormSubmission } from "~/app/http/validators/form-submission";
import type { SelectFlowMonitor } from "~/database/schema";

import { getViewer } from "~/app/services/viewer";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import EditFlowMonitorView from "~/resources/views/flow-monitors/edit-view";
import routes from "~/routes/web";

export namespace EditFlowMonitorPage {
	export interface Props {
		monitor: SelectFlowMonitor;
		/** Whether the viewer may delete flow monitors, which decides whether the danger zone renders. */
		canDelete: boolean;
		/** The team's verified hostnames, which the form states as what a spec may reach. */
		verifiedDomains: readonly string[];
		/** The submission the update action refused; omitted on a first visit. */
		submission?: FormSubmission;
	}
}

/** Renders the whole document for the current request's team and signed-in viewer. */
export default function EditFlowMonitorPage(handle: Handle<EditFlowMonitorPage.Props>) {
	return () => {
		let ctx = getContext();
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this page renders");
		let { monitor, canDelete, verifiedDomains, submission } = handle.props;

		let listHref = routes.app.team.flowMonitors.index.href({ team: ctx.team.slug });
		let showHref = routes.app.team.flowMonitors.show.href({
			team: ctx.team.slug,
			monitorId: monitor.id,
		});
		return (
			<DocumentLayout
				assets={ctx.assets}
				title={`${ctx.team.name} · ${ctx.intl.t("page.editMonitor.header.named", { name: monitor.name })}`}
			>
				<AppShell
					team={ctx.team}
					currentPath={routes.app.team.flowMonitors.edit.href({
						team: ctx.team.slug,
						monitorId: monitor.id,
					})}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					heading={ctx.intl.t("page.editFlowMonitor.header.title")}
					breadcrumbs={[
						{
							label: ctx.intl.t("app.layout.sidebar.navigation.items.dashboard"),
							href: routes.app.team.dashboard.index.href({ team: ctx.team.slug }),
						},
						{
							label: ctx.intl.t("page.editFlowMonitor.header.breadcrumb.flowMonitors"),
							href: listHref,
						},
						{ label: monitor.name, href: showHref },
					]}
				>
					<EditFlowMonitorView
						monitor={monitor}
						canDelete={canDelete}
						verifiedDomains={verifiedDomains}
						submission={submission}
						team={ctx.team}
						intl={ctx.intl}
					/>
				</AppShell>
			</DocumentLayout>
		);
	};
}
