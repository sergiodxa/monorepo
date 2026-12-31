/**
 * The new API key page: one settings section listing every `apiKeyScopes` value as a checkbox.
 * Drawn by the form's GET route and again by the create action when it refuses a submission,
 * so the typed name, the chosen date and every checked scope come back beside each field's error.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { getContext } from "remix/middleware/async-context";

import type { FormSubmission } from "~/app/http/validators/form-submission";

import { getViewer } from "~/app/services/viewer";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import NewApiKeyView from "~/resources/views/api-keys/new-view";
import routes from "~/routes/web";

export namespace NewApiKeyPage {
	export interface Props {
		/** The submission the create action refused; omitted on a first visit. */
		submission?: FormSubmission;
	}
}

/** Renders the whole document for the current request's team and signed-in viewer. */
export default function NewApiKeyPage(handle: Handle<NewApiKeyPage.Props>) {
	return () => {
		let ctx = getContext();
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this page renders");
		let { submission } = handle.props;

		let t = ctx.intl.t;

		return (
			<DocumentLayout
				assets={ctx.assets}
				title={`${ctx.team.name} · ${t("page.apiKeys.form.title")}`}
			>
				<AppShell
					team={ctx.team}
					currentPath={routes.app.team.apiKeys.new.href({ team: ctx.team.slug })}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					heading={t("page.apiKeys.form.title")}
					breadcrumbs={[
						{
							label: t("page.apiKeys.header.title"),
							href: routes.app.team.apiKeys.index.href({ team: ctx.team.slug }),
						},
					]}
				>
					<NewApiKeyView submission={submission} team={ctx.team} intl={ctx.intl} />
				</AppShell>
			</DocumentLayout>
		);
	};
}
