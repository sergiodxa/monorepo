/**
 * The settings Notes shows in its Settings window. The app config builds the window from this
 * catalog, and its `SettingsTypes` declaration types every `settings` call against it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as settings from "@sdxc/desktop/macos/settings";

import labels from "./labels";

const SETTINGSET = settings.define({
	order: settings.select({
		label: labels.t("native.settings.order"),
		default: "newest",
		options: [
			{ value: "newest", label: labels.t("native.settings.newest") },
			{ value: "oldest", label: labels.t("native.settings.oldest") },
		],
	}),
	badge: settings.toggle({ label: labels.t("native.settings.badge"), default: true }),
	notify: settings.toggle({
		label: labels.t("native.settings.notify"),
		default: false,
		description: labels.t("native.settings.notifyDescription"),
	}),
	widgetRows: settings.number({
		label: labels.t("native.settings.widgetRows"),
		default: 3,
		min: 1,
		max: 5,
		step: 1,
	}),
});

export default SETTINGSET;

declare module "@sdxc/desktop/macos/settings" {
	/** Types every `settings` call against the Notes catalog. */
	interface SettingsTypes {
		catalog: typeof SETTINGSET;
	}
}
