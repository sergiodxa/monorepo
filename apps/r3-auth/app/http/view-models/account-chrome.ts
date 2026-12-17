/**
 * The props every account page hands its layout: the navigation copy, the breadcrumb
 * trail, and which link is current. It exists so the three pages describe only their
 * own content and none of them re-derives the chrome around it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";
import type { AccountLayout } from "~/resources/layouts/account";

import { admitPictures } from "~/app/http/responses/page-policy";
import { areaShell } from "~/app/http/view-models/area-shell";
import abilities from "~/app/policies/abilities";

/** What a page contributes to its own chrome; everything else is derived here. */
export interface AccountChromeInput {
	/** Which navigation link this page is. */
	current: AccountLayout.Page;
	/** The page's own heading, and the last breadcrumb segment. */
	heading: string;
	/** One sentence under the heading saying what the page is for, when its content does not. */
	description?: string;
	/** Text for the `<title>` element, which may name the app rather than just the page. */
	documentTitle: string;
	/**
	 * The page this one sits under, for a page nested deeper than the navigation goes —
	 * the profile edit form sits under the profile view.
	 */
	parent?: AccountLayout.Parent;
}

/** Every layout prop but `children`, ready to spread onto the layout. */
export type AccountChrome = Omit<AccountLayout.Props, "children" | "assets" | "actions">;

/**
 * Translates the navigation and breadcrumb copy through the request's own translator, and
 * offers the admin link exactly when `ctx.access` opens the admin area. Only a page with a
 * parent has a trail. The page may also show pictures, which the policy otherwise blocks. Support
 * requests waiting for an answer are counted beside the page that leads to them.
 */
export async function accountChrome(
	ctx: AppContext,
	input: AccountChromeInput,
): Promise<AccountChrome> {
	admitPictures(ctx);
	let waiting = await ctx.models.supportRequests
		.waiting()
		.where({ subject_id: ctx.subject.id })
		.count();

	return {
		documentTitle: input.documentTitle,
		heading: input.heading,
		description: input.description,
		breadcrumbsLabel: ctx.intl.t("account.breadcrumbsLabel"),
		parent: input.parent,
		current: input.current,
		waiting: { count: waiting, label: ctx.intl.t("support.waiting.count", { count: waiting }) },
		isAdmin: ctx.access.can(abilities.admin.access),
		nav: {
			brand: ctx.intl.t("account.brand"),
			area: ctx.intl.t("account.nav.area"),
			label: ctx.intl.t("account.nav.label"),
			profile: ctx.intl.t("account.nav.items.profile"),
			sessions: ctx.intl.t("account.nav.items.sessions"),
			grants: ctx.intl.t("account.nav.items.grants"),
			password: ctx.intl.t("account.nav.items.password"),
			passkeys: ctx.intl.t("account.nav.items.passkeys"),
			connections: ctx.intl.t("account.nav.items.connections"),
			twoStep: ctx.intl.t("account.nav.items.twoStep"),
			billing: ctx.intl.t("account.nav.items.billing"),
			admin: ctx.intl.t("account.nav.items.admin"),
		},
		shell: areaShell(ctx),
	};
}
