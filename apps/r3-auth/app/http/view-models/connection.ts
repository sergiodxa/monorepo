/**
 * Words another provider's connected account for the page of the person it signs in and for the
 * administration of that person, so both name the same account by the same words.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { formatParts } from "@sdxc/dates";

import type { AppContext } from "~/app/initializers/router";
import type { Connection } from "~/app/models/connections";

import { providerName } from "~/config/providers";

/** An instant as a short date in the reader's language. */
function formatDate(epochMs: number, locale: string): string {
	return formatParts(new Date(epochMs), {
		locale,
		timeZone: "UTC",
		year: "numeric",
		month: "short",
		day: "numeric",
	})
		.map((part) => part.value)
		.join("");
}

/**
 * The account's own name, `null` for one connected before names were kept, and the sentences
 * that say when it was connected and last signed in with.
 */
export function describeConnection(ctx: Pick<AppContext, "intl" | "locale">, row: Connection) {
	let t = ctx.intl.t;
	let usedAt = row.last_used_at;

	return {
		provider: providerName(row.provider),
		account: row.account_name,
		connected: t("connections.connectedOn", { date: formatDate(row.created_at, ctx.locale) }),
		used:
			usedAt === null
				? t("connections.neverUsed")
				: t("connections.lastUsedOn", { date: formatDate(usedAt, ctx.locale) }),
	};
}
