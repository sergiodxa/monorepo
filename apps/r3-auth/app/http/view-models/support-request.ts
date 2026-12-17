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
import type { AppScope } from "~/app/services/app-scopes";
import type { SupportNotice } from "~/resources/components/support-notice";
import type { SupportRequestItem } from "~/resources/components/support-request-item";

import { formatMoment } from "~/app/http/view-models/two-step";
import { supportStatus } from "~/app/models/support-requests";
import { scopeLabels } from "~/app/services/app-scopes";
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

/** Everything a request asked for, so the record stays whole after its app stops offering some. */
function everAsked(offered: AppScope[], scope: string): string[] {
	let words = new Map(offered.map(({ name, label }) => [name, label]));
	return scope.split(" ").map((name) => words.get(name) ?? name);
}

/**
 * Shapes one request for a list. The person's own list is headed by status, so only a request
 * that is over carries one there.
 *
 * @param reader - Whether the person it is about reads it, or an administrator.
 * @param offered - The permissions its app offers now; a request that is over names any other as the app does.
 */
export function toSupportRow(
	ctx: AppContext,
	request: SupportRequestDetail,
	reader: "subject" | "admin",
	offered: AppScope[],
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
			deadline(ctx, request, state),
			visited(ctx, request),
		].filter((fact) => fact !== null),
		permissions:
			titleOf(state) === "past"
				? everAsked(offered, request.scope)
				: scopeLabels(offered, request.scope),
		status:
			reader === "subject" && titleOf(state) !== "past"
				? null
				: { label: t(`support.status.${state}`), color: STATUS_COLORS[state] },
	};
}

/**
 * Words the notice for the requests a person has to answer, or `null` with none waiting.
 *
 * @param requests - The waiting ones, the first to close leading.
 */
export function toSupportNotice(
	ctx: AppContext,
	requests: SupportRequestDetail[],
): SupportNotice.Props | null {
	let first = requests.at(0);
	if (!first) return null;

	let t = ctx.intl.t;
	let date = formatMoment(first.answer_by, ctx.locale);
	let action = t("support.waiting.action");
	if (requests.length > 1) {
		return {
			title: t("support.waiting.many", { count: requests.length }),
			description: t("support.waiting.manyDescription", { date }),
			action,
		};
	}
	return {
		title: t("support.titles.waiting", {
			admin: first.admin?.display_name ?? first.admin_id,
			app: first.client?.name ?? first.client_id,
		}),
		description: t("support.waiting.description", { date }),
		action,
	};
}
