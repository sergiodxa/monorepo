/**
 * Tests which stories a path on the command line picks, and what is suggested for one that picks
 * none.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { StoryFile } from "./project.js";

import { selectStories } from "./select.js";

/** A story file with stories of the given names. */
function file(id: string, ...names: string[]): StoryFile {
	let stories = names.map((name) => ({ id: `${id}/${name}`, name, render: () => null }));
	return { id, path: `${id}.stories.tsx`, stories, frames: {}, skipDiff: [] };
}

const FILES = [
	file("views/list", "empty", "long"),
	file("views/list-item", "plain"),
	file("emails/invite", "team"),
];

/** Ids of the stories `paths` pick. */
function pick(...paths: string[]) {
	let { files } = selectStories("/app", FILES, paths);
	return files.flatMap((picked) => picked.stories.map((story) => story.id));
}

test("picks every story without paths, or for the app's own folder", () => {
	expect(pick()).toHaveLength(4);
	expect(pick(".")).toHaveLength(4);
});

test("picks a file's stories by its id, its path or the view beside it", () => {
	let stories = ["views/list/empty", "views/list/long"];
	expect(pick("views/list")).toEqual(stories);
	expect(pick("views/list.stories.tsx")).toEqual(stories);
	expect(pick("./views/list.tsx")).toEqual(stories);
	expect(pick("/app/views/list.tsx")).toEqual(stories);
});

test("picks a folder and one story, each once and in the app's order", () => {
	expect(pick("views/")).toEqual(["views/list/empty", "views/list/long", "views/list-item/plain"]);
	expect(pick("views/list/long")).toEqual(["views/list/long"]);
	expect(pick("emails/invite/team", "views/list/long", "emails")).toEqual([
		"views/list/long",
		"emails/invite/team",
	]);
});

test("suggests a file's stories for a wrong name, and similar ids for a wrong folder", () => {
	let { unknown } = selectStories("/app", FILES, ["views/list/full", "pages/invite", "gone"]);
	expect(unknown).toEqual([
		{ path: "views/list/full", suggestions: ["views/list/empty", "views/list/long"] },
		{ path: "pages/invite", suggestions: ["emails/invite/team"] },
		{ path: "gone", suggestions: [] },
	]);
});
