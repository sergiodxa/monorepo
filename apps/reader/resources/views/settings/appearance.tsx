/**
 * How the reader's pages are painted, and the face the words they came here to read are set
 * in: two choices and the one button that keeps them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { text } from "@sdxc/u/typography";
import { Select, Text } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app/settings-section";

import type { Presentation } from "~/app/initializers/cookies";

import { FACE_FIELD, THEME_FIELD } from "~/app/http/fields";
import { READING_FACES, THEMES } from "~/database/schema";
import { SETTINGS_ANCHORS } from "~/resources/components/settings-area";
import routes from "~/routes/web";

/** Ties the scheme picker to the label naming it. */
const THEME_ID = "settings-theme";

/** Ties the reading-face picker to its own label, beside the scheme. */
const FACE_ID = "settings-face";

export namespace AppearanceSection {
	export interface Props {
		intl: I18n;
		/** What is stored for this reader. */
		current: Presentation;
		/** Whether a submission just landed. */
		saved: boolean;
	}
}

/**
 * Renders the form, which posts and reloads, so a browser running no script changes both. What
 * a submission did is quiet text beside the button, where the reader just pressed.
 */
export default function AppearanceSection(handle: Handle<AppearanceSection.Props>) {
	return () => {
		let { current, intl, saved } = handle.props;

		return (
			<SettingsSection id={SETTINGS_ANCHORS.appearance} save="explicit">
				<SettingsSection.Header>
					<SettingsSection.Title>{intl.t("settings.appearance.legend")}</SettingsSection.Title>
					<SettingsSection.Description>
						{intl.t("settings.appearance.description")}
					</SettingsSection.Description>
				</SettingsSection.Header>
				<SettingsSection.Form action={routes.appearance.href()}>
					<SettingsSection.Row>
						<SettingsSection.Label for={THEME_ID}>
							{intl.t("settings.appearance.theme.label")}
						</SettingsSection.Label>
						<SettingsSection.Control>
							<Select id={THEME_ID} name={THEME_FIELD}>
								{THEMES.map((name) => (
									<Select.Option key={name} value={name} selected={name === current.theme}>
										{intl.t(`settings.appearance.theme.names.${name}`)}
									</Select.Option>
								))}
							</Select>
						</SettingsSection.Control>
					</SettingsSection.Row>

					<SettingsSection.Row>
						<SettingsSection.Label for={FACE_ID}>
							{intl.t("settings.appearance.face.label")}
						</SettingsSection.Label>
						<SettingsSection.Help>{intl.t("settings.appearance.face.hint")}</SettingsSection.Help>
						<SettingsSection.Control>
							<Select id={FACE_ID} name={FACE_FIELD}>
								{READING_FACES.map((name) => (
									<Select.Option key={name} value={name} selected={name === current.face}>
										{intl.t(`settings.appearance.face.names.${name}`)}
									</Select.Option>
								))}
							</Select>
						</SettingsSection.Control>
					</SettingsSection.Row>
					<SettingsSection.Footer>
						<SettingsSection.Save>{intl.t("settings.appearance.save")}</SettingsSection.Save>
						{saved ? (
							<Text role="status" mix={[text("sm"), fg("success")]}>
								{intl.t("settings.appearance.saved")}
							</Text>
						) : null}
					</SettingsSection.Footer>
				</SettingsSection.Form>
			</SettingsSection>
		);
	};
}
