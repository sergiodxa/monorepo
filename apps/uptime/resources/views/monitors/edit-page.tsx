/**
 * The edit HTTP monitor page: general settings, content checks, and SSL monitoring settings,
 * drawn by the edit route and again by the update action when it refuses a submission, so the
 * general settings come back as typed while the other sections show what is saved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { getContext } from "remix/middleware/async-context";

import type { FormSubmission } from "~/app/http/validators/form-submission";
import type { SelectMonitor, SelectMonitorContentCheck } from "~/database/schema";

import { getViewer } from "~/app/services/viewer";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import EditMonitorView from "~/resources/views/monitors/edit-view";
import routes from "~/routes/web";

export namespace EditMonitorPage {
	export interface Props {
		monitor: SelectMonitor;
		/** Whether the viewer may delete monitors, which decides whether the danger zone renders. */
		canDelete: boolean;
		contentChecks: SelectMonitorContentCheck[];
		/** The general-settings submission the update action refused; omitted on a first visit. */
		submission?: FormSubmission;
	}
}

/** Renders the whole document for the current request's team and signed-in viewer. */
export default function EditMonitorPage(handle: Handle<EditMonitorPage.Props>) {
	return () => {
		let ctx = getContext();
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this page renders");
		let { monitor, canDelete, contentChecks, submission } = handle.props;

		return (
			<DocumentLayout
				assets={ctx.assets}
				title={`${ctx.team.name} · ${ctx.intl.t("page.editMonitor.header.named", { name: monitor.name })}`}
			>
				<AppShell
					team={ctx.team}
					currentPath={routes.app.team.monitors.edit.href({
						team: ctx.team.slug,
						monitorId: monitor.id,
					})}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					heading={ctx.intl.t("page.editMonitor.header.title")}
					breadcrumbs={[
						{
							label: ctx.intl.t("page.httpMonitors.header.title"),
							href: routes.app.team.monitors.index.href({ team: ctx.team.slug }),
						},
						{
							label: monitor.name,
							href: routes.app.team.monitors.show.href({
								team: ctx.team.slug,
								monitorId: monitor.id,
							}),
						},
					]}
				>
					<EditMonitorView
						monitor={monitor}
						canDelete={canDelete}
						contentChecks={contentChecks}
						submission={submission}
						team={ctx.team}
						intl={ctx.intl}
					/>
				</AppShell>
			</DocumentLayout>
		);
	};
}
