/**
 * The team settings page: a section nav of in-page anchors beside the team's profile, members,
 * invites, domains, billing and danger zone. Drawn by the settings route and again by the
 * profile, invite and domain actions when they refuse a submission, with the refused dialog
 * open and every typed character in place beside the field to fix.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { getContext } from "remix/middleware/async-context";

import type { FormSubmission } from "~/app/http/validators/form-submission";
import type { TeamSettings } from "~/app/services/team-settings";

import { getViewer } from "~/app/services/viewer";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import TeamSettingsView from "~/resources/views/settings/settings-view";
import routes from "~/routes/web";

/** The flash a team action left for this page, shown as one toast. */
export interface TeamSettingsToast {
	intent: "success" | "error";
	message: string;
}

export namespace TeamSettingsPage {
	export interface Props {
		/** What the page lists, read through `loadTeamSettings`. */
		settings: TeamSettings;
		/** The flash a team action left for this page, shown as one toast. */
		toast?: TeamSettingsToast;
		/** The profile form the update-team action refused; omitted on a first visit. */
		profileSubmission?: FormSubmission;
		/** The invite the create-invite action refused, which opens its dialog on load. */
		inviteSubmission?: FormSubmission;
		/** The domain the add-domain action refused, which opens its dialog on load. */
		domainSubmission?: FormSubmission;
	}
}

/** Renders the whole document for the current request's team and signed-in viewer. */
export default function TeamSettingsPage(handle: Handle<TeamSettingsPage.Props>) {
	return () => {
		let ctx = getContext();
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this page renders");
		let { settings, toast, profileSubmission, inviteSubmission, domainSubmission } = handle.props;

		let t = ctx.intl.t;
		let team = ctx.team;

		return (
			<DocumentLayout
				assets={ctx.assets}
				title={`${team.name} · ${t("page.settings.header.title")}`}
			>
				<AppShell
					team={team}
					currentPath={routes.app.team.settings.href({ team: team.slug })}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					heading={t("page.settings.header.title")}
					toast={toast}
				>
					<TeamSettingsView
						settings={settings}
						team={team}
						viewer={viewer}
						profileSubmission={profileSubmission}
						inviteSubmission={inviteSubmission}
						domainSubmission={domainSubmission}
						intl={ctx.intl}
						locale={ctx.locale}
					/>
				</AppShell>
			</DocumentLayout>
		);
	};
}
