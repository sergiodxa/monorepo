/**
 * The new DNS monitor page, drawn by the form's GET route and again by the create action when
 * it refuses a submission, so a rejected form, pasted zone file included, comes back holding
 * everything that was typed with a message on each field to fix.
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
import NewDnsMonitorView from "~/resources/views/dns-monitors/new-view";
import routes from "~/routes/web";

export namespace NewDnsMonitorPage {
	export interface Props {
		/** The submission the create action refused; omitted on a first visit. */
		submission?: FormSubmission;
	}
}

/**
 * Renders the whole document for the current request's team and signed-in viewer. The
 * apex-only limit reads as a polite status update, since it holds before the visitor does
 * anything, and an alert on load would cast a standing property of DNS as an error.
 */
export default function NewDnsMonitorPage(handle: Handle<NewDnsMonitorPage.Props>) {
	return () => {
		let ctx = getContext();
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this page renders");

		let { submission } = handle.props;
		return (
			<DocumentLayout
				assets={ctx.assets}
				title={`${ctx.team.name} · ${ctx.intl.t("page.createDnsMonitor.header.title")}`}
			>
				<AppShell
					team={ctx.team}
					currentPath={routes.app.team.dnsMonitors.new.href({ team: ctx.team.slug })}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					heading={ctx.intl.t("page.createDnsMonitor.header.title")}
					breadcrumbs={[
						{
							label: ctx.intl.t("app.layout.sidebar.navigation.items.dnsMonitors"),
							href: routes.app.team.dnsMonitors.index.href({ team: ctx.team.slug }),
						},
					]}
				>
					<NewDnsMonitorView submission={submission} team={ctx.team} intl={ctx.intl} />
				</AppShell>
			</DocumentLayout>
		);
	};
}
