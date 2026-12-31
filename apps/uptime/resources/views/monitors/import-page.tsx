/**
 * The bulk monitor import page: paste a list of URLs, get one monitor per line. Drawn by the
 * GET route, with the last import's report, and again by the import action when it refuses a
 * submission, so the pasted list comes back as it was instead of emptied.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { getContext } from "remix/middleware/async-context";

import type { FormSubmission } from "~/app/http/validators/form-submission";
import type { MonitorImportReport } from "~/app/http/validators/monitor-import";

import { getViewer } from "~/app/services/viewer";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import MonitorsImportView from "~/resources/views/monitors/import-view";
import routes from "~/routes/web";

/** A one-render flash message the redirect-after-post pattern leaves behind. */
export interface MonitorsImportToast {
	intent: "success" | "error";
	message: string;
}

export namespace MonitorsImportPage {
	export interface Props {
		/** The last import's report, carried once through the session. */
		report?: MonitorImportReport;
		/** The flash the redirect-after-post pattern leaves behind for one render. */
		toast?: MonitorsImportToast;
		/** The submission the import action refused; omitted on a first visit. */
		submission?: FormSubmission;
	}
}

/** Renders the whole document for the current request's team and signed-in viewer. */
export default function MonitorsImportPage(handle: Handle<MonitorsImportPage.Props>) {
	return () => {
		let ctx = getContext();
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this page renders");
		let { report, toast, submission } = handle.props;

		return (
			<DocumentLayout
				assets={ctx.assets}
				title={ctx.intl.t("page.monitorsImport.meta.title")}
				locale={ctx.locale}
			>
				<AppShell
					team={ctx.team}
					currentPath={routes.app.team.monitorsImport.href({ team: ctx.team.slug })}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					toast={toast}
					heading={ctx.intl.t("page.monitorsImport.header.title")}
					breadcrumbs={[
						{
							label: ctx.intl.t("page.httpMonitors.header.title"),
							href: routes.app.team.monitors.index.href({ team: ctx.team.slug }),
						},
					]}
				>
					<MonitorsImportView
						report={report}
						submission={submission}
						team={ctx.team}
						intl={ctx.intl}
					/>
				</AppShell>
			</DocumentLayout>
		);
	};
}
