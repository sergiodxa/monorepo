/**
 * The notice at the top of a page, over the section it is about: good news, a refusal, one that asks
 * for something, and one over a section with a title of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle, RemixNode } from "remix/component";

import { MailWarningIcon } from "@sdxc/icons";
import { Alert, Button } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import { STORY_CONTEXT } from "~/app/test/stories";
import { PageNotice } from "~/resources/components/page-notice";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

/** The section under the notice, which shows the space the notice leaves. */
function Section(handle: Handle<{ children?: RemixNode }>) {
	return () => (
		<SettingsSection save="none">
			{handle.props.children}
			<SettingsSection.Card>
				<SettingsSection.Row layout="action">
					<SettingsSection.Label>GitHub</SettingsSection.Label>
					<SettingsSection.Help>ada@example.com</SettingsSection.Help>
				</SettingsSection.Row>
			</SettingsSection.Card>
		</SettingsSection>
	);
}

export default {
	success: () => (
		<>
			<PageNotice color="success">
				<Alert.Content>
					<Alert.Description>
						{t("connections.results.connected", { provider: "GitHub" })}
					</Alert.Description>
				</Alert.Content>
			</PageNotice>
			<Section />
		</>
	),
	refused: () => (
		<>
			<PageNotice color="danger">
				<Alert.Content>
					<Alert.Description>
						{t("connections.results.taken", { provider: "GitHub" })}
					</Alert.Description>
				</Alert.Content>
			</PageNotice>
			<Section />
		</>
	),
	withAction: () => (
		<>
			<PageNotice color="warning">
				<Alert.Icon>
					<MailWarningIcon />
				</Alert.Icon>
				<Alert.Content>
					<Alert.Description>{t("backupEmail.recovering.open")}</Alert.Description>
				</Alert.Content>
				<Alert.Action>
					<Button color="warning" size="sm">
						{t("backupEmail.recovering.stop")}
					</Button>
				</Alert.Action>
			</PageNotice>
			<Section />
		</>
	),
	titledSection: () => (
		<>
			<PageNotice titled color="success">
				<Alert.Content>
					<Alert.Description>
						{t("connections.results.connected", { provider: "GitHub" })}
					</Alert.Description>
				</Alert.Content>
			</PageNotice>
			<Section>
				<SettingsSection.Header>
					<SettingsSection.Title>{t("connections.title")}</SettingsSection.Title>
				</SettingsSection.Header>
			</Section>
		</>
	),
} satisfies Stories;
