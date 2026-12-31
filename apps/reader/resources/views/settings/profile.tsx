/**
 * The way out of the settings to where a reader changes their name, picture, email and
 * password, and deletes their account: the identity provider's own page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { LinkButton } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app/settings-section";

import { SETTINGS_ANCHORS } from "~/resources/components/settings-area";

export namespace ProfileSection {
	export interface Props {
		intl: I18n;
		/** Where the reader's account is managed. */
		accountHref: string;
	}
}

/**
 * Renders the one row that leads there, since all of it belongs to every app they sign in to.
 */
export default function ProfileSection(handle: Handle<ProfileSection.Props>) {
	return () => {
		let { accountHref, intl } = handle.props;

		return (
			<SettingsSection id={SETTINGS_ANCHORS.profile} save="none">
				<SettingsSection.Header>
					<SettingsSection.Title>{intl.t("settings.profile.legend")}</SettingsSection.Title>
				</SettingsSection.Header>
				<SettingsSection.Card>
					<SettingsSection.Row>
						<SettingsSection.Label>{intl.t("settings.profile.label")}</SettingsSection.Label>
						<SettingsSection.Help>{intl.t("settings.profile.description")}</SettingsSection.Help>
						<SettingsSection.Control>
							<LinkButton
								href={accountHref}
								data-rmx-document=""
								color="neutral"
								variant="outline"
								size="sm"
							>
								{intl.t("settings.profile.manage")}
							</LinkButton>
						</SettingsSection.Control>
					</SettingsSection.Row>
				</SettingsSection.Card>
			</SettingsSection>
		);
	};
}
