/**
 * What the browsing UI is showing, kept whole in the URL so a copied link opens the same story
 * at the same width and color scheme for whoever follows it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A color scheme the story can be shown in, apart from the system's own. */
export type Scheme = "light" | "dark";

/** What is open and how; an absent part takes its default and stays out of the URL. */
export type View = {
	/** The open story's id; absent when the app has none. */
	story?: string;
	/** Name of the chosen viewport; absent at full width. */
	width?: string;
	/** Absent when the story follows the system's setting. */
	scheme?: Scheme;
};

/** What picking the open story needs to know about a file. */
export interface FileStories {
	id: string;
	stories: ReadonlyArray<{ id: string }>;
}

/**
 * Reads the view from the URL's query. A story that is gone or misspelled still opens, so its
 * own page can say so; an unknown width or scheme falls back to its default.
 */
export function readView(
	query: URLSearchParams,
	files: readonly FileStories[],
	viewports: Readonly<Record<string, number>>,
): View {
	let width = query.get("width") ?? "";
	let scheme = query.get("scheme");
	let first = files.find((file) => file.stories.length > 0)?.stories[0]?.id ?? files[0]?.id;
	return {
		story: query.get("story") ?? first,
		width: Object.hasOwn(viewports, width) ? width : undefined,
		scheme: scheme === "light" || scheme === "dark" ? scheme : undefined,
	};
}

/** The URL of a view on this server. */
export function viewHref(view: View): string {
	let query = Object.entries(view)
		.filter((entry): entry is [string, string] => entry[1] !== undefined)
		.map(([name, value]) => `${name}=${encodeURIComponent(value).replaceAll("%2F", "/")}`);
	return query.length > 0 ? `/?${query.join("&")}` : "/";
}

/** The URL of a story's own page. */
export function storyHref(id: string): string {
	return `/stories/${id.split("/").map(encodeURIComponent).join("/")}`;
}
