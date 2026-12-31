/**
 * The edit alert page, drawn by the edit route and again by the update action when it refuses
 * a submission, so a rejected form comes back holding everything that was typed with an issue
 * beside each field to fix. Deleting sits last, behind a confirmation dialog.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { getContext } from "remix/middleware/async-context";

import type { FormSubmission } from "~/app/http/validators/form-submission";
import type { ScopeMonitorGroup } from "~/app/services/scope-monitors";
import type { SelectAlert } from "~/database/schema";

import { getViewer } from "~/app/services/viewer";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import EditAlertView from "~/resources/views/alerts/edit-view";
import routes from "~/routes/web";

export namespace EditAlertPage {
	export interface Props {
		alert: SelectAlert;
		/** The team's monitors grouped by kind, offered as the alert's scope. */
		scopeGroups: ScopeMonitorGroup[];
		/** The submission the update action refused; omitted on a first visit. */
		submission?: FormSubmission;
	}
}

/** Renders the whole document for the current request's team and signed-in viewer. */
export default function EditAlertPage(handle: Handle<EditAlertPage.Props>) {
	return () => {
		let ctx = getContext();
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this page renders");
		let { alert, scopeGroups, submission } = handle.props;

		let indexHref = routes.app.team.alerts.index.href({ team: ctx.team.slug });
		let heading = ctx.intl.t("page.editAlert.header.named", { name: alert.name });

		return (
			<DocumentLayout assets={ctx.assets} title={`${ctx.team.name} · ${heading}`}>
				<AppShell
					team={ctx.team}
					currentPath={routes.app.team.alerts.edit.href({ team: ctx.team.slug, alertId: alert.id })}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					heading={heading}
					breadcrumbs={[
						{
							label: ctx.intl.t("app.layout.sidebar.navigation.items.alerts"),
							href: indexHref,
						},
					]}
				>
					<EditAlertView
						alert={alert}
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
