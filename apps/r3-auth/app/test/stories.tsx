/**
 * What the pages' stories share: the English texts the app ships, the document and the frames a
 * controller puts around a page, one person and one moment. The stories server adds the real
 * stylesheets and script to the page itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle, RemixNode } from "remix/component";

import type { AccountChrome } from "~/app/http/view-models/account-chrome";
import type { AdminView } from "~/app/http/view-models/admin";
import type { AreaLayout } from "~/resources/layouts/area";

import { translate } from "~/app/initializers/i18n";
import DocumentLayout from "~/resources/layouts/document";

/** Enough of a request's context for the view models that only word a page. */
export const STORY_CONTEXT = { intl: translate().intl, locale: "en" };

/** The moment every story happens at, so its dates read the same each day. */
export const STORY_NOW = new Date("2026-12-10T15:30:00Z");

/** The assets of a page with nothing of its own to load. */
export const STORY_ASSETS: DocumentAssets = {
	stylesheets: [],
	script: { href: "data:text/javascript,", preloads: [], importMap: { imports: {} } },
};

/** A profile picture that loads from the page itself. */
export const STORY_PICTURE = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path fill="#7a8aa8" d="M0 0h1v1H0z"/></svg>',
)}`;

/** The sidebar and menus around a page, for a person with nothing unusual about them. */
function storyShell(): AreaLayout.Shell {
	let { t } = STORY_CONTEXT.intl;
	let name = "Ada Lovelace";
	return {
		collapsed: false,
		back: null,
		viewer: { name, email: "ada@example.com", avatar: STORY_PICTURE, letter: "A" },
		skip: t("shell.skip"),
		open: t("shell.open"),
		close: t("shell.close"),
		collapse: t("shell.collapse"),
		menu: t("shell.menu", { name }),
		logout: t("shell.logout"),
		legal: { privacy: t("legal.privacy"), terms: t("legal.terms") },
	};
}

/** What an admin page's frame shows around `page`. */
export function adminChrome(
	page: Pick<AdminView.Chrome, "heading" | "description" | "section"> & {
		parents?: AdminView.Parent[];
	},
): AdminView.Chrome {
	let { t } = STORY_CONTEXT.intl;
	return {
		documentTitle: page.heading,
		parents: [],
		breadcrumbsLabel: t("admin.breadcrumbs.label"),
		nav: {
			brand: t("account.brand"),
			area: t("admin.nav.area"),
			label: t("admin.nav.label"),
			dashboard: t("admin.nav.items.dashboard"),
			clients: t("admin.nav.items.clients"),
			subjects: t("admin.nav.items.subjects"),
			audit: t("admin.nav.items.audit"),
			account: t("admin.nav.items.account"),
		},
		shell: storyShell(),
		...page,
	};
}

/** What an account page's frame shows around `page`, for a person who is no admin. */
export function accountChrome(
	page: Pick<AccountChrome, "current" | "heading"> & Partial<AccountChrome>,
): AccountChrome {
	let { t } = STORY_CONTEXT.intl;
	return {
		documentTitle: page.heading,
		breadcrumbsLabel: t("account.breadcrumbsLabel"),
		waiting: { count: 0, label: t("support.waiting.count", { count: 0 }) },
		isAdmin: false,
		nav: {
			brand: t("account.brand"),
			area: t("account.nav.area"),
			label: t("account.nav.label"),
			profile: t("account.nav.items.profile"),
			sessions: t("account.nav.items.sessions"),
			grants: t("account.nav.items.grants"),
			password: t("account.nav.items.password"),
			passkeys: t("account.nav.items.passkeys"),
			connections: t("account.nav.items.connections"),
			twoStep: t("account.nav.items.twoStep"),
			billing: t("account.nav.items.billing"),
			admin: t("account.nav.items.admin"),
		},
		shell: storyShell(),
		...page,
	};
}

/** The document a controller puts around a page that brings none, so the page fills its window. */
export function StoryPage(handle: Handle<{ children: RemixNode }>) {
	return () => <DocumentLayout assets={STORY_ASSETS}>{handle.props.children}</DocumentLayout>;
}
