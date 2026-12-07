/**
 * The response for an address no route claims, rendered as a page of this app
 * rather than a bare status line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import NotFoundView from "~/resources/views/not-found";

import { page } from "./page";

/** Renders the not-found page, naming the path that missed so a bad URL is visible. */
export default function defaultHandler(ctx: { url: URL; intl: I18n }) {
	return page(
		ctx.intl,
		ctx.intl.t("titles.notFound"),
		<NotFoundView path={ctx.url.pathname} />,
		404,
	);
}
