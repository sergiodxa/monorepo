/**
 * The audit log as a page: everything, or only what is about one person or one app. The three
 * share their filters and rows, and a page about somebody leaves out the filter it already
 * answers. The list goes on as it is scrolled, each time by asking for the next part alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { AuditFilter } from "~/app/models/audit-events";

import { readSearch, toChrome, type AdminView } from "~/app/http/view-models/admin";
import { toAuditItems } from "~/app/http/view-models/audit";
import AuditView from "~/resources/views/admin/audit";
import AuditList from "~/resources/views/admin/audit-list";

/** How many visits load at a time. An entry of no visit counts as one. */
const AUDIT_PAGE_SIZE = 50;

/** The parameter naming the entry the list goes on from. */
const BEFORE_PARAM = "before";

/** The parameter of an address that answers with the list alone, for the page to go on with. */
const FRAME_PARAM = "frame";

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

/** The address of the page with one parameter changed, or removed for `null`. */
function changed(url: URL, name: string, value: string | null): URL {
	let next = new URL(url);
	if (value === null) next.searchParams.delete(name);
	else next.searchParams.set(name, value);
	return next;
}

/** An address of this server as a link writes it. */
function toHref(url: URL): string {
	return `${url.pathname}${url.search}`;
}

/**
 * Renders the visits with an entry in `scope`, newest first, as the address filters them: a whole
 * page, or only the list when the page before it asks for more. A visit is whole, with the entries the page is about marked when it also has others.
 */
export async function auditPage(ctx: AppContext, scope: AuditScope): Promise<Response> {
	let t = ctx.intl.t;
	let { subjectId, clientId } = scope;
	let url = changed(ctx.url, FRAME_PARAM, null);
	let before = url.searchParams.get(BEFORE_PARAM) || null;
	let person = subjectId ? "" : readSearch(ctx.url);
	let chosen = clientId ? [] : ctx.url.searchParams.getAll("app").slice(0, MAX_APPS);

	let filter: AuditFilter = {
		subjectId,
		person,
		clientIds: clientId ? [clientId] : chosen,
	};

	let { visits, next } = await ctx.models.auditEvents.visits(AUDIT_PAGE_SIZE, filter, before);
	let older = next === null ? null : changed(url, BEFORE_PARAM, next);
	let list = (
		<AuditList
			intl={ctx.intl}
			items={await toAuditItems(ctx, visits)}
			href={toHref(url)}
			older={older && { href: toHref(older), src: toHref(changed(older, FRAME_PARAM, "older")) }}
			isEnd={older === null && before !== null}
			labels={{
				list: t("admin.audit.title"),
				refused: t("admin.audit.refused"),
				matched: t("admin.audit.visit.matched"),
				older: t("admin.audit.older"),
				loading: t("admin.audit.loading"),
				end: t("admin.audit.end"),
			}}
		/>
	);
	if (ctx.url.searchParams.has(FRAME_PARAM)) return await ctx.render(list);

	let [total, clients] = await Promise.all([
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
			list={visits.length > 0 ? list : null}
			latest={
				before === null
					? null
					: { label: t("admin.audit.latest"), href: toHref(changed(url, BEFORE_PARAM, null)) }
			}
			filters={{
				url: changed(url, BEFORE_PARAM, null),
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
