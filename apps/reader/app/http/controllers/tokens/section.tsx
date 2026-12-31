/**
 * What the pages about agent tokens read off a request: the address an agent is pointed at,
 * and what the last token action has to report on the settings page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { SectionNote } from "~/resources/views/settings/section-note";

import { hasMessage } from "~/app/services/message-keys";
import routes from "~/routes/web";

/** The query parameter the settings page reads the outcome of a token action out of. */
export const TOKEN_PARAM = "token";

/**
 * The address an agent is pointed at, absolute because a client configured with a path
 * alone has no host to send it to.
 *
 * @param ctx - The request being answered, whose origin the address is on.
 */
export function agentEndpoint(ctx: AppContext): string {
	return new URL(routes.mcp.index.href(), ctx.url).toString();
}

/**
 * The copy and tone for the outcome a token action redirected with, or `null` for an
 * ordinary view of the page or an outcome no message names.
 *
 * @param ctx - The request's dictionary and the query it arrived with.
 */
export function tokenNote(ctx: AppContext): SectionNote.Note | null {
	let outcome = ctx.url.searchParams.get(TOKEN_PARAM);
	if (outcome === null) return null;

	if (outcome === "revoked") {
		return { message: ctx.intl.t("agent.tokens.revoked"), color: "success" };
	}

	if (outcome === "missing") {
		return { message: ctx.intl.t("agent.tokens.missing"), color: "warning" };
	}

	if (!hasMessage("agent.tokens.refused", outcome)) return null;
	return { message: ctx.intl.t(`agent.tokens.refused.${outcome}`), color: "danger" };
}
