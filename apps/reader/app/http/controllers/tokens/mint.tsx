/**
 * Minting for `POST /settings/tokens`: signs one token for this reader, writes the row
 * describing it, and shows the value once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import * as s from "remix/data-schema";
import * as f from "remix/data-schema/form-data";
import { createAction } from "remix/router";

import { chrome } from "~/app/http/controllers/chrome";
import { agentEndpoint, TOKEN_PARAM } from "~/app/http/controllers/tokens/section";
import { TOKEN_NAME_FIELD, TOKEN_SCOPE_FIELD } from "~/app/http/fields";
import { getViewer } from "~/app/http/middleware/auth";
import requireUser from "~/app/http/middleware/require-user";
import { mintAgentToken } from "~/app/mcp/token";
import { userStore } from "~/app/models/user-store";
import AppLayout from "~/resources/layouts/app";
import MintedToken from "~/resources/views/settings/minted-token";
import SettingsPage from "~/resources/views/settings/settings";
import routes from "~/routes/web";

/** The name and the scope, both defaulted so an absent field is refused by the store. */
const MintForm = f.object({
	[TOKEN_NAME_FIELD]: f.field(s.defaulted(s.string(), "")),
	[TOKEN_SCOPE_FIELD]: f.field(s.defaulted(s.string(), "read")),
});

/** POST /settings/tokens — signs a token, writes its row, and shows it once. */
export default createAction(routes.tokens.create, {
	middleware: [requireUser],
	async handler(ctx) {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		let submitted = s.parse(MintForm, ctx.formData);

		/**
		 * Signed before the row is written, because the row is written from what the signing
		 * produced: the id the payload names, and a digest of the signature over it.
		 */
		let minted = await mintAgentToken(viewer.id);

		let store = userStore(viewer.id);
		let written = await store.createAgentToken({
			id: minted.tokenId,
			name: submitted[TOKEN_NAME_FIELD] ?? "",
			scope: submitted[TOKEN_SCOPE_FIELD] ?? "read",
			hash: minted.hash,
		});

		if (!written.ok) {
			return redirect(`${routes.settings.href()}?${TOKEN_PARAM}=${written.reason}`, {
				status: redirect.Status.SeeOther,
			});
		}

		ctx.log.note("mcp.token", {
			tokenId: written.token.id,
			scope: written.token.scope,
			action: "minted",
		});

		let entitlement = await store.entitlement();

		return ctx.render(
			<AppLayout
				assets={ctx.assets}
				documentTitle={ctx.intl.t("agent.minted.title")}
				heading={ctx.intl.t("agent.minted.heading")}
				locale={ctx.locale}
				{...await chrome(ctx)}
			>
				<SettingsPage intl={ctx.intl} current="agents" filters={entitlement.can.rules.apply}>
					<MintedToken intl={ctx.intl} token={minted.token} endpoint={agentEndpoint(ctx)} />
				</SettingsPage>
			</AppLayout>,
		);
	},
});
