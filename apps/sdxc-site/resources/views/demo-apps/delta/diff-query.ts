/**
 * The view queries a Delta diff screen keeps in the address: unified or split, expanded
 * context, loaded large files. The island reads them in the browser; the server ignores them
 * when it builds HTML so every query of a path answers the same body.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hunk } from "@sdxc/diff";
import type { Diff } from "@sdxc/ui/app/diff";

/** Query names a diff screen reads in the browser and ignores when building HTML. */
export const DIFF_VIEW_PARAMS = ["diff", "expand", "load", "comment"] as const;

/** The data the island paints one file from, without another request. */
export interface DiffFilePayload {
	path: string;
	id: string;
	language?: string;
	hunks: Hunk[];
	/** The file on the new side, for expanding context; absent when the walk cannot rebuild it. */
	lines?: string[];
	lazy: boolean;
	comments: boolean;
}

/** The view an address asks for; unified unless it says split. */
export function readView(url: URL): Diff.View {
	return url.searchParams.get("diff") === "split" ? "split" : "unified";
}

/** How many extra lines of context the address asks for around a file's hunks. */
export function expandedBy(url: URL, path: string): number {
	let total = 0;
	for (let value of url.searchParams.getAll("expand")) {
		let colon = value.lastIndexOf(":");
		if (colon === -1 || value.slice(0, colon) !== path) continue;
		let lines = Number(value.slice(colon + 1));
		if (Number.isSafeInteger(lines) && lines > 0) total = Math.max(total, lines);
	}
	return Math.min(total, 10_000);
}

/** The page's address with one file's expansion set to `lines`, the rest of its query kept. */
export function withExpansion(url: URL, path: string, lines: number): URL {
	let next = new URL(url);
	let kept = next.searchParams
		.getAll("expand")
		.filter((value) => value.slice(0, value.lastIndexOf(":")) !== path);
	next.searchParams.delete("expand");
	for (let value of [...kept, `${path}:${lines}`]) next.searchParams.append("expand", value);
	next.searchParams.delete("toast");
	return next;
}

/** The page's address with one more file drawn whole, the rest of its query kept. */
export function withLoaded(url: URL, path: string): URL {
	let next = new URL(url);
	if (!next.searchParams.getAll("load").includes(path)) next.searchParams.append("load", path);
	next.searchParams.delete("toast");
	return next;
}

/** An address as a link writes it: path, query and an optional fragment. */
export function local(url: URL, hash?: string): string {
	return `${url.pathname}${url.search}${hash === undefined ? "" : `#${hash}`}`;
}
