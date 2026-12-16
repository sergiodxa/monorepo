/**
 * The shell every admin page renders inside: the bar both areas share, badged as the admin
 * area, with one tab per admin section and the link back to the admin's own account.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle, RemixNode } from "remix/component";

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

/** Renders an admin page inside the shared bar, with its section's tab marked current. */
export default function AdminLayout(handle: Handle<AdminLayout.Props>) {
	return () => {
		let { chrome, actions, assets, children } = handle.props;
		let { nav, section, ...page } = chrome;

		return (
			<AreaLayout
				{...page}
				actions={actions}
				assets={assets}
				bar={{
					brand: { label: nav.brand, href: routes.admin.dashboard.href() },
					badge: nav.badge,
					label: nav.label,
					tabs: [
						{
							label: nav.dashboard,
							href: routes.admin.dashboard.href(),
							current: section === "dashboard",
						},
						{
							label: nav.clients,
							href: routes.admin.clients.index.href(),
							current: section === "clients",
						},
						{
							label: nav.subjects,
							href: routes.admin.subjects.href(),
							current: section === "subjects",
						},
					],
					link: { label: nav.account, href: routes.account.profile.href() },
					logout: nav.logout,
				}}
			>
				{children}
			</AreaLayout>
		);
	};
}
