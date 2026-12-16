/**
 * The shell every signed-in account page renders inside: the bar both areas share, with one
 * tab per account page and, for an admin, the link into the admin area.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle, RemixNode } from "remix/component";

import AreaLayout from "~/resources/layouts/area";
import routes from "~/routes/web";

export namespace AccountLayout {
	/** Which tab is the page currently being rendered. */
	export type Page = "profile" | "sessions" | "grants" | "passkeys" | "twoStep";

	/** The page a nested page returns to. */
	export interface Parent {
		label: string;
		href: string;
	}

	/** Copy for the top bar and its tabs, translated by the controller that renders it. */
	export interface Nav {
		/** The product's name, which links to the account's first page. */
		brand: string;
		/** Accessible name for the row of tabs. */
		label: string;
		profile: string;
		sessions: string;
		grants: string;
		passkeys: string;
		twoStep: string;
		/** Label of the link to the admin area, offered only to an admin. */
		admin: string;
		logout: string;
	}

	export interface Props {
		/** Text for the `<title>` element. */
		documentTitle: string;
		/** The page's own heading, its one `<h1>`. */
		heading: string;
		/** One sentence under the heading. */
		description: string;
		/** Controls for the page as a whole, at the end of the heading's row. */
		actions?: RemixNode;
		/** Accessible name for the breadcrumb trail. */
		breadcrumbsLabel: string;
		/** Where a page below a tab returns to; a tab's own page has none. */
		parent?: Parent;
		/** Which tab this page is under, so exactly one is marked current. */
		current: Page;
		/** Whether to offer the link into the admin area. */
		isAdmin: boolean;
		nav: Nav;
		/** The request's document assets, handed to the document shell. */
		assets: DocumentAssets;
		children: RemixNode;
	}
}

/** Renders an account page inside the shared bar, with its own tab marked current. */
export default function AccountLayout(handle: Handle<AccountLayout.Props>) {
	return () => {
		let { parent, current, isAdmin, nav, children, ...page } = handle.props;

		return (
			<AreaLayout
				{...page}
				parents={parent ? [parent] : []}
				bar={{
					brand: { label: nav.brand, href: routes.account.profile.href() },
					label: nav.label,
					tabs: [
						{
							label: nav.profile,
							href: routes.account.profile.href(),
							current: current === "profile",
						},
						{
							label: nav.sessions,
							href: routes.account.sessions.index.href(),
							current: current === "sessions",
						},
						{
							label: nav.grants,
							href: routes.account.grants.index.href(),
							current: current === "grants",
						},
						{
							label: nav.passkeys,
							href: routes.account.passkeys.index.href(),
							current: current === "passkeys",
						},
						{
							label: nav.twoStep,
							href: routes.account.twoStep.index.href(),
							current: current === "twoStep",
						},
					],
					link: isAdmin ? { label: nav.admin, href: routes.admin.dashboard.href() } : undefined,
					logout: nav.logout,
				}}
			>
				{children}
			</AreaLayout>
		);
	};
}
