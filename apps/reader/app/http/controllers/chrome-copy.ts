/**
 * The words the signed-in chrome is drawn with: its navigation, its search box and the sheet
 * listing every key. They come from a dictionary alone, so the chrome can be drawn wherever
 * there is one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Shortcuts } from "~/resources/components/shortcuts";
import type { AppLayout } from "~/resources/layouts/app";

/**
 * What the sidebar, the top bar and the reader's own menu say.
 *
 * @param intl - The request's dictionary.
 * @param options.saving - Whether posts can be kept, which is what gives the saved list a row.
 */
export function navCopy(intl: I18n, options: { saving: boolean }): AppLayout.Nav {
	return {
		label: intl.t("nav.label"),
		reading: intl.t("nav.reading"),
		saved: options.saving ? intl.t("nav.saved") : null,
		searchLabel: intl.t("search.label"),
		searchPlaceholder: intl.t("search.placeholder"),
		openSidebar: intl.t("nav.openSidebar"),
		closeSidebar: intl.t("nav.closeSidebar"),
		skip: intl.t("nav.skip"),
		collapse: intl.t("nav.collapse"),
		help: intl.t("nav.help"),
		paletteTrigger: intl.t("nav.palette.trigger"),
		toasts: intl.t("nav.toasts"),
		dismiss: intl.t("nav.dismiss"),
		settings: intl.t("nav.settings"),
		account: intl.t("nav.account"),
		manageAccount: intl.t("nav.manageAccount"),
		logout: intl.t("nav.logout"),
	};
}

/**
 * What the sheet of keys prints. It renders only in a browser, so every line of it is
 * translated here and travels to the page as a prop.
 *
 * @param intl - The request's dictionary.
 */
export function shortcutsCopy(intl: I18n): Shortcuts.Copy {
	return {
		open: intl.t("shortcuts.open"),
		description: intl.t("shortcuts.description"),
		close: intl.t("shortcuts.close"),
		or: intl.t("shortcuts.or"),
		noUnread: intl.t("shortcuts.noUnread"),
		groups: {
			reading: intl.t("shortcuts.groups.reading"),
			feeds: intl.t("shortcuts.groups.feeds"),
			general: intl.t("shortcuts.groups.general"),
			other: intl.t("shortcuts.groups.other"),
		},
		keys: {
			nextPost: intl.t("shortcuts.keys.nextPost"),
			previousPost: intl.t("shortcuts.keys.previousPost"),
			nextUnread: intl.t("shortcuts.keys.nextUnread"),
			openPost: intl.t("shortcuts.keys.openPost"),
			markRead: intl.t("shortcuts.keys.markRead"),
			savePost: intl.t("shortcuts.keys.savePost"),
			checkFeeds: intl.t("shortcuts.keys.checkFeeds"),
			nextFeed: intl.t("shortcuts.keys.nextFeed"),
			previousFeed: intl.t("shortcuts.keys.previousFeed"),
			search: intl.t("shortcuts.keys.search"),
			/** The palette's own label, so its key lists once when the palette registers it. */
			goTo: intl.t("nav.palette.open"),
			help: intl.t("shortcuts.keys.help"),
		},
	};
}
