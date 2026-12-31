/**
 * API keys list controller. Requires `requireUser` + `requireTeam` +
 * `requireAbility(abilities.apiKeys.read)`. Reads the one-time `newApiKey` session flash so a key just
 * created on this render (redirected from the create action) can be shown once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { requireAbility } from "@sdxc/authz/middleware/router";
import { PlusIcon } from "@sdxc/icons";
import { LinkButton } from "@sdxc/ui";
import { createAction } from "remix/router";
import { Session } from "remix/session";

import type { NewApiKey } from "~/resources/views/api-keys/list";

import { teamAccess } from "~/app/http/middleware/access";
import appShellData from "~/app/http/middleware/app-shell-data";
import { getViewer } from "~/app/http/middleware/auth";
import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import { MAX_API_KEYS_PER_TEAM } from "~/app/models/api-keys";
import abilities from "~/app/policies/abilities";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import ApiKeyListView from "~/resources/views/api-keys/list";
import routes from "~/routes/web";

/** The flash an API key action left for this page, shown as one toast. */
interface Toast {
	intent: "success" | "error";
	message: string;
}

/**
 * GET /app/:team/api-keys — the team's API keys list. CopyButton sits inside
 * an IntlProvider because its clientEntry island also renders server-side,
 * where intl(handle) needs an IntlProvider ancestor to resolve. Creating a key is offered
 * only while the team is under its key limit.
 */
export default createAction(routes.app.team.apiKeys.index, {
	middleware: [
		requireUser,
		requireTeam,
		appShellData(),
		teamAccess,
		requireAbility(abilities.apiKeys.read),
	],
	handler: async (ctx) => {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		let apiKeys = await ctx.models.apiKeys.inTeam(ctx.team.id).orderBy("created_at", "desc").all();
		let session = ctx.get(Session);
		let newApiKey = session?.get("newApiKey") as NewApiKey | undefined;
		let toast = session?.get("toast") as Toast | undefined;

		let t = ctx.intl.t;
		let newKeyHref = routes.app.team.apiKeys.new.href({ team: ctx.team.slug });
		let canCreate = apiKeys.length < MAX_API_KEYS_PER_TEAM;

		return ctx.render(
			<DocumentLayout
				assets={ctx.assets}
				title={ctx.intl.t("app.titles.apiKeys", { team: ctx.team.name })}
			>
				<AppShell
					team={ctx.team}
					currentPath={ctx.url.pathname}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					heading={t("page.apiKeys.header.title")}
					toast={toast}
					primaryAction={
						canCreate && apiKeys.length > 0 ? (
							<LinkButton href={newKeyHref}>
								<PlusIcon size={16} strokeWidth={1.5} />
								{t("page.apiKeys.header.action.create")}
							</LinkButton>
						) : undefined
					}
				>
					<ApiKeyListView
						apiKeys={apiKeys}
						newApiKey={newApiKey}
						team={ctx.team}
						intl={ctx.intl}
						locale={ctx.locale}
						now={Date.now()}
					/>
				</AppShell>
			</DocumentLayout>,
		);
	},
});
