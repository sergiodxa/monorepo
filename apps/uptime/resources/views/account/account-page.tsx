/**
 * The account page: the viewer's profile, language, emails, teams, data export and account
 * deletion, laid out as a settings area inside the URL team's shell. Drawn by the account
 * route and again by the create-team action when it refuses a name, with that dialog open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { getContext } from "remix/middleware/async-context";

import type { FormSubmission } from "~/app/http/validators/form-submission";
import type { AccountOverview } from "~/app/services/account-overview";

import { accountPortalUrl } from "~/app/services/account-portal";
import { getViewer } from "~/app/services/viewer";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import AccountView from "~/resources/views/account/account-view";
import routes from "~/routes/web";

/** The flash an account action left for this page, shown as one toast. */
export interface AccountToast {
	intent: "success" | "error";
	message: string;
}

export namespace AccountPage {
	export interface Props {
		/** What the page shows, read through `loadAccountOverview`. */
		overview: AccountOverview;
		/** The flash an account action left for this page, shown as one toast. */
		toast?: AccountToast;
		/** The team the create-team action refused, which opens its dialog on load. */
		createTeamSubmission?: FormSubmission;
	}
}

/** Renders the whole document for the current request's team and signed-in viewer. */
export default function AccountPage(handle: Handle<AccountPage.Props>) {
	return () => {
		let ctx = getContext();
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this page renders");
		let { overview, toast, createTeamSubmission } = handle.props;

		let t = ctx.intl.t;
		let accountHref = routes.app.team.account.href({ team: ctx.team.slug });

		return (
			<DocumentLayout
				assets={ctx.assets}
				title={`${ctx.team.name} · ${t("page.account.header.title")}`}
			>
				<AppShell
					team={ctx.team}
					currentPath={accountHref}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					heading={t("page.account.header.title")}
					toast={toast}
				>
					<AccountView
						overview={overview}
						viewer={viewer}
						portalHref={accountPortalUrl(new URL(accountHref, ctx.url))}
						createTeamSubmission={createTeamSubmission}
						team={ctx.team}
						intl={ctx.intl}
						locale={ctx.locale}
					/>
				</AppShell>
			</DocumentLayout>
		);
	};
}
