/**
 * The theme editor's form actions: save the theme, preview it unsaved with the page's real
 * data, and check it as the author types. All three read the same form, so a preview or a
 * check sees exactly what a save would store.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { notFound } from "@sdxc/http/response/html";
import { isFailure, isSuccess, unwrap } from "@sdxc/result";
import { securityHeadersOverride } from "@sdxc/security-headers/middleware";
import { validate } from "@sdxc/validate";
import { createAction } from "remix/router";
import { Session } from "remix/session";

import type { UpdateStatusPageThemeValues } from "~/app/http/validators/status-page";
import type { ThemeProblem } from "~/app/services/status-page-theme";

import { UpdateStatusPageThemeSchema } from "~/app/http/validators/status-page";
import { TAGS } from "~/app/initializers/cache";
import { compileThemeFields, renderTheme } from "~/app/services/status-page-theme";
import { LAYOUT_TEMPLATE } from "~/app/services/status-page-theme-template";
import { loadThemeVariables } from "~/app/services/status-page-theme-variables";
import { readThemeEditorSettings, savesData } from "~/app/services/theme-editor-settings";
import { themeComponents } from "~/resources/views/status-pages/theme-components";
import routes from "~/routes/web";

/** The editor's fields as the compiler reads them, without the row its Delete button removed. */
function themeFields(values: UpdateStatusPageThemeValues) {
	let rows = values.partial_name
		.map((name, index) => ({ name, source: values.partial_source[index] ?? "" }))
		.filter((_row, index) => index !== values.delete_partial);
	return {
		layout: values.layout,
		names: rows.map((row) => row.name),
		sources: rows.map((row) => row.source),
	};
}

/**
 * The template a save reopens the editor on: the file open when it posted, by the name its
 * field holds now, or the layout when that file was deleted, renamed away or left blank.
 */
function reopenedFile(values: UpdateStatusPageThemeValues): string {
	let open = values.editor_file;
	if (!open?.startsWith("partial-")) return LAYOUT_TEMPLATE;
	let index = Number(open.slice("partial-".length));
	if (index === values.delete_partial) return LAYOUT_TEMPLATE;
	return values.partial_name[index]?.trim() || LAYOUT_TEMPLATE;
}

/**
 * POST /actions/:team/update-status-page-theme — compiles the posted theme and stores it with
 * its source; any problem leaves the stored theme as it was and draws the editor again with
 * every posted value and each problem beside its file, answered as 422.
 */
export const updateStatusPageTheme = createAction(
	routes.actions.statusPage.updateTheme,
	async (ctx) => {
		let result = await validate(ctx.formData, UpdateStatusPageThemeSchema);
		if (isFailure(result)) return notFound("Not Found");
		let values = result.data;

		let page = await ctx.models.statusPages
			.inTeam(ctx.team.id)
			.where({ id: values.status_page_id })
			.first();
		if (!page) return notFound("Not Found");

		let fields = themeFields(values);
		let compiled = compileThemeFields(fields, themeComponents(ctx.intl.t), ctx.intl.t);

		if (isFailure(compiled)) {
			let [{ default: ThemeEditorPage }, settings] = await Promise.all([
				import("~/resources/views/status-pages/theme-editor-page"),
				readThemeEditorSettings(ctx.request),
			]);
			return ctx.render(
				<ThemeEditorPage
					page={page}
					settings={settings}
					saveData={savesData(ctx.request)}
					file={values.editor_file ?? null}
					draft={{
						enabled: values.theme_enabled,
						layout: fields.layout,
						partials: fields.names.map((name, index) => ({
							name,
							source: fields.sources[index] ?? "",
						})),
						problems: compiled.error.problems,
					}}
				/>,
				{ status: 422 },
			);
		}

		unwrap(
			await ctx.models.statusPages.saveTheme(page.id, {
				...compiled.data,
				enabled: values.theme_enabled,
			}),
		);

		ctx.cache.purgeLater(TAGS.statusPage(page.slug));
		ctx.get(Session)?.flash("toast", {
			intent: "success",
			message: ctx.intl.t("page.statusPages.toasts.themeSaved", { name: page.name }),
		});
		let editor = new URL(
			routes.app.team.statusPages.theme.href({ team: ctx.team.slug, statusPageId: page.id }),
			ctx.url,
		);
		editor.searchParams.set("file", reopenedFile(values));
		return redirect(`${editor.pathname}${editor.search}`, { status: redirect.Status.SeeOther });
	},
);

/**
 * POST /actions/:team/preview-status-page-theme — renders the posted theme with the page's
 * real data inside the editor's preview frame, enforcing the public page's policy; a theme
 * with problems renders them instead. Nothing is stored and nothing is cached.
 */
export const previewStatusPageTheme = createAction(routes.actions.statusPage.previewTheme, {
	middleware: [securityHeadersOverride({ xFrameOptions: "SAMEORIGIN" })],
	handler: async (ctx) => {
		let result = await validate(ctx.formData, UpdateStatusPageThemeSchema);
		if (isFailure(result)) return notFound("Not Found");
		let page = await ctx.models.statusPages
			.inTeam(ctx.team.id)
			.where({ id: result.data.status_page_id })
			.first();
		if (!page) return notFound("Not Found");

		let components = themeComponents(ctx.intl.t);
		let compiled = compileThemeFields(themeFields(result.data), components, ctx.intl.t);
		let { default: ThemePreviewPage } =
			await import("~/resources/views/status-pages/theme-preview-page");
		let headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

		if (isFailure(compiled)) {
			return ctx.render(
				<ThemePreviewPage page={page} problems={compiled.error.problems} body={null} />,
				{ headers },
			);
		}

		let variables = await loadThemeVariables(ctx.models, page, {
			url: ctx.url,
			t: ctx.intl.t,
			locale: ctx.locale,
			now: Date.now(),
		});
		let rendered = renderTheme(compiled.data.templates, variables, components);
		let problems: ThemeProblem[] = isSuccess(rendered)
			? []
			: [
					{
						template: null,
						code: rendered.error.code,
						message: rendered.error.message,
						line: rendered.error.position?.start.line ?? null,
						column: rendered.error.position?.start.column ?? null,
					},
				];
		return ctx.render(
			<ThemePreviewPage
				page={page}
				problems={problems}
				body={isSuccess(rendered) ? rendered.data : null}
			/>,
			{ headers },
		);
	},
});

/**
 * POST /actions/:team/check-status-page-theme — every problem the posted theme has, as the
 * save would refuse it, as JSON `{ problems }`; an empty list means the theme would save.
 */
export const checkStatusPageTheme = createAction(
	routes.actions.statusPage.checkTheme,
	async (ctx) => {
		let result = await validate(ctx.formData, UpdateStatusPageThemeSchema);
		if (isFailure(result)) return notFound("Not Found");
		let page = await ctx.models.statusPages
			.inTeam(ctx.team.id)
			.where({ id: result.data.status_page_id })
			.first();
		if (!page) return notFound("Not Found");

		let compiled = compileThemeFields(
			themeFields(result.data),
			themeComponents(ctx.intl.t),
			ctx.intl.t,
		);
		let problems = isFailure(compiled)
			? compiled.error.problems.map(({ template, message, line, column }) => ({
					template,
					message,
					line,
					column,
				}))
			: [];
		return Response.json({ problems }, { headers: { "Cache-Control": "no-store" } });
	},
);
