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
import DocumentLayout from "~/resources/layouts/document";
import BrokenLinkView from "~/resources/views/broken-link";

/** Either the app is unknown, or it is known and the return address is not. */
export type BrokenLink =
	| { reason: "client"; clientId: string }
	| { reason: "redirect"; client: SelectClient; redirectUri: string };

/** Answers `404` with what is wrong and the value whoever runs the app has to correct. */
export function brokenLinkPage(ctx: AppContext, link: BrokenLink) {
	let t = ctx.intl.t;
	let known = link.reason === "redirect" ? link.client : null;
	let title = t("authorize.brokenLink.title");

	admitLogo(ctx, known?.logo_url ?? null);

	return ctx.render(
		<DocumentLayout assets={ctx.assets} title={title}>
			<BrokenLinkView
				app={known ? { name: known.name, logoUrl: known.logo_url } : undefined}
				title={title}
				description={
					known
						? t("authorize.brokenLink.redirect", { client: known.name })
						: t("authorize.brokenLink.client")
				}
				help={t("authorize.brokenLink.help")}
				detail={
					link.reason === "redirect"
						? { label: t("authorize.brokenLink.redirectUri"), value: link.redirectUri }
						: { label: t("authorize.brokenLink.clientId"), value: link.clientId }
				}
			/>
		</DocumentLayout>,
		{ status: 404 },
	);
}
