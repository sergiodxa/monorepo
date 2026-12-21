/**
 * The shell every admin page renders inside: the sidebar both areas share, named as the
 * admin area, with one row per admin section and the link back to the admin's own account.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle, RemixNode } from "remix/component";

import {
	LayoutDashboardIcon,
	LayoutGridIcon,
	ScrollTextIcon,
	UserIcon,
	UsersIcon,
} from "@sdxc/icons";

import type { AdminView } from "~/app/http/view-models/admin";

import AreaLayout from "~/resources/layouts/area";
import routes from "~/routes/web";

namespace AdminLayout {
	export interface Props {
		/** Title, trail, heading and navigation copy for this page. */
		chrome: AdminView.Chrome;
		/** Controls belonging to the page itself, at the end of the heading's row. */
		actions?: RemixNode;
		/** The request's document assets, handed to the document shell. */
		assets: DocumentAssets;
		children: RemixNode;
	}
}

/** Renders an admin page inside the shared sidebar, with its section's row marked current. */
export default function AdminLayout(handle: Handle<AdminLayout.Props>) {
	return () => {
		let { chrome, actions, assets, children } = handle.props;
		let { nav, section, ...page } = chrome;

		return (
			<AreaLayout
				{...page}
				actions={actions}
				assets={assets}
				area={{
					brand: nav.brand,
					name: nav.area,
					href: routes.admin.dashboard.href(),
					label: nav.label,
					items: [
						{
							label: nav.dashboard,
							href: routes.admin.dashboard.href(),
							icon: <LayoutDashboardIcon size={16} />,
							current: section === "dashboard",
						},
						{
							label: nav.clients,
							href: routes.admin.clients.index.href(),
							icon: <LayoutGridIcon size={16} />,
							current: section === "clients",
						},
						{
							label: nav.subjects,
							href: routes.admin.subjects.href(),
							icon: <UsersIcon size={16} />,
							current: section === "subjects",
						},
						{
							label: nav.audit,
							href: routes.admin.audit.href(),
							icon: <ScrollTextIcon size={16} />,
							current: section === "audit",
						},
					],
					other: {
						label: nav.account,
						href: routes.account.profile.href(),
						icon: <UserIcon size={16} />,
					},
				}}
			>
				{children}
			</AreaLayout>
		);
	};
}
