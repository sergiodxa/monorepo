/**
 * The edit status page page, drawn by the edit route and again by the update action when it
 * refuses a submission, so a rejected form comes back holding everything that was typed,
 * ticked services included, with an issue beside each field to fix; the theme has its own editor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { getContext } from "remix/middleware/async-context";

import type { FormSubmission } from "~/app/http/validators/form-submission";
import type { StatusPageAttachedIds } from "~/app/models/status-pages";
import type { ScopeMonitorGroup } from "~/app/services/scope-monitors";
import type { SelectStatusPage } from "~/database/schema";

import { getViewer } from "~/app/services/viewer";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import EditStatusPageView from "~/resources/views/status-pages/edit-view";
import routes from "~/routes/web";

export namespace EditStatusPagePage {
	export interface Props {
		page: SelectStatusPage;
		/** The team's monitors and cron jobs grouped by kind, offered as the page's services. */
		scopeGroups: ScopeMonitorGroup[];
		/** The services the saved page lists, ticked on a first visit. */
		attachedIds: StatusPageAttachedIds;
		/** The submission the update action refused; omitted on a first visit. */
		submission?: FormSubmission;
	}
}

/** Renders the whole document for the current request's team and signed-in viewer. */
export default function EditStatusPagePage(handle: Handle<EditStatusPagePage.Props>) {
	return () => {
		let ctx = getContext();
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this page renders");
		let { page, scopeGroups, attachedIds, submission } = handle.props;

		let indexHref = routes.app.team.statusPages.index.href({ team: ctx.team.slug });
		let heading = ctx.intl.t("page.editStatusPage.header.named", { name: page.name });

		return (
			<DocumentLayout assets={ctx.assets} title={`${ctx.team.name} · ${heading}`}>
				<AppShell
					team={ctx.team}
					currentPath={routes.app.team.statusPages.edit.href({
						team: ctx.team.slug,
						statusPageId: page.id,
					})}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					heading={heading}
					breadcrumbs={[
						{
							label: ctx.intl.t("app.layout.sidebar.navigation.items.statusPages"),
							href: indexHref,
						},
					]}
				>
					<EditStatusPageView
						page={page}
						scopeGroups={scopeGroups}
						attachedIds={attachedIds}
						submission={submission}
						team={ctx.team}
						intl={ctx.intl}
					/>
				</AppShell>
			</DocumentLayout>
		);
	};
}
