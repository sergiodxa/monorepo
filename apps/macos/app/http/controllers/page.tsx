/**
 * Turns a document into the HTML response every page returns. The cache header
 * is `no-store` because the note list changes in memory and a cached GET would
 * show the list from before the last submit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { RemixNode } from "remix/component";

import { IntlProvider } from "@sdxc/i18n/ui";
import { renderToString } from "remix/component/server";
import { createHtmlResponse } from "remix/response/html";
import { createRedirectResponse } from "remix/response/redirect";

import Document from "~/resources/views/document";

/**
 * Renders `children` inside the shared document and answers with that HTML, every
 * component reading the request's translator and the document taking its language.
 *
 * @param intl The request's translator, `ctx.intl`.
 * @param title The document title.
 * @param children The page content.
 * @param status The HTTP status. Defaults to 200.
 */
export async function page(
	intl: I18n,
	title: string,
	children: RemixNode,
	status = 200,
): Promise<Response> {
	let html = await renderToString(
		<IntlProvider intl={intl}>
			<Document title={title}>{children}</Document>
		</IntlProvider>,
	);
	return createHtmlResponse(html, {
		status,
		headers: { "cache-control": "no-store" },
	});
}

/**
 * A 303 back to `path` after a form post, so a refresh shows the page instead of
 * posting again. `request` supplies the origin the window addressed.
 */
export function redirectTo(request: Request, path: string): Response {
	return createRedirectResponse(new URL(path, request.url), {
		status: 303,
		headers: { "cache-control": "no-store" },
	});
}
