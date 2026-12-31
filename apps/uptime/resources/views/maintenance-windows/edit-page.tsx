/**
 * The edit maintenance window page, drawn by the edit route and again by the update action
 * when it refuses a submission, so a rejected form comes back holding everything that was
 * typed with an issue beside each field to fix. Deleting sits last, behind a confirmation.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { getContext } from "remix/middleware/async-context";

import type { FormSubmission } from "~/app/http/validators/form-submission";
import type { ScopeMonitorGroup } from "~/app/services/scope-monitors";
import type { SelectMaintenanceWindow } from "~/database/schema";

import { isActiveAt } from "~/app/models/maintenance-windows";
import { getViewer } from "~/app/services/viewer";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import EditMaintenanceWindowView from "~/resources/views/maintenance-windows/edit-view";
import routes from "~/routes/web";

export namespace EditMaintenanceWindowPage {
	export interface Props {
		window: SelectMaintenanceWindow;
		/** The team's monitors grouped by kind, offered as the window's coverage. */
		scopeGroups: ScopeMonitorGroup[];
		/** The submission the update action refused; omitted on a first visit. */
		submission?: FormSubmission;
	}
}

/** Renders the whole document for the current request's team and signed-in viewer. */
export default function EditMaintenanceWindowPage(handle: Handle<EditMaintenanceWindowPage.Props>) {
	return () => {
		let ctx = getContext();
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this page renders");
		let { window, scopeGroups, submission } = handle.props;

		let isActive = window.ended_early_at === null && isActiveAt(window, Date.now());
		let heading = ctx.intl.t("page.editMaintenance.header.title", { name: window.name });
		let indexHref = routes.app.team.maintenanceWindows.index.href({ team: ctx.team.slug });

		return (
			<DocumentLayout assets={ctx.assets} title={`${ctx.team.name} · ${heading}`}>
				<AppShell
					team={ctx.team}
					currentPath={routes.app.team.maintenanceWindows.edit.href({
						team: ctx.team.slug,
						windowId: window.id,
					})}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					heading={heading}
					breadcrumbs={[
						{
							label: ctx.intl.t("app.layout.sidebar.navigation.items.maintenance"),
							href: indexHref,
						},
					]}
				>
					<EditMaintenanceWindowView
						window={window}
						isActive={isActive}
						scopeGroups={scopeGroups}
						submission={submission}
						team={ctx.team}
						intl={ctx.intl}
					/>
				</AppShell>
			</DocumentLayout>
		);
	};
}
