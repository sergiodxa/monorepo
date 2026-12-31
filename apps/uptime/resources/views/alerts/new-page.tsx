/**
 * The new alert page, drawn by the form's GET route and again by the create action when it
 * refuses a submission, so a rejected form comes back holding everything that was typed with
 * an issue beside each field to fix. Fields sit in three sections inside one form.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { getContext } from "remix/middleware/async-context";

import type { FormSubmission } from "~/app/http/validators/form-submission";
import type { ScopeMonitorGroup } from "~/app/services/scope-monitors";

import { getViewer } from "~/app/services/viewer";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import NewAlertView from "~/resources/views/alerts/new-view";
import routes from "~/routes/web";

export namespace NewAlertPage {
	export interface Props {
		/** The team's monitors grouped by kind, offered as the alert's scope. */
		scopeGroups: ScopeMonitorGroup[];
		/** The submission the create action refused; omitted on a first visit. */
		submission?: FormSubmission;
	}
}

/**
 * Renders the whole document for the current request's team and signed-in viewer. Field copy
 * comes from `page.alerts.form.fields`, shared with the edit page's form.
 */
export default function NewAlertPage(handle: Handle<NewAlertPage.Props>) {
	return () => {
		let ctx = getContext();
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this page renders");
		let { scopeGroups, submission } = handle.props;

		let indexHref = routes.app.team.alerts.index.href({ team: ctx.team.slug });

		return (
			<DocumentLayout
				assets={ctx.assets}
				title={`${ctx.team.name} · ${ctx.intl.t("page.createAlert.header.title")}`}
			>
				<AppShell
					team={ctx.team}
					currentPath={routes.app.team.alerts.new.href({ team: ctx.team.slug })}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					heading={ctx.intl.t("page.createAlert.header.title")}
					breadcrumbs={[
						{
							label: ctx.intl.t("app.layout.sidebar.navigation.items.alerts"),
							href: indexHref,
						},
					]}
				>
					<NewAlertView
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
