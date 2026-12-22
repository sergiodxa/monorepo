/**
 * Form actions for HTTP monitor create/update/delete/play. Create and update redraw their
 * form with the submitted values and per-field issues when validation fails; every action
 * that succeeds flashes a toast and redirects to the monitor (or list).
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RegisteredAccess } from "@sdxc/authz";
import type { Translate } from "@sdxc/i18n";
import type { JobEnqueuer } from "@sdxc/jobs";

import { redirect } from "@sdxc/http/response";
import { notFound } from "@sdxc/http/response/html";
import { ok } from "@sdxc/http/response/json";
import { isFailure, unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";
import { validate } from "@sdxc/validate";
import * as s from "remix/data-schema";
import * as f from "remix/data-schema/form-data";
import { createAction } from "remix/router";
import { Session } from "remix/session";

import type { FormSubmission } from "~/app/http/validators/form-submission";
import type { PrefixedKey } from "~/app/services/prefixed-translate";

import { getViewer } from "~/app/http/middleware/auth";
import { issueField, translateIssues } from "~/app/http/validators/form-submission";
import { CreateMonitorSchema, UpdateMonitorSchema } from "~/app/http/validators/monitor";
import jobs from "~/app/jobs";
import abilities from "~/app/policies/abilities";
import { flashFirstMonitor } from "~/app/services/first-monitor";
import { trackSecondMonitorCreated } from "~/app/services/funnel-events";
import EditMonitorPage from "~/resources/views/monitors/edit-page";
import NewMonitorPage from "~/resources/views/monitors/new-page";
import routes from "~/routes/web";

/**
 * The monitor count that means a team came back and added one — see
 * {@link trackSecondMonitorCreated} for why the second and not the first.
 */
const ACTIVATION_MONITOR_COUNT = 2;

const MonitorIdSchema = f.object({ monitor_id: f.field(s.string()) });

/** The `page.monitorForm.errors` key per field the create and update forms can flag. */
const ISSUE_KEYS: Record<string, Exclude<PrefixedKey<"page.monitorForm.errors">, "importUrls">> = {
	name: "name",
	url: "url",
	expected_status: "expectedStatus",
	interval_seconds: "interval",
	location_hint: "region",
};

/**
 * A refused submission as the form page draws it again: the body as posted and one
 * translated message per field the schema named. An issue on any other field (the hidden
 * `monitor_id`) names no visible field and is left out.
 */
function monitorSubmission(
	t: Translate,
	values: FormData,
	issues: ReadonlyArray<{
		message: string;
		path?: ReadonlyArray<PropertyKey | { key: PropertyKey }>;
	}>,
): FormSubmission {
	let visible = issues.filter((issue) => {
		let field = issueField(issue);
		return field !== undefined && field in ISSUE_KEYS;
	});

	return {
		values,
		issues: translateIssues(visible, (field) => {
			let key = ISSUE_KEYS[field ?? ""];
			return { field, message: key === undefined ? "" : t(`page.monitorForm.errors.${key}`) };
		}),
	};
}

/**
 * Enqueues an on-demand check for a monitor, settling billing here so a queued check is
 * always one that's allowed to run. `checks.run` **fails open**: only a subscription
 * known to be `inactive` refuses.
 *
 * @returns Whether the check was enqueued, which is what lets the caller tell the visitor their check is going to happen.
 */
async function ping(
	access: RegisteredAccess,
	enqueuer: JobEnqueuer,
	monitorId: string,
): Promise<boolean> {
	await access.load(abilities.checks.run);
	if (!access.can(abilities.checks.run)) return false;

	await enqueuer.enqueue(jobs.checkHttp, {
		id: `${monitorId}:manual:${generateUUID()}`,
		monitorId,
		scheduledAt: Date.now(),
	});
	return true;
}

/**
 * POST /actions/:team/create-monitor. The first check is skipped without a
 * subscription, like every check.
 */
export const createMonitor = createAction(routes.actions.monitor.http.create, async (ctx) => {
	let result = await validate(ctx.formData, CreateMonitorSchema);
	let session = ctx.get(Session);
	let viewer = getViewer();
	if (!viewer) throw new Error("requireUser must run before this handler");

	if (isFailure(result)) {
		return ctx.render(
			<NewMonitorPage
				submission={monitorSubmission(ctx.intl.t, ctx.formData, result.error.issues)}
			/>,
			{ status: 422 },
		);
	}

	let monitor = unwrap(
		await ctx.models.monitors.create({
			team_id: ctx.team.id,
			author_id: viewer.id,
			...result.data,
		}),
	);
	let queued = await ping(ctx.access, ctx.jobs, monitor.id);

	/**
	 * Counted after creation, so the number is the team's total including this one, and
	 * compared for equality rather than `>=` so the event fires exactly once per team no
	 * matter how many monitors they go on to add.
	 */
	let monitorCount = await ctx.models.monitors.inTeam(ctx.team.id).count();
	if (monitorCount === ACTIVATION_MONITOR_COUNT) {
		trackSecondMonitorCreated(ctx.log, {
			teamId: ctx.team.id,
			authorId: viewer.id,
			monitorType: "http",
			monitorCount,
		});
	}

	flashFirstMonitor(session, { monitorId: monitor.id, queued, monitorCount });
	session?.flash("toast", {
		intent: "success",
		message: ctx.intl.t("actions.createMonitor.success", { name: monitor.name }),
	});
	return redirect(
		routes.app.team.monitors.show.href({ team: ctx.team.slug, monitorId: monitor.id }),
		{ status: redirect.Status.SeeOther },
	);
});

/**
 * POST /actions/:team/update-monitor. A failed submission redraws the edit page of the monitor
 * it names, and 404s when that monitor isn't the team's, as a valid one does.
 */
export const updateMonitor = createAction(routes.actions.monitor.http.update, async (ctx) => {
	let result = await validate(ctx.formData, UpdateMonitorSchema);
	let session = ctx.get(Session);

	if (isFailure(result)) {
		let monitorId = ctx.formData.get("monitor_id");
		let monitor =
			typeof monitorId === "string"
				? await ctx.models.monitors.inTeam(ctx.team.id).find(monitorId)
				: null;
		if (!monitor) return notFound("Not Found");

		await ctx.access.load(abilities.monitors.delete);
		let contentChecks = await ctx.models.contentChecks.ofMonitor(monitor.id).all();
		return ctx.render(
			<EditMonitorPage
				monitor={monitor}
				canDelete={ctx.access.can(abilities.monitors.delete)}
				contentChecks={contentChecks}
				submission={monitorSubmission(ctx.intl.t, ctx.formData, result.error.issues)}
			/>,
			{ status: 422 },
		);
	}

	let { monitor_id, ...changes } = result.data;
	let existing = await ctx.models.monitors.inTeam(ctx.team.id).find(monitor_id);
	if (!existing) return notFound("Not Found");

	unwrap(await ctx.models.monitors.update(monitor_id, changes));

	session?.flash("toast", {
		intent: "success",
		message: ctx.intl.t("actions.updateMonitor.success", { name: changes.name }),
	});
	return redirect(
		routes.app.team.monitors.show.href({ team: ctx.team.slug, monitorId: monitor_id }),
		{
			status: redirect.Status.SeeOther,
		},
	);
});

/** DELETE /actions/:team/delete-monitor */
export const deleteMonitor = createAction(routes.actions.monitor.http.delete, async (ctx) => {
	let result = await validate(ctx.formData, MonitorIdSchema);
	let session = ctx.get(Session);

	if (isFailure(result)) {
		return redirect(routes.app.team.monitors.index.href({ team: ctx.team.slug }), {
			status: redirect.Status.SeeOther,
		});
	}

	let existing = await ctx.models.monitors.inTeam(ctx.team.id).find(result.data.monitor_id);
	if (!existing) return notFound("Not Found");

	unwrap(await ctx.models.monitors.delete(existing.id));

	session?.flash("toast", {
		intent: "success",
		message: ctx.intl.t("actions.deleteMonitor.success", { name: existing.name }),
	});
	return redirect(routes.app.team.monitors.index.href({ team: ctx.team.slug }), {
		status: redirect.Status.SeeOther,
	});
});

/**
 * POST /actions/:team/play-monitor — triggers an on-demand check. The toast reflects
 * whether the check was actually queued, since nothing runs without a subscription.
 */
export const playMonitor = createAction(routes.actions.monitor.http.play, async (ctx) => {
	let result = await validate(ctx.formData, MonitorIdSchema);
	let session = ctx.get(Session);

	if (isFailure(result)) {
		return redirect(routes.app.team.monitors.index.href({ team: ctx.team.slug }), {
			status: redirect.Status.SeeOther,
		});
	}

	let monitor = await ctx.models.monitors.inTeam(ctx.team.id).find(result.data.monitor_id);
	if (!monitor) return notFound("Not Found");

	let queued = await ping(ctx.access, ctx.jobs, monitor.id);

	/**
	 * A JSON caller is a hydrated page that won't navigate, so the outcome goes in the
	 * body instead of a redirect and flash that would surface on some later, unrelated
	 * navigation. The status returned is the baseline before the queued check runs.
	 */
	if (ctx.request.headers.get("accept")?.includes("application/json")) {
		return ok({ queued, status: monitor.last_status, checkedAt: monitor.last_checked_at });
	}

	session?.flash(
		"toast",
		queued
			? {
					intent: "success",
					message: ctx.intl.t("actions.checks.queued", { name: monitor.name }),
				}
			: { intent: "error", message: ctx.intl.t("actions.checks.subscriptionRequired") },
	);
	return redirect(
		routes.app.team.monitors.show.href({ team: ctx.team.slug, monitorId: monitor.id }),
		{ status: redirect.Status.SeeOther },
	);
});
