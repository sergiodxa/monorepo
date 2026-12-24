/**
 * What the checker reports. Problems are data, so an app prints them, fails a build on them or shows them in
 * an editor, and tells them apart by `kind` rather than by their text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** What a problem is about, and whether it is wrong or only unfinished. */
export const PROBLEM_SEVERITY = {
	/** A page whose frontmatter, Markdown or tags keep it from being shown. */
	"invalid-page": "error",
	/** A placeholder nothing answered, which readers would see as it was written. */
	"unfilled-text": "error",
	/** An address the wiki uses for something else, so the page is never reached there. */
	"reserved-name": "error",
	/** A page in a language the wiki is not configured with. */
	"unknown-language": "error",
	/** A title or alias two pages claim, so its links lead to only one of them. */
	"duplicate-name": "error",
	/** A template or stylesheet with a mistake in it. */
	"invalid-theme": "error",
	/** A link to a page nobody has written. */
	"broken-link": "warning",
	/** Pages a language does not have. */
	"missing-translation": "warning",
	/** A category that no page is in. */
	"unknown-category": "warning",
	/** A list of pages that shows none, though each of its categories has some. */
	"empty-list": "warning",
	/** A column that no listed page has a value for. */
	"unknown-column": "warning",
	/** An entry of the main menu that names no page. */
	"unknown-menu-page": "warning",
	/** Text that is hard to read on what is behind it. */
	"low-contrast": "warning",
	/** Something of the app's that no page is about. */
	"uncovered-id": "warning",
} as const satisfies Record<string, "error" | "warning">;

/** What a problem is about. */
export type WikiProblemKind = keyof typeof PROBLEM_SEVERITY;

/** One page in one language. */
export interface WikiProblemPage {
	slug: string;
	language: string;
}

/** Something to correct or to finish. */
export interface WikiProblem {
	kind: WikiProblemKind;
	/** An error keeps something from working; a warning is work left to do. */
	severity: "error" | "warning";
	/** What is wrong and how to correct it, in English. */
	message: string;
	/** The name the problem is about, such as a link's target, a category or a file; `null` for none. */
	subject: string | null;
	/** Every page it is found in; empty for one about the wiki's configuration. */
	pages: WikiProblemPage[];
}

/**
 * @param kind - What the problem is about, which settles its severity
 * @param message - What to correct
 * @param details - The name it is about and the pages it is found in
 */
export function problem(
	kind: WikiProblemKind,
	message: string,
	{ subject = null, pages = [] }: { subject?: string | null; pages?: WikiProblemPage[] } = {},
): WikiProblem {
	return {
		kind,
		severity: PROBLEM_SEVERITY[kind],
		message,
		subject,
		pages: pages.map(({ slug, language }) => ({ slug, language })),
	};
}
