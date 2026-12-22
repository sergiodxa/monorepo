/**
 * The audit log as a page: everything, or only what is about one person or one app. The three
 * share their filters and rows, and a page about somebody leaves out the filter it already
 * answers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { AuditFilter } from "~/app/models/audit-events";

import {
	readPageNumber,
	readSearch,
	toChrome,
	toPagination,
	type AdminView,
} from "~/app/http/view-models/admin";
import { toAuditItems } from "~/app/http/view-models/audit";
import AuditView from "~/resources/views/admin/audit";

/** How many visits a page shows. An entry of no visit counts as one. */
const AUDIT_PAGE_SIZE = 25;

/** Most apps read from the address. */
const MAX_APPS = 20;

/** What a page is about, and how it is headed. */
interface AuditScope {
	/** Only one person's entries. The page then has no search for people. */
	subjectId?: string;
	/** Only one app's entries. The page then has no choice of apps. */
	clientId?: string;
	documentTitle: string;
	description: string;
	section: AdminView.Section;
	parents?: AdminView.Parent[];
}

/**
 * Renders one page of the visits with an entry in `scope`, newest first, as the address filters
 * them. A visit is whole, with the entries the page is about marked when it also has others.
 */
export async function auditPage(ctx: AppContext, scope: AuditScope): Promise<Response> {
	let t = ctx.intl.t;
	let { subjectId, clientId } = scope;
	let page = readPageNumber(ctx.url);
	let person = subjectId ? "" : readSearch(ctx.url);
	let chosen = clientId ? [] : ctx.url.searchParams.getAll("app").slice(0, MAX_APPS);

	let filter: AuditFilter = {
		subjectId,
		person,
		clientIds: clientId ? [clientId] : chosen,
	};
	let window = { limit: AUDIT_PAGE_SIZE, offset: (page - 1) * AUDIT_PAGE_SIZE };
	let [visits, visitCount, total, clients] = await Promise.all([
		ctx.models.auditEvents.visits(window, filter),
		ctx.models.auditEvents.countVisits(filter),
		ctx.models.auditEvents.countMatching(filter),
		clientId ? [] : ctx.models.clients.query().orderBy("name", "asc").all(),
	]);
	let filtered = person !== "" || chosen.length > 0;

	return await ctx.render(
		<AuditView
			assets={ctx.assets}
			chrome={toChrome(ctx, {
				documentTitle: scope.documentTitle,
				heading: t("admin.audit.title"),
				description: scope.description,
				section: scope.section,
				parents: scope.parents,
			})}
			intl={ctx.intl}
			items={await toAuditItems(ctx, visits)}
			pagination={toPagination(ctx, page, visitCount, AUDIT_PAGE_SIZE)}
			filters={{
				url: ctx.url,
				locale: ctx.locale,
				label: t("admin.audit.filters.label"),
				search: subjectId
					? null
					: {
							label: t("admin.audit.filters.person.label"),
							placeholder: t("admin.audit.filters.person.placeholder"),
						},
				apps: clientId
					? null
					: {
							label: t("admin.audit.filters.app"),
							options: clients.map(({ id, name }) => ({ value: id, label: name })),
						},
				apply: t("admin.audit.filters.apply"),
				is: t("admin.audit.filters.is"),
				isAnyOf: t("admin.audit.filters.isAnyOf"),
				remove: t("admin.audit.filters.remove"),
				clear: t("admin.audit.filters.clear"),
				status: t("admin.audit.filters.found", { count: total }),
			}}
			labels={{
				refused: t("admin.audit.refused"),
				matched: t("admin.audit.visit.matched"),
				empty: filtered
					? {
							title: t("admin.audit.noMatches.title"),
							description: t("admin.audit.noMatches.description"),
						}
					: {
							title: t("admin.audit.empty.title"),
							description: t("admin.audit.empty.description"),
						},
			}}
		/>,
	);
}
