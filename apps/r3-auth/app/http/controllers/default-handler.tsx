/**
 * The router's fallback handler: a URL beyond this server's routes gets the localized
 * 404 document, so a mistyped endpoint stays legible.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { I18n } from "@sdxc/i18n";
import type { RemixNode } from "remix/component";
import type { Renderer } from "remix/middleware/render";

import NotFoundViewModel from "~/app/http/view-models/not-found";
import DocumentLayout from "~/resources/layouts/document";
import NoticeView from "~/resources/views/notice";
import routes from "~/routes/web";

/** The slice of request context this handler reads. */
interface NotFoundContext {
	render: Renderer<RemixNode>;
	intl: I18n;
	assets: DocumentAssets;
}

/** Responds `404` with the localized not-found document. */
export default function defaultHandler(ctx: NotFoundContext) {
	let props = NotFoundViewModel.default({
		title: ctx.intl.t("splat.notFound.title"),
		description: ctx.intl.t("splat.notFound.description"),
	});
	return ctx.render(
		<DocumentLayout assets={ctx.assets} title={props.title}>
			<NoticeView
				{...props}
				action={{
					label: ctx.intl.t("splat.notFound.action"),
					href: routes.account.profile.href(),
				}}
			/>
		</DocumentLayout>,
		{ status: 404 },
	);
}
