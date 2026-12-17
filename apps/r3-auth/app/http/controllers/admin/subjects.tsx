/**
 * GET /admin/subjects — one page of registered accounts, ten at a time: all of them, or the ones
 * `?q=` finds. Read-only, since changing or removing an account happens on its own page, where
 * the sessions and provider links it would take with it are visible.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import subjectAccess, { requireAdminArea } from "~/app/http/middleware/access";
import requireSecondStep from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import {
	PAGE_SIZE,
	readPageNumber,
	toChrome,
	toPagination,
	toSubjectRow,
} from "~/app/http/view-models/admin";
import SubjectsView from "~/resources/views/admin/subjects";
import routes from "~/routes/web";

/** Longest search read from the address; an email address is never longer. */
const SEARCH_MAX_LENGTH = 254;

/** The search in `?q=`, trimmed, and without the `@` a username is shown with. */
function readSearch(url: URL): string {
	let typed = (url.searchParams.get("q") ?? "").trim().slice(0, SEARCH_MAX_LENGTH);
	return typed.replace(/^@/, "");
}

export default createAction(routes.admin.subjects, {
	middleware: [requireSubject, subjectAccess, requireAdminArea, requireSecondStep],
	/** Renders one page of subjects with links to each account's detail and edit pages. */
	handler: async (ctx) => {
		let page = readPageNumber(ctx.url);
		let search = readSearch(ctx.url);

		let [subjects, totalCount] = await Promise.all([
			ctx.models.subjects.page({ limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }, search),
			ctx.models.subjects.countMatching(search),
		]);

		let chrome = toChrome(ctx, {
			documentTitle: ctx.intl.t("admin.subjects.documentTitle"),
			heading: ctx.intl.t("admin.subjects.title"),
			description: ctx.intl.t("admin.subjects.description"),
			section: "subjects",
		});

		return ctx.render(
			<SubjectsView
				assets={ctx.assets}
				chrome={chrome}
				subjects={subjects.map((subject) => toSubjectRow(subject, ctx.locale))}
				pagination={toPagination(ctx, page, totalCount)}
				search={{
					url: ctx.url,
					locale: ctx.locale,
					clearHref: search ? routes.admin.subjects.href() : null,
					label: ctx.intl.t("admin.subjects.search.label"),
					placeholder: ctx.intl.t("admin.subjects.search.placeholder"),
					clear: ctx.intl.t("admin.subjects.search.clear"),
					status: search ? ctx.intl.t("admin.subjects.search.found", { count: totalCount }) : null,
				}}
				labels={{
					empty: search
						? {
								title: ctx.intl.t("admin.subjects.search.empty.title", { search }),
								description: ctx.intl.t("admin.subjects.search.empty.description"),
							}
						: {
								title: ctx.intl.t("admin.subjects.empty.title"),
								description: ctx.intl.t("admin.subjects.empty.description"),
							},
					columns: {
						name: ctx.intl.t("admin.subjects.table.name"),
						username: ctx.intl.t("admin.subjects.form.username.label"),
						createdAt: ctx.intl.t("admin.subjects.table.createdAt"),
						actions: ctx.intl.t("admin.subjects.table.actions"),
					},
					actions: {
						edit: ctx.intl.t("admin.subjects.actions.edit"),
						more: ctx.intl.t("admin.subjects.actions.more"),
					},
					admin: ctx.intl.t("admin.subjects.roles.admin"),
				}}
			/>,
		);
	},
});
