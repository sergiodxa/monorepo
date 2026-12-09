/**
 * Form actions for status-page create/update/delete and theme saves. A refused submission
 * renders its form again with every posted value and what to fix, answered as 422; a theme
 * is stored only once every template parses, checks and renders sample data.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";

import { redirect } from "@sdxc/http/response";
import { notFound } from "@sdxc/http/response/html";
import { isFailure, unwrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createAction } from "remix/router";
import { Session } from "remix/session";

import type { FormSubmission } from "~/app/http/validators/form-submission";

import { translateIssues } from "~/app/http/validators/form-submission";
import {
	CreateStatusPageSchema,
	StatusPageIdSchema,
	UpdateStatusPageSchema,
	UpdateStatusPageThemeSchema,
} from "~/app/http/validators/status-page";
import { TAGS } from "~/app/initializers/cache";
import { listScopeMonitors } from "~/app/services/scope-monitors";
import { compileThemeFields } from "~/app/services/status-page-theme";
import { themeComponents } from "~/resources/views/status-pages/theme-components";
import routes from "~/routes/web";

/** The fields the form can flag; an issue elsewhere reads as the form's own. */
const ISSUE_FIELDS = ["name", "slug", "title"] as const;

/** Whether `field` is one the form flags under its own input. */
function isIssueField(field: string | undefined): field is (typeof ISSUE_FIELDS)[number] {
	return ISSUE_FIELDS.some((issueField) => issueField === field);
}

/** The submission as the form page renders it again, each schema issue in the page's own words. */
function pageSubmission(
	t: Translate,
	values: FormData,
	issues: ReadonlyArray<{
		message: string;
		path?: ReadonlyArray<PropertyKey | { key: PropertyKey }>;
	}>,
): FormSubmission {
	return {
		values,
		issues: translateIssues(issues, (field) =>
			isIssueField(field)
				? { field, message: t(`page.statusPages.form.issues.${field}`) }
				: { field: undefined, message: t("page.statusPages.form.issues.generic") },
		),
	};
}

/** The issue a slug another page already uses renders under the slug field. */
function slugTaken(t: Translate, values: FormData): FormSubmission {
	return {
		values,
		issues: [{ message: t("page.statusPages.form.issues.slugTaken"), path: ["slug"] }],
	};
}

/** POST /actions/:team/create-status-page */
export const createStatusPage = createAction(routes.actions.statusPage.create, async (ctx) => {
	let result = await validate(ctx.formData, CreateStatusPageSchema);
	let session = ctx.get(Session);

	/** Renders the new-page form again, answered as 422, loading the page only on this path. */
	let sendBack = async (submission: FormSubmission) => {
		let [{ default: NewStatusPagePage }, scopeGroups] = await Promise.all([
			import("~/resources/views/status-pages/new-page"),
			listScopeMonitors(ctx.models, ctx.team.id),
		]);
		return ctx.render(<NewStatusPagePage scopeGroups={scopeGroups} submission={submission} />, {
			status: 422,
		});
	};

	if (isFailure(result)) {
		return sendBack(pageSubmission(ctx.intl.t, ctx.formData, result.error.issues));
	}

	let {
		monitor_ids,
		dns_monitor_ids,
		tcp_monitor_ids,
		flow_monitor_ids,
		cron_job_ids,
		description,
		logo_url,
		...values
	} = result.data;

	if (await ctx.models.statusPages.isSlugTaken(values.slug)) {
		return sendBack(slugTaken(ctx.intl.t, ctx.formData));
	}

	let page = unwrap(
		await ctx.models.statusPages.create({
			...values,
			team_id: ctx.team.id,
			description: description || null,
			logo_url: logo_url || null,
			custom_domain: null,
		}),
	);

	await Promise.all([
		ctx.models.statusPages.setMonitors(page.id, monitor_ids),
		ctx.models.statusPages.setDnsMonitors(page.id, dns_monitor_ids),
		ctx.models.statusPages.setTcpMonitors(page.id, tcp_monitor_ids),
		ctx.models.statusPages.setFlowMonitors(page.id, flow_monitor_ids),
		ctx.models.statusPages.setCronJobs(page.id, cron_job_ids),
	]);

	session?.flash("toast", {
		intent: "success",
		message: ctx.intl.t("page.statusPages.toasts.created", { name: page.name }),
	});
	return redirect(routes.app.team.statusPages.index.href({ team: ctx.team.slug }), {
		status: redirect.Status.SeeOther,
	});
});

/** POST /actions/:team/update-status-page */
export const updateStatusPage = createAction(routes.actions.statusPage.update, async (ctx) => {
	let result = await validate(ctx.formData, UpdateStatusPageSchema);
	let session = ctx.get(Session);

	let statusPageId = isFailure(result)
		? ctx.formData.get("status_page_id")
		: result.data.status_page_id;
	let existing =
		typeof statusPageId === "string"
			? await ctx.models.statusPages.inTeam(ctx.team.id).where({ id: statusPageId }).first()
			: null;
	if (!existing) return notFound("Not Found");

	/** Renders this page's edit form again, answered as 422, loading the page only on this path. */
	let sendBack = async (submission: FormSubmission) => {
		let [{ default: EditStatusPagePage }, scopeGroups, attachedIds] = await Promise.all([
			import("~/resources/views/status-pages/edit-page"),
			listScopeMonitors(ctx.models, ctx.team.id),
			ctx.models.statusPages.getAttachedIds(existing.id),
		]);
		return ctx.render(
			<EditStatusPagePage
				page={existing}
				scopeGroups={scopeGroups}
				attachedIds={attachedIds}
				submission={submission}
			/>,
			{ status: 422 },
		);
	};

	if (isFailure(result)) {
		return sendBack(pageSubmission(ctx.intl.t, ctx.formData, result.error.issues));
	}

	let {
		status_page_id,
		monitor_ids,
		dns_monitor_ids,
		tcp_monitor_ids,
		flow_monitor_ids,
		cron_job_ids,
		description,
		logo_url,
		...values
	} = result.data;

	if (await ctx.models.statusPages.isSlugTaken(values.slug, status_page_id)) {
		return sendBack(slugTaken(ctx.intl.t, ctx.formData));
	}

	unwrap(
		await ctx.models.statusPages.update(status_page_id, {
			...values,
			description: description || null,
			logo_url: logo_url || null,
		}),
	);

	await Promise.all([
		ctx.models.statusPages.setMonitors(status_page_id, monitor_ids),
		ctx.models.statusPages.setDnsMonitors(status_page_id, dns_monitor_ids),
		ctx.models.statusPages.setTcpMonitors(status_page_id, tcp_monitor_ids),
		ctx.models.statusPages.setFlowMonitors(status_page_id, flow_monitor_ids),
		ctx.models.statusPages.setCronJobs(status_page_id, cron_job_ids),
	]);

	ctx.cache.purgeLater(TAGS.statusPage(existing.slug), TAGS.statusPage(values.slug));

	session?.flash("toast", {
		intent: "success",
		message: ctx.intl.t("page.statusPages.toasts.updated", { name: values.name }),
	});
	return redirect(routes.app.team.statusPages.index.href({ team: ctx.team.slug }), {
		status: redirect.Status.SeeOther,
	});
});

/**
 * POST /actions/:team/update-status-page-theme — compiles the posted theme and stores it with
 * its source; any problem leaves the stored theme as it was and lists every problem found.
 */
export const updateStatusPageTheme = createAction(
	routes.actions.statusPage.updateTheme,
	async (ctx) => {
		let result = await validate(ctx.formData, UpdateStatusPageThemeSchema);
		if (isFailure(result)) return notFound("Not Found");
		let { status_page_id, theme_enabled, layout, partial_name, partial_source } = result.data;

		let existing = await ctx.models.statusPages
			.inTeam(ctx.team.id)
			.where({ id: status_page_id })
			.first();
		if (!existing) return notFound("Not Found");

		let compiled = compileThemeFields(
			{ layout, names: partial_name, sources: partial_source },
			themeComponents(ctx.intl.t),
			ctx.intl.t,
		);

		if (isFailure(compiled)) {
			let [{ default: EditStatusPagePage }, scopeGroups, attachedIds] = await Promise.all([
				import("~/resources/views/status-pages/edit-page"),
				listScopeMonitors(ctx.models, ctx.team.id),
				ctx.models.statusPages.getAttachedIds(existing.id),
			]);
			return ctx.render(
				<EditStatusPagePage
					page={existing}
					scopeGroups={scopeGroups}
					attachedIds={attachedIds}
					themeSubmission={{
						enabled: theme_enabled,
						layout,
						partials: partial_name.map((name, index) => ({
							name,
							source: partial_source[index] ?? "",
						})),
						problems: compiled.error.problems,
					}}
				/>,
				{ status: 422 },
			);
		}

		unwrap(
			await ctx.models.statusPages.saveTheme(existing.id, {
				...compiled.data,
				enabled: theme_enabled,
			}),
		);

		ctx.cache.purgeLater(TAGS.statusPage(existing.slug));

		ctx.get(Session)?.flash("toast", {
			intent: "success",
			message: ctx.intl.t("page.statusPages.toasts.themeSaved", { name: existing.name }),
		});
		return redirect(
			routes.app.team.statusPages.edit.href({ team: ctx.team.slug, statusPageId: existing.id }),
			{ status: redirect.Status.SeeOther },
		);
	},
);

/** DELETE /actions/:team/delete-status-page */
export const deleteStatusPage = createAction(routes.actions.statusPage.delete, async (ctx) => {
	let result = await validate(ctx.formData, StatusPageIdSchema);
	let session = ctx.get(Session);

	if (isFailure(result)) {
		return redirect(routes.app.team.statusPages.index.href({ team: ctx.team.slug }), {
			status: redirect.Status.SeeOther,
		});
	}

	let existing = await ctx.models.statusPages
		.inTeam(ctx.team.id)
		.where({ id: result.data.status_page_id })
		.first();
	if (!existing) return notFound("Not Found");

	unwrap(await ctx.models.statusPages.delete(result.data.status_page_id));

	ctx.cache.purgeLater(TAGS.statusPage(existing.slug));

	session?.flash("toast", {
		intent: "success",
		message: ctx.intl.t("page.statusPages.toasts.deleted", { name: existing.name }),
	});
	return redirect(routes.app.team.statusPages.index.href({ team: ctx.team.slug }), {
		status: redirect.Status.SeeOther,
	});
});
