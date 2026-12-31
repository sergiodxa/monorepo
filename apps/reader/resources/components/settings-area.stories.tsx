/**
 * Stories of the parts every settings page shares: the nav beside it, the nav a phone opens, a line
 * of code and the notes a change leaves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import { Alert } from "@sdxc/ui";
import { SettingsLayout } from "@sdxc/ui/app/settings-layout";

import { STORY_INTL, STORY_INTL_ES, StoryPress } from "~/app/test/stories";
import { STORY_ENDPOINT } from "~/app/test/story-settings";
import {
	SettingsCode,
	SettingsNote,
	settingsNav,
	SettingsPhoneNav,
	SettingsSideNav,
} from "~/resources/components/settings-area";

/** The nav's groups on the page of filters, and on the settings page in Spanish. */
const FILTERS = settingsNav(STORY_INTL, "filters", { filters: true });
const SETTINGS_ES = settingsNav(STORY_INTL_ES, null, { filters: false });

/**
 * The nav as a page of the area holds it: beside the page where there is room, and as one row over
 * it on a phone.
 */
function Nav(handle: Handle<{ spanish?: boolean }>) {
	return () => {
		let intl = handle.props.spanish ? STORY_INTL_ES : STORY_INTL;
		let nav = handle.props.spanish ? SETTINGS_ES : FILTERS;
		return (
			<SettingsLayout>
				<SettingsSideNav sections={nav.sections} label={nav.labels.nav} />
				<SettingsLayout.Content>
					<SettingsPhoneNav
						sections={nav.sections}
						label={nav.labels.nav}
						jump={intl.t("settings.nav.jump")}
					/>
				</SettingsLayout.Content>
			</SettingsLayout>
		);
	};
}

export default {
	nav: () => <Nav />,
	navOpenOnAPhone: () => (
		<StoryPress selector='[data-slot="settings-phone-nav"] summary'>
			<Nav />
		</StoryPress>
	),
	navInSpanish: () => <Nav spanish />,
	code: () => (
		<>
			<SettingsCode>{STORY_ENDPOINT}</SettingsCode>
			<SettingsCode>{"story-token-".repeat(12)}</SettingsCode>
		</>
	),
	notes: () => (
		<>
			{(["success", "warning", "danger"] as const).map((color) => (
				<SettingsNote key={color} color={color}>
					<Alert.Description>{STORY_INTL.t("settings.nav.jump")}</Alert.Description>
				</SettingsNote>
			))}
		</>
	),
} satisfies Stories;
