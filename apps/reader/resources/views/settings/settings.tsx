/**
 * The settings area around whatever page of it is being read: the nav that reaches every
 * section, beside the sections themselves, and folded above them on a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { SettingsLayout } from "@sdxc/ui/app/settings-layout";

import type { SettingsPage as SettingsPageName } from "~/resources/components/settings-area";

import {
	anchoredSections,
	SettingsPhoneNav,
	SettingsSideNav,
	settingsNav,
} from "~/resources/components/settings-area";

export namespace SettingsPage {
	export interface Props {
		intl: I18n;
		/** The page being shown, or `null` on `/settings`, whose sections are all on screen. */
		current: SettingsPageName | null;
		/**
		 * Whether the nav is drawn. A support visitor reads one page of the area on its own.
		 * @default true
		 */
		nav?: boolean;
		/** Whether filters are switched on, which is when their page answers. */
		filters: boolean;
		/** The sections, in the order they are read. */
		children: RemixNode;
	}
}

/**
 * Renders the nav beside the sections. A phone, which hides the side nav on a section page,
 * reaches them through the folded one.
 */
export default function SettingsPage(handle: Handle<SettingsPage.Props>) {
	return () => {
		let { children, current, filters, intl, nav: hasNav = true } = handle.props;
		let nav = settingsNav(intl, current, { filters });

		return (
			<SettingsLayout page="section" mix={[current === null ? anchoredSections() : null]}>
				{hasNav && <SettingsSideNav sections={nav.sections} label={nav.labels.nav} />}
				<SettingsLayout.Content>
					{hasNav && (
						<SettingsPhoneNav
							sections={nav.sections}
							label={nav.labels.nav}
							jump={intl.t("settings.nav.jump")}
						/>
					)}

					{children}
				</SettingsLayout.Content>
			</SettingsLayout>
		);
	};
}
