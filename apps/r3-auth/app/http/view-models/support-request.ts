/**
 * Words a support request for the two people who read it: the person it is about, in their
 * account, and the administrators, on that person's page. Both see the same dates and status,
 * so neither has to ask the other what was agreed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { SupportRequestDetail, SupportStatus } from "~/app/models/support-requests";
import type { SupportRequestItem } from "~/resources/components/support-request-item";

import { formatMoment } from "~/app/http/view-models/two-step";
import { supportStatus } from "~/app/models/support-requests";
import { logoSrc } from "~/app/services/logo-url";

/** A request ready to render, with what decides which controls it gets. */
export interface SupportRequestRow extends SupportRequestItem.Request {
	state: SupportStatus;
	adminId: string;
}

/** The badge color of each status; only one that gives access now is green. */
const STATUS_COLORS = {
	waiting: "brand",
	allowed: "success",
	declined: "neutral",
	ended: "neutral",
	expired: "neutral",
} as const satisfies Record<
	SupportStatus,
	NonNullable<SupportRequestItem.Request["status"]>["color"]
>;

/** Which sentence says what a request is to the person it is about. */
function titleOf(state: SupportStatus) {
	return state === "waiting" || state === "allowed" ? state : "past";
}

/** The date that matters next for a request, or `null` once it is over. */
function deadline(ctx: AppContext, request: SupportRequestDetail, state: SupportStatus) {
	if (state === "waiting") {
		return ctx.intl.t("support.facts.answerBy", {
			date: formatMoment(request.answer_by, ctx.locale),
		});
	}
	if (state === "allowed" && request.open_by !== null) {
		return ctx.intl.t("support.facts.openBy", { date: formatMoment(request.open_by, ctx.locale) });
	}
	return null;
}

/** When the app was last opened on a request, or `null` for one that never could be. */
function visited(ctx: AppContext, { allowed_at, last_opened_at }: SupportRequestDetail) {
	if (allowed_at === null) return null;
	return last_opened_at === null
		? ctx.intl.t("support.facts.neverOpened")
		: ctx.intl.t("support.facts.lastOpened", { date: formatMoment(last_opened_at, ctx.locale) });
}

/**
 * Shapes one request for a list. The person's own list is headed by status, so only a request
 * that is over carries one there.
 *
 * @param reader - Whether the person it is about reads it, or an administrator.
 */
export function toSupportRow(
	ctx: AppContext,
	request: SupportRequestDetail,
	reader: "subject" | "admin",
): SupportRequestRow {
	let t = ctx.intl.t;
	let state = supportStatus(request, Date.now());
	let app = request.client?.name ?? request.client_id;
	let admin = request.admin?.display_name ?? request.admin_id;

	return {
		id: request.id,
		state,
		adminId: request.admin_id,
		app,
		logoUrl: request.client ? logoSrc(request.client) : null,
		title: reader === "subject" ? t(`support.titles.${titleOf(state)}`, { admin, app }) : app,
		reason: request.reason,
		facts: [
			reader === "admin" ? t("support.facts.askedBy", { admin }) : null,
			t(`support.access.${request.access === "change" ? "change" : "view"}`),
			deadline(ctx, request, state),
			visited(ctx, request),
		].filter((fact) => fact !== null),
		status:
			reader === "subject" && titleOf(state) !== "past"
				? null
				: { label: t(`support.status.${state}`), color: STATUS_COLORS[state] },
	};
}
