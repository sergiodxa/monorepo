/**
 * The end of a row in a settings card: a date with its control, and a date alone. A narrow card drops
 * them under the row's text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle, RemixNode } from "remix/component";

import { Button } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import { STORY_CONTEXT } from "~/app/test/stories";
import { RowEnd } from "~/resources/components/row-end";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

/** When the app in these rows was authorized. */
const AUTHORIZED_ON = t("grants.authorizedOn", { date: "Dec 02, 2026" });

/** An app's row, ended by its children. */
function AppRow(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<SettingsSection save="none">
			<SettingsSection.Card>
				<SettingsSection.Row layout="action">
					<SettingsSection.Label>Reader</SettingsSection.Label>
					<SettingsSection.Help>Follow the sites you like in one place.</SettingsSection.Help>
					{handle.props.children}
				</SettingsSection.Row>
			</SettingsSection.Card>
		</SettingsSection>
	);
}

export default {
	withControl: () => (
		<AppRow>
			<RowEnd date={AUTHORIZED_ON}>
				<Button color="neutral" variant="surface" size="sm">
					{t("grants.actions.revoke")}
				</Button>
			</RowEnd>
		</AppRow>
	),
	dateOnly: () => (
		<AppRow>
			<RowEnd date={AUTHORIZED_ON} />
		</AppRow>
	),
} satisfies Stories;
