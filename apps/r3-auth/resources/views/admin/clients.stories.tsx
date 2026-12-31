/**
 * The list of clients: none registered, a few with this server's own among them, and one page of
 * many.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CONTEXT, STORY_PICTURE } from "~/app/test/stories";
import ClientsView from "~/resources/views/admin/clients";
import { deleteClientCopy } from "~/resources/views/admin/confirm-dialog.stories";
import { paginationOf } from "~/resources/views/admin/pagination.stories";

const { t } = STORY_CONTEXT.intl;

/** One client of the list; this server's own takes no changes. */
function clientRow(
	client: { id: string; name: string; redirectUri: string; createdAt: string },
	{ logoUrl = null, isOwn = false }: { logoUrl?: string | null; isOwn?: boolean } = {},
) {
	return {
		...client,
		logoUrl,
		href: `/admin/clients/${client.id}`,
		editHref: `/admin/clients/${client.id}/edit`,
		actions: { update: !isOwn, delete: !isOwn },
		confirmation: deleteClientCopy(client.name),
	};
}

/** A client with a logo, one with a long name, one with neither, and this server's own. */
const CLIENTS = [
	clientRow(
		{
			id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e55",
			name: "Reader",
			redirectUri: "https://reader.example.com/callback",
			createdAt: "Dec 3, 2026",
		},
		{ logoUrl: STORY_PICTURE },
	),
	clientRow({
		id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e56",
		name: "Internal reporting for the analytical engine team, on the staging servers",
		redirectUri:
			"https://staging.reporting.internal.analytical-engine.example.com/authentication/callback",
		createdAt: "Oct 21, 2026",
	}),
	clientRow({
		id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e57",
		name: "Uptime",
		redirectUri: "https://uptime.example.com/callback",
		createdAt: "Mar 14, 2026",
	}),
	clientRow(
		{
			id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e58",
			name: "Auth",
			redirectUri: "https://auth.example.com/callback",
			createdAt: "Jan 2, 2026",
		},
		{ isOwn: true },
	),
];

/** The props every state of the list shares. */
const LIST = {
	createHref: "/admin/clients/new",
	labels: {
		empty: {
			title: t("admin.clients.empty.title"),
			description: t("admin.clients.empty.description"),
		},
		create: t("admin.clients.actions.create"),
		readOnly: t("admin.clients.readOnly"),
		columns: {
			name: t("admin.clients.table.name"),
			createdAt: t("admin.clients.table.createdAt"),
			actions: t("admin.clients.table.actions"),
		},
		actions: {
			edit: t("admin.clients.actions.edit"),
			delete: t("admin.clients.actions.delete"),
			more: t("admin.clients.actions.more"),
		},
	},
};

export default {
	empty: () => (
		<ClientsView {...LIST} clients={[]} pagination={paginationOf("/admin/clients", 1, 0)} />
	),
	few: () => (
		<ClientsView {...LIST} clients={CLIENTS} pagination={paginationOf("/admin/clients", 1, 4)} />
	),
	manyPages: () => (
		<ClientsView
			{...LIST}
			clients={Array.from({ length: 10 }, (_, index) =>
				clientRow({
					id: `0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7f${String(index).padStart(2, "0")}`,
					name: `Tool ${String(index + 11)}`,
					redirectUri: `https://tool-${String(index + 11)}.example.com/callback`,
					createdAt: "Sep 9, 2026",
				}),
			)}
			pagination={paginationOf("/admin/clients", 2, 47)}
		/>
	),
} satisfies Stories;
