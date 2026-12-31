/**
 * The page for a sign-in link this server cannot follow: it names an unregistered app, or
 * asks to return somewhere that app never registered. The person is told here, since the
 * link's own return address is exactly what cannot be trusted.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { SelectClient } from "~/database/schema";

import { admitLogo } from "~/app/http/responses/page-policy";
import { logoSrc } from "~/app/services/logo-url";
import DocumentLayout from "~/resources/layouts/document";
import BrokenLinkView from "~/resources/views/broken-link";

/**
 * Answers `404` with what the person can do next. Whoever runs the app finds the refused value
 * in this server's log, since it means nothing to the person who followed the link.
 *
 * @param client - The app the link is for, or `null` when this server does not know it.
 */
export function brokenLinkPage(ctx: AppContext, client: SelectClient | null) {
	let t = ctx.intl.t;
	let title = t("authorize.brokenLink.title");

	admitLogo(ctx, client && logoSrc(client));

	return ctx.render(
		<DocumentLayout assets={ctx.assets} title={title}>
			<BrokenLinkView
				app={client ? { name: client.name, logoUrl: logoSrc(client) } : undefined}
				title={title}
				description={
					client
						? t("authorize.brokenLink.redirect", { client: client.name })
						: t("authorize.brokenLink.client")
				}
			/>
		</DocumentLayout>,
		{ status: 404 },
	);
}
