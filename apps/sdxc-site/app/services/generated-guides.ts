/**
 * The guides a package site draws from records rather than from a Markdown file: the
 * `@sdxc/ui` theme contract and each namespace's Foundations page. They list and answer
 * under `/pkg/ui/guides/<slug>` beside any written guide, so a reader meets them as guides.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { THEMING_SUMMARY, THEMING_TITLE } from "~/app/services/catalogue-markdown";
import { THEMING_SLUG } from "~/app/services/theming";
import { FOUNDATIONS } from "~/resources/content/foundations";

/** One generated guide, as a list and the sidebar name it. */
export interface GeneratedGuide {
	slug: string;
	title: string;
	summary: string;
}

/**
 * The generated guides of a package site in reading order, the theme contract ahead of the
 * namespaces' Foundations; every other package has none.
 */
export function listGeneratedGuides(site: string): GeneratedGuide[] {
	if (site !== "ui") return [];
	return [
		{ slug: THEMING_SLUG, title: THEMING_TITLE, summary: THEMING_SUMMARY },
		...FOUNDATIONS.map((foundations) => ({
			slug: foundations.slug,
			title: foundations.title,
			summary: foundations.summary,
		})),
	];
}
