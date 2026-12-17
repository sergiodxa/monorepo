/**
 * The shell every signed-in account page renders inside: the sidebar both areas share, with one
 * row per account page and, for an admin, the link into the admin area.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle, RemixNode } from "remix/component";

import {
	CreditCardIcon,
	KeyRoundIcon,
	LayoutGridIcon,
	LinkIcon,
	MonitorSmartphoneIcon,
	RectangleEllipsisIcon,
	ShieldCheckIcon,
	UserCogIcon,
	UserIcon,
} from "@sdxc/icons";

import type { AreaLayout as Area } from "~/resources/layouts/area";

import AreaLayout from "~/resources/layouts/area";
import routes from "~/routes/web";

export namespace AccountLayout {
	/** Which sidebar page is being rendered. */
	export type Page =
		| "profile"
		| "sessions"
		| "grants"
		| "password"
		| "passkeys"
		| "connections"
		| "twoStep"
		| "billing";

	/** The page a nested page returns to. */
	export interface Parent {
		label: string;
		href: string;
	}

	/** Copy for the sidebar, translated by the controller that renders it. */
	export interface Nav {
		/** The product's name, at the head of the sidebar. */
		brand: string;
		/** The account area's own name. */
		area: string;
		/** Accessible name for the sidebar's links. */
		label: string;
		profile: string;
		sessions: string;
		grants: string;
		password: string;
		passkeys: string;
		connections: string;
		twoStep: string;
		billing: string;
		/** Label of the link to the admin area, offered only to an admin. */
		admin: string;
	}

	export interface Props {
		/** Text for the `<title>` element. */
		documentTitle: string;
		/** The page's own heading, its one `<h1>`. */
		heading: string;
		/** One sentence under the heading. */
		description?: string;
		/** Controls for the page as a whole, at the end of the heading's row. */
		actions?: RemixNode;
		/** Accessible name for the breadcrumb trail. */
		breadcrumbsLabel: string;
		/** The page a nested page sits under; a sidebar page has none. */
		parent?: Parent;
		/** Which sidebar page this one is or sits under, so exactly one is marked current. */
		current: Page;
		/** Support requests to answer, counted on the Apps row and named for a screen reader. */
		waiting: { count: number; label: string };
		/** Whether to offer the link into the admin area. */
		isAdmin: boolean;
		nav: Nav;
		/** The person, the sidebar's state and its controls' names. */
		shell: Area.Shell;
		/** The request's document assets, handed to the document shell. */
		assets: DocumentAssets;
		children: RemixNode;
	}
}

/** Renders an account page inside the shared sidebar, with its own row marked current. */
export default function AccountLayout(handle: Handle<AccountLayout.Props>) {
	return () => {
		let { parent, current, waiting, isAdmin, nav, children, ...page } = handle.props;

		return (
			<AreaLayout
				{...page}
				parents={parent ? [parent] : []}
				area={{
					brand: nav.brand,
					name: nav.area,
					href: routes.account.profile.href(),
					label: nav.label,
					items: [
						{
							label: nav.profile,
							href: routes.account.profile.href(),
							icon: <UserIcon size={16} />,
							current: current === "profile",
						},
						{
							label: nav.sessions,
							href: routes.account.sessions.index.href(),
							icon: <MonitorSmartphoneIcon size={16} />,
							current: current === "sessions",
						},
						{
							label: nav.grants,
							href: routes.account.grants.index.href(),
							icon: <LayoutGridIcon size={16} />,
							current: current === "grants",
							count: waiting.count,
							countLabel: waiting.label,
						},
						{
							label: nav.password,
							href: routes.account.password.index.href(),
							icon: <RectangleEllipsisIcon size={16} />,
							current: current === "password",
						},
						{
							label: nav.passkeys,
							href: routes.account.passkeys.index.href(),
							icon: <KeyRoundIcon size={16} />,
							current: current === "passkeys",
						},
						{
							label: nav.connections,
							href: routes.account.connections.index.href(),
							icon: <LinkIcon size={16} />,
							current: current === "connections",
						},
						{
							label: nav.twoStep,
							href: routes.account.twoStep.index.href(),
							icon: <ShieldCheckIcon size={16} />,
							current: current === "twoStep",
						},
						{
							label: nav.billing,
							href: routes.account.billing.href(),
							icon: <CreditCardIcon size={16} />,
							current: current === "billing",
							"data-rmx-document": "",
						},
					],
					other: isAdmin
						? {
								label: nav.admin,
								href: routes.admin.dashboard.href(),
								icon: <UserCogIcon size={16} />,
							}
						: undefined,
				}}
			>
				{children}
			</AreaLayout>
		);
	};
}
