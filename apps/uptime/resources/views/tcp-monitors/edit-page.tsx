/**
 * The edit TCP monitor page, drawn by the edit route and again by the update action when it
 * refuses a submission, so a rejected form comes back holding everything that was typed with
 * a message on each field to fix. Deleting sits last, in its own danger zone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { getContext } from "remix/middleware/async-context";

import type { FormSubmission } from "~/app/http/validators/form-submission";
import type { SelectTcpMonitor } from "~/database/schema";

import { getViewer } from "~/app/services/viewer";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import EditTcpMonitorView from "~/resources/views/tcp-monitors/edit-view";
import routes from "~/routes/web";

export namespace EditTcpMonitorPage {
	export interface Props {
		monitor: SelectTcpMonitor;
		/** Whether the viewer may delete monitors, which decides whether the danger zone renders. */
		canDelete: boolean;
		/** The submission the update action refused; omitted on a first visit. */
		submission?: FormSubmission;
	}
}

/** Renders the whole document for the current request's team and signed-in viewer. */
export default function EditTcpMonitorPage(handle: Handle<EditTcpMonitorPage.Props>) {
	return () => {
		let ctx = getContext();
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this page renders");
		let { monitor, canDelete, submission } = handle.props;
		let monitorParams = { team: ctx.team.slug, monitorId: monitor.id };
		let showHref = routes.app.team.tcpMonitors.show.href(monitorParams);

		return (
			<DocumentLayout
				assets={ctx.assets}
				title={`${ctx.team.name} · ${ctx.intl.t("page.editMonitor.header.named", {
					name: monitor.name,
				})}`}
			>
				<AppShell
					team={ctx.team}
					currentPath={routes.app.team.tcpMonitors.edit.href(monitorParams)}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					heading={ctx.intl.t("page.editTcpMonitor.header.title")}
					breadcrumbs={[
						{
							label: ctx.intl.t("app.layout.sidebar.navigation.items.dashboard"),
							href: routes.app.team.dashboard.index.href({ team: ctx.team.slug }),
						},
						{
							label: ctx.intl.t("page.editTcpMonitor.header.breadcrumb.tcpMonitors"),
							href: routes.app.team.tcpMonitors.index.href({ team: ctx.team.slug }),
						},
						{ label: monitor.name, href: showHref },
					]}
				>
					<EditTcpMonitorView
						monitor={monitor}
						canDelete={canDelete}
						submission={submission}
						team={ctx.team}
						intl={ctx.intl}
					/>
				</AppShell>
			</DocumentLayout>
		);
	};
}
