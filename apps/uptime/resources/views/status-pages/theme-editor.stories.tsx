/**
 * A status page's theme editor: the layout open, a partial open, a refused save with its problems,
 * the preview, and its two dialogs. A phone shows the notice that asks for a wider screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { ThemeProblem } from "~/app/services/status-page-theme";
import type { ThemeReference } from "~/app/services/status-page-theme-reference";

import { DEFAULT_THEME_EDITOR_SETTINGS } from "~/app/services/theme-editor-settings";
import { STORY_INTL, STORY_TEAM } from "~/app/test/stories";
import { statusPage } from "~/app/test/story-records";
import { DEFAULT_THEME_SOURCE } from "~/resources/views/status-pages/default-theme";
import ThemeEditor, { DISCARD_ID } from "~/resources/views/status-pages/theme-editor";

const { t } = STORY_INTL;

/** A few of the variables and elements a theme reads, as the side panel lists them. */
const REFERENCE: Pick<ThemeReference, "variables" | "components"> = {
	variables: [
		{
			name: "page",
			type: "object",
			description: t("page.editStatusPage.theme.reference.variable.page"),
			fields: ["name", "title", "description", "logo_url", "url"].map((name) => ({
				name,
				type: "string",
			})),
		},
		{
			name: "overall_status",
			type: "string",
			description: t("page.editStatusPage.theme.reference.variable.overall_status"),
			fields: [],
		},
	],
	components: [
		{
			name: "status-badge",
			description: t("page.editStatusPage.theme.reference.element.status-badge"),
			attributes: [
				{
					name: "status",
					type: "string",
					description: t("page.editStatusPage.theme.reference.attribute.status"),
				},
			],
		},
	],
};

/** What every state of the editor is shown with; checking waits, since no server answers here. */
const EDITOR = {
	page: statusPage({ theme_source: DEFAULT_THEME_SOURCE, theme_enabled: true }),
	team: STORY_TEAM,
	intl: STORY_INTL,
	reference: REFERENCE,
	settings: { ...DEFAULT_THEME_EDITOR_SETTINGS, liveCheck: false, autoRefresh: false },
	settingsCookie: "theme-editor",
	saveData: false,
	file: null,
};

/** Problems in the layout and in the theme as a whole. */
const PROBLEMS: ThemeProblem[] = [
	{
		template: "layout",
		code: "unknown-partial",
		message: "Unknown partial `footer`.",
		line: 12,
		column: 8,
	},
	{
		template: "layout",
		code: "unknown-filter",
		message: "Unknown filter `titlecase`.",
		line: 3,
		column: 21,
	},
	{
		template: null,
		code: "too-many-partials",
		message: "A theme holds up to 20 partials.",
		line: null,
		column: null,
	},
];

export default {
	layoutOpen: () => <ThemeEditor {...EDITOR} />,
	partialOpen: () => <ThemeEditor {...EDITOR} file="partial-0" />,
	newPartial: () => <ThemeEditor {...EDITOR} file="new" />,
	refused: () => (
		<ThemeEditor
			{...EDITOR}
			draft={{
				enabled: true,
				layout: DEFAULT_THEME_SOURCE.layout,
				partials: [{ name: "service", source: "<p>{{ monitor.name | titlecase }}</p>\n" }],
				problems: PROBLEMS,
			}}
		/>
	),
	preview: () => (
		<div data-story-press='[data-view-option="preview"]'>
			<ThemeEditor {...EDITOR} />
		</div>
	),
	reference: () => (
		<div data-story-press='[popovertarget="theme-editor-reference"]'>
			<ThemeEditor {...EDITOR} />
		</div>
	),
	settings: () => (
		<div data-story-press='[commandfor="theme-editor-settings"][command="show-modal"]'>
			<ThemeEditor {...EDITOR} saveData />
		</div>
	),
	discarding: () => (
		<>
			<button type="button" commandfor={DISCARD_ID} command="show-modal" data-story-press="">
				{t("page.themeEditor.discard.open")}
			</button>
			<ThemeEditor {...EDITOR} />
		</>
	),
} satisfies Stories;
