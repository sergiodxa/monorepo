/**
 * The frame around an account page: as most people see it, for an admin with support requests waiting,
 * with the sidebar left as icons, and for a nested page somebody opened from an app.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { SettingsSection } from "@sdxc/ui/app";

import { accountChrome, STORY_ASSETS, STORY_CONTEXT } from "~/app/test/stories";
import AccountLayout from "~/resources/layouts/account";
import routes from "~/routes/web";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

/** The frame of the sessions page, for a person who is no admin. */
const PERSON = accountChrome({
	current: "sessions",
	heading: t("sessions.title"),
	description: t("sessions.description"),
});

/** The same frame for an admin with two support requests to answer. */
const ADMIN = {
	...PERSON,
	isAdmin: true,
	waiting: { count: 2, label: t("support.waiting.count", { count: 2 }) },
};

/** The frame of a page under the profile, with the way back to the app that sent the person. */
const NESTED = {
	...accountChrome({
		current: "profile",
		heading: t("profile.edit.title"),
		description: t("profile.edit.description"),
		parent: { label: t("profile.title"), href: routes.account.profile.href() },
	}),
	shell: {
		...PERSON.shell,
		back: { label: t("shell.back", { app: "Reader" }), href: "https://reader.example.com" },
	},
};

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
	person: () => (
		<AccountLayout {...PERSON} assets={STORY_ASSETS}>
			<Content />
		</AccountLayout>
	),
	adminWithRequests: () => (
		<AccountLayout {...ADMIN} assets={STORY_ASSETS}>
			<Content />
		</AccountLayout>
	),
	collapsed: () => (
		<AccountLayout {...ADMIN} shell={{ ...ADMIN.shell, collapsed: true }} assets={STORY_ASSETS}>
			<Content />
		</AccountLayout>
	),
	nestedFromApp: () => (
		<AccountLayout {...NESTED} assets={STORY_ASSETS}>
			<Content />
		</AccountLayout>
	),
} satisfies Stories;
