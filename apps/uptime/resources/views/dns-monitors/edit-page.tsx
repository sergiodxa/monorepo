/**
 * The edit DNS monitor page, drawn by the edit route and again by the update and zone-file
 * import actions when they refuse a submission, so a rejected form comes back holding what
 * was typed or pasted with a message on each field to fix. Deleting sits last, in its own danger zone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { getContext } from "remix/middleware/async-context";

import type { FormSubmission } from "~/app/http/validators/form-submission";
import type { SelectDnsMonitor } from "~/database/schema";

import { getViewer } from "~/app/services/viewer";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import EditDnsMonitorView from "~/resources/views/dns-monitors/edit-view";
import routes from "~/routes/web";

export namespace EditDnsMonitorPage {
	export interface Props {
		monitor: SelectDnsMonitor;
		/** Whether the viewer may delete monitors, which decides whether the danger zone renders. */
		canDelete: boolean;
		/** The settings submission the update action refused; omitted on a first visit. */
		submission?: FormSubmission;
		/** The zone-file paste the import action refused, kept so the paste is never lost. */
		zoneFileSubmission?: FormSubmission;
	}
}

/**
 * Renders the whole document for the current request's team and signed-in viewer. Importing a
 * zone file re-runs discovery over its names while keeping whatever a visitor already decided
 * about each already-tracked record.
 */
export default function EditDnsMonitorPage(handle: Handle<EditDnsMonitorPage.Props>) {
	return () => {
		let ctx = getContext();
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this page renders");

		let { monitor, canDelete, submission, zoneFileSubmission } = handle.props;
		let monitorParams = { team: ctx.team.slug, monitorId: monitor.id };
		let showHref = routes.app.team.dnsMonitors.show.href(monitorParams);
		return (
			<DocumentLayout
				assets={ctx.assets}
				title={`${ctx.team.name} · ${ctx.intl.t("page.editMonitor.header.named", {
					name: monitor.name,
				})}`}
			>
				<AppShell
					team={ctx.team}
					currentPath={routes.app.team.dnsMonitors.edit.href(monitorParams)}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					heading={ctx.intl.t("page.editDnsMonitor.header.title")}
					breadcrumbs={[
						{
							label: ctx.intl.t("app.layout.sidebar.navigation.items.dnsMonitors"),
							href: routes.app.team.dnsMonitors.index.href({ team: ctx.team.slug }),
						},
						{ label: monitor.name, href: showHref },
					]}
				>
					<EditDnsMonitorView
						monitor={monitor}
						canDelete={canDelete}
						submission={submission}
						zoneFileSubmission={zoneFileSubmission}
						team={ctx.team}
						intl={ctx.intl}
						locale={ctx.locale}
					/>
				</AppShell>
			</DocumentLayout>
		);
	};
}
