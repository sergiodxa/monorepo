/**
 * What the browsing UI is showing, kept whole in the URL so a copied link opens the same story
 * at the same width and color scheme for whoever follows it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isGridSize } from "./grid.js";

/** A color scheme the story can be shown in, apart from the system's own. */
export type Scheme = "light" | "dark";

/** The way text runs, and with it the side a layout starts from. */
export type Direction = "ltr" | "rtl";

/** What is open and how; an absent part takes its default and stays out of the URL. */
export type View = {
	/** The open story's id; absent when the app has none. */
	story?: string;
	/** Name of the chosen viewport; absent at full width. */
	width?: string;
	/** Absent when the story follows the system's setting. */
	scheme?: Scheme;
	/** Absent when the story runs the way its page declares. */
	dir?: Direction;
	/** Cell size in pixels of the grid drawn over the story; absent for none. */
	grid?: number;
};

/** What picking the open story needs to know about a file. */
export interface FileStories {
	id: string;
	stories: ReadonlyArray<{ id: string }>;
}

/**
 * Reads the view from the URL's query. A story that is gone or misspelled still opens, so its
 * own page can say so; an unknown width, scheme, direction or grid falls back to its default.
 */
export function readView(
	query: URLSearchParams,
	files: readonly FileStories[],
	viewports: Readonly<Record<string, number>>,
): View {
	let width = query.get("width") ?? "";
	let scheme = query.get("scheme");
	let dir = query.get("dir");
	let grid = Number(query.get("grid") ?? "");
	let first = files.find((file) => file.stories.length > 0)?.stories[0]?.id ?? files[0]?.id;
	return {
		story: query.get("story") ?? first,
		width: Object.hasOwn(viewports, width) ? width : undefined,
		scheme: scheme === "light" || scheme === "dark" ? scheme : undefined,
		dir: isDirection(dir) ? dir : undefined,
		grid: isGridSize(grid) ? grid : undefined,
	};
}

/** The URL of a view on this server. */
export function viewHref(view: View): string {
	let query = Object.entries(view)
		.filter((entry): entry is [string, string | number] => entry[1] !== undefined)
		.map(([name, value]) => `${name}=${encodeURIComponent(value).replaceAll("%2F", "/")}`);
	return query.length > 0 ? `/?${query.join("&")}` : "/";
}

/** Whether a query's value is a direction. */
export function isDirection(value: string | null): value is Direction {
	return value === "ltr" || value === "rtl";
}

/** The URL of a story's own page, in the direction its page declares or in another one. */
export function storyHref(id: string, dir?: Direction): string {
	let path = `/stories/${id.split("/").map(encodeURIComponent).join("/")}`;
	return dir === undefined ? path : `${path}?dir=${dir}`;
}
