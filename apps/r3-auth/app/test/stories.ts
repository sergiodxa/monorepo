/**
 * Sample data the pages' stories share: the English texts the app ships, the frame every admin
 * page wears, and the assets a page expects from its request. The stories server adds the real
 * stylesheets and script to the page itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";

import type { AdminView } from "~/app/http/view-models/admin";
import type { AreaLayout } from "~/resources/layouts/area";

import { translate } from "~/app/initializers/i18n";

/** Enough of a request's context for the view models that only word a page. */
export const STORY_CONTEXT = { intl: translate().intl };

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
const SHELL: AreaLayout.Shell = {
	collapsed: false,
	back: null,
	viewer: { name: "Ada Lovelace", email: "ada@example.com", avatar: STORY_PICTURE, letter: "A" },
	skip: "Skip to content",
	open: "Open menu",
	close: "Close menu",
	collapse: "Collapse sidebar",
	menu: "Account menu for Ada Lovelace",
	logout: "Log out",
	legal: { privacy: "Privacy policy", terms: "Terms of service" },
};

/** What an admin page's frame shows around `page`. */
export function adminChrome(
	page: Pick<AdminView.Chrome, "heading" | "description" | "section"> & {
		parents?: AdminView.Parent[];
	},
): AdminView.Chrome {
	return {
		documentTitle: page.heading,
		parents: [],
		breadcrumbsLabel: "Breadcrumbs",
		nav: {
			brand: "Auth",
			area: "Admin",
			label: "Admin",
			dashboard: "Dashboard",
			clients: "Clients",
			subjects: "Subjects",
			audit: "Audit log",
			account: "Your account",
		},
		shell: SHELL,
		...page,
	};
}
