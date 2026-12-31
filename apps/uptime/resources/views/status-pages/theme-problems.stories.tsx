/**
 * What the theme editor's preview shows in place of a theme that cannot render.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { ThemeProblem } from "~/app/services/status-page-theme";

import { STORY_INTL } from "~/app/test/stories";
import ThemeProblems from "~/resources/views/status-pages/theme-problems";

/** Two problems with a place to go to, and one about the theme as a whole. */
const PROBLEMS: ThemeProblem[] = [
	{
		template: "layout",
		code: "unknown-partial",
		message: "Unknown partial `footer`.",
		line: 12,
		column: 8,
	},
	{
		template: "service",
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
	several: () => <ThemeProblems problems={PROBLEMS} intl={STORY_INTL} />,
	one: () => <ThemeProblems problems={PROBLEMS.slice(0, 1)} intl={STORY_INTL} />,
} satisfies Stories;
