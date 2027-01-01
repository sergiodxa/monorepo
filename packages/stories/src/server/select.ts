/**
 * Finds the stories a command line names. A story, its file, the view beside it and a folder are
 * all paths, so whoever edits a component can pass the path they already have.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { relative, resolve, sep } from "node:path";

import type { Project, Story, StoryFile } from "./project.js";

import { isWithin } from "./project.js";

/** How many stories to suggest for a path that names none. */
const MAX_SUGGESTIONS = 5;

/** What some paths name. */
export interface Selection {
	/** Files with only their named stories, in the order the app has them. */
	files: StoryFile[];
	/** The paths that name nothing, each with stories it may have meant. */
	unknown: { path: string; suggestions: string[] }[];
}

/** Picks the stories under `paths`, loading no other file unless a path names nothing. */
export async function findStories(project: Project, paths: readonly string[]): Promise<Selection> {
	if (paths.length === 0) return { files: await project.files(), unknown: [] };
	let ids = paths.map((path) => toId(project.root, path));
	let files = await project.files((file) =>
		ids.some((id) => isWithin(file, id) || isWithin(id, file)),
	);
	let selection = selectStories(project.root, files, paths);
	if (selection.unknown.length === 0) return selection;
	return selectStories(project.root, await project.files(), paths);
}

/**
 * Picks the stories under `paths`, or every one when there are none. `views/list.tsx`,
 * `views/list.stories.tsx` and `views/list` name a file's stories, `views/list/empty` one of them
 * and `views` all in a folder.
 *
 * @param root - Absolute path of the app's folder, which the paths start from.
 */
export function selectStories(
	root: string,
	files: readonly StoryFile[],
	paths: readonly string[],
): Selection {
	if (paths.length === 0) return { files: [...files], unknown: [] };

	let ids = paths.map((path) => toId(root, path));
	let selected = files.flatMap((file) => {
		if (ids.some((id) => isWithin(file.id, id))) return [file];
		let stories = file.stories.filter((story) => ids.includes(story.id));
		return stories.length > 0 ? [{ ...file, stories }] : [];
	});
	let all = files.flatMap((file) => file.stories);
	let unknown = paths.flatMap((path, index) => {
		let id = ids[index]!;
		let isKnown = files.some((file) => isWithin(file.id, id)) || all.some((s) => s.id === id);
		return isKnown ? [] : [{ path, suggestions: suggest(id, all) }];
	});
	return { files: selected, unknown };
}

/** Says a path names no story, with the ones it may have meant. */
export function describeUnknown({
	path,
	suggestions,
}: {
	path: string;
	suggestions: string[];
}): string {
	let hint = suggestions.map((id) => `\n  ${id}`).join("");
	return `No story at "${path}".${hint && ` Did you mean one of these?${hint}`}`;
}

/** A path as ids are written: from the app's root, with `/` and without its extension. */
function toId(root: string, path: string): string {
	let fromRoot = relative(root, resolve(root, path)).split(sep).join("/");
	return fromRoot.replace(/(?:\.stories)?\.[jt]sx?$/, "");
}

/** The stories of the file `id` is inside of, or else those with the last part of `id` in theirs. */
function suggest(id: string, stories: readonly Story[]): string[] {
	let slash = id.lastIndexOf("/");
	let siblings = stories.filter(
		(story) => slash > 0 && story.id.startsWith(id.slice(0, slash + 1)),
	);
	let isInFile = siblings.some((story) => story.id === `${id.slice(0, slash)}/${story.name}`);
	let name = id.slice(slash + 1).toLowerCase();
	let found = isInFile
		? siblings
		: stories.filter((story) => story.id.toLowerCase().includes(name));
	return found.slice(0, MAX_SUGGESTIONS).map((story) => story.id);
}
