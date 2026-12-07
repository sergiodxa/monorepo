/**
 * The settings Notes shows in its Settings window. The app config builds the window from this
 * catalog, and its `SettingsTypes` declaration types every `settings` call against it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as settings from "@sdxc/desktop/macos/settings";

const SETTINGSET = settings.define({
	order: settings.select({
		label: "Show notes",
		default: "newest",
		options: [
			{ value: "newest", label: "Newest first" },
			{ value: "oldest", label: "Oldest first" },
		],
	}),
	badge: settings.toggle({ label: "Show the note count on the dock icon", default: true }),
	notify: settings.toggle({
		label: "Notify when a note is saved",
		default: false,
		description: "macOS asks for permission the first time.",
	}),
	widgetRows: settings.number({
		label: "Notes in the widget",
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
