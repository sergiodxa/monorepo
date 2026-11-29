/**
 * Every string Relay hands a component through its `labels`, in one place, so the words a
 * person reads hundreds of times a day stay consistent: Verb + Noun buttons, past-tense
 * toasts that echo them, and one name for each mailbox wherever it appears.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CommandPalette } from "@sdxc/ui/app/command-palette";
import type { DetailSheet } from "@sdxc/ui/app/detail-sheet";
import type { KeyboardHelp } from "@sdxc/ui/app/keyboard-help";

import type { DemoFilterBar, DemoViewOptions } from "~/resources/components/demo-list-bars";

/** The shell's landmark, skip link, phone menu and collapse toggle. */
export const SHELL_LABELS = {
	nav: "Relay",
	skip: "Skip to content",
	menu: "Open navigation",
	close: "Close navigation",
	collapse: "Collapse sidebar",
};

/** The inbox's resize handle and the phone back link. */
export const SPLIT_LABELS = {
	resizeList: "Resize conversations",
	back: "Conversations",
};

/** The command palette's chrome. */
export const PALETTE_LABELS: CommandPalette.Labels = {
	title: "Command menu",
	open: "Open command menu",
	placeholder: "Search conversations, contacts or commands…",
	results: "{count} results",
	back: "Back",
	close: "Close",
};

/** The command menu's Recent heading and what it says when nothing matches. */
export const PALETTE_COPY = {
	recent: "Recent",
	noResults: "Nothing matches",
	noResultsHint: "Try a person, a company or a subject.",
};

/** The keyboard help sheet's chrome. */
export const HELP_LABELS: KeyboardHelp.Labels = {
	title: "Keyboard shortcuts",
	close: "Close",
	or: "or",
	open: "Show keyboard shortcuts",
	general: "General",
	other: "More",
};

/** The contacts toolbar. */
export const FILTER_LABELS: DemoFilterBar.Labels = {
	toolbar: "Filter contacts",
	tabs: "Contact lists",
	filters: "Filters",
	apply: "Apply",
	is: "is",
	isAnyOf: "is any of",
	clear: "Clear filters",
	remove: "Remove",
	options: "View",
};

/** The contacts display popover. */
export const VIEW_OPTIONS_LABELS: DemoViewOptions.Labels = {
	trigger: "Display",
	layout: "Layout",
	grouping: "Grouping",
	ordering: "Ordering",
	density: "Density",
	properties: "Properties",
	apply: "Apply",
	setDefault: "Set as default",
};

/** The contact peek sheet. */
export const SHEET_LABELS: DetailSheet.Labels = {
	close: "Close",
	copyLink: "Copy link",
	linkCopied: "Link copied",
	previous: "Previous contact",
	next: "Next contact",
	position: "Contact",
};

/** The settings section nav. */
export const SETTINGS_LABELS = { nav: "Settings", back: "Settings" };

/** The read and star toggles' names and their failure word. */
export const TOGGLE_LABELS = {
	star: "Star conversation",
	read: "Mark as read",
	failed: "Failed",
} as const;
