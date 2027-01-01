/**
 * Shows a person who ran out of attempts a page that says to wait. Every limited endpoint
 * refuses with the same published JSON, which API clients read; a browser opening a page or
 * sending a form asks for HTML, and gets this page under the same status and headers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { I18n } from "@sdxc/i18n";
import type { RemixNode } from "remix/component";
import type { Renderer } from "remix/middleware/render";
import type { Middleware, RequestContext } from "remix/router";

import DocumentLayout from "~/resources/layouts/document";
import NoticeView from "~/resources/views/notice";

/** The slice of request context this page reads. */
interface PageContext extends RequestContext {
	render: Renderer<RemixNode>;
	intl: I18n;
	assets: DocumentAssets;
}

/** Headers that describe the refusal's own body, which the page replaces. */
const BODY_HEADERS = ["content-type", "content-length"];

/** Installed right after the renderer, so the page gets this request's assets and language. */
export default function limitedPage(): Middleware {
	return async (ctx, next) => {
		let refusal = await next();
		if (refusal.status !== 429) return refusal;
		if (!ctx.request.headers.get("accept")?.includes("text/html")) return refusal;

		let { intl, assets, render } = ctx as PageContext;
		let title = intl.t("limited.title");
		let page = await render(
			<DocumentLayout assets={assets} title={title}>
				<NoticeView title={title} description={intl.t("limited.description")} action={null} />
			</DocumentLayout>,
			{ status: refusal.status },
		);

		for (let [name, value] of refusal.headers) {
			if (!BODY_HEADERS.includes(name)) page.headers.set(name, value);
		}
		return page;
	};
}
