/**
 * The frame around an admin page: a section with a button in its heading's row, the sidebar left as
 * icons, and a page two levels down with several buttons and a name longer than its line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Button, LinkButton } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import { adminChrome, STORY_ASSETS, STORY_CONTEXT } from "~/app/test/stories";
import AdminLayout from "~/resources/layouts/admin";
import routes from "~/routes/web";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

/** The frame of the clients list. */
const SECTION = adminChrome({
	heading: t("admin.clients.title"),
	description: t("admin.clients.description"),
	section: "clients",
});

/** The frame of a page under one client. */
const NESTED = adminChrome({
	heading: "Reader for teams that follow hundreds of sites together",
	section: "clients",
	parents: [
		{ label: t("admin.clients.title"), href: routes.admin.clients.index.href() },
		{
			label: "Reader",
			href: routes.admin.client.index.href({ clientId: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e55" }),
		},
	],
});

/** A page's content, short so the frame is what shows. */
function Content() {
	return () => (
		<SettingsSection save="none">
			<SettingsSection.Card>
				<SettingsSection.Row layout="action">
					<SettingsSection.Label>A row of the page</SettingsSection.Label>
					<SettingsSection.Help>What the page is about goes here.</SettingsSection.Help>
				</SettingsSection.Row>
			</SettingsSection.Card>
		</SettingsSection>
	);
}

export default {
	section: () => (
		<AdminLayout
			chrome={SECTION}
			actions={
				<LinkButton href={routes.admin.clientNew.index.href()} color="brand">
					{t("admin.clients.actions.create")}
				</LinkButton>
			}
			assets={STORY_ASSETS}
		>
			<Content />
		</AdminLayout>
	),
	collapsed: () => (
		<AdminLayout
			chrome={{ ...SECTION, shell: { ...SECTION.shell, collapsed: true } }}
			assets={STORY_ASSETS}
		>
			<Content />
		</AdminLayout>
	),
	nested: () => (
		<AdminLayout
			chrome={NESTED}
			actions={
				<>
					<Button color="neutral" variant="surface">
						{t("admin.clients.actions.edit")}
					</Button>
					<Button color="danger" variant="surface">
						{t("admin.clients.actions.delete")}
					</Button>
				</>
			}
			assets={STORY_ASSETS}
		>
			<Content />
		</AdminLayout>
	),
} satisfies Stories;
