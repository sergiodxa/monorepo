/**
 * An app as the stories server sees it: its `*.stories.tsx` files, its optional
 * `.config/stories.tsx`, and the copy of Remix its views render with. A file that cannot be
 * imported is kept with its error, so one broken view leaves every other story reachable.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { existsSync } from "node:fs";
import { readdir } from "node:fs/promises";
import { join, relative } from "node:path";

import type { Handle, RemixNode } from "@remix-run/component";
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { Stories, StoriesConfig, StoryFrames } from "../index.js";

import "./file-imports.js";

import type { Dirent } from "node:fs";

/** The one optional file an app writes, from its root. */
export const CONFIG_FILE = ".config/stories.tsx";

/** What makes a file a story file. */
const STORY_SUFFIX = ".stories.tsx";

const DEFAULT_VIEWPORTS = { xs: 390, sm: 640, md: 768, lg: 1024, xl: 1280 };

/** One state of a view. */
export interface Story {
	/** The story's path under `/stories/`: its file's path without the suffix, then its name. */
	id: string;
	name: string;
	render: () => RemixNode;
}

/** One `*.stories.tsx` file. */
export interface StoryFile {
	/** The file's path from the app's root, without `.stories.tsx`. */
	id: string;
	/** The file's path from the app's root. */
	path: string;
	/** In the order the file declares them; empty when the file failed to load. */
	stories: Story[];
	/** What the file's stories show in their frames, by path. */
	frames: StoryFrames;
	/** Ids of the stories a comparison of pictures leaves out. */
	skipDiff: string[];
	/** Why the file could not be used. */
	error?: Error;
}

/** The component `.config/stories.tsx` default-exports. */
export type StoriesLayout = (handle: Handle<{ children: RemixNode }>) => () => RemixNode;

/** `.config/stories.tsx` with every default filled in. */
export interface ProjectConfig {
	/** Absolute path of the file, which is also what the CSS is built from; absent without one. */
	path?: string;
	/** The component every story renders inside. */
	layout?: StoriesLayout;
	viewports: Readonly<Record<string, number>>;
	/** Absolute path of the static files' folder. */
	public: string;
}

/** What a path under `/stories/` names. */
export interface StoryMatch {
	file: StoryFile;
	/** Absent when the path names the file alone. */
	story?: Story;
}

/** Turns anything thrown into an `Error`, since a module may throw any value. */
export function toError(thrown: unknown): Error {
	return thrown instanceof Error ? thrown : new Error(String(thrown));
}

/** Whether `id` is `folder` or sits under it; the app's own folder, `""`, holds every id. */
export function isWithin(id: string, folder: string): boolean {
	return folder === "" || id === folder || id.startsWith(`${folder}/`);
}

/** Reads one app's stories and settings from its folder. */
export class Project {
	/** Absolute path of the app's folder. */
	readonly root: string;

	/** @param root - Absolute path of the app's folder. */
	constructor(root: string) {
		this.root = root;
	}

	/**
	 * The app's settings, or why its config file could not be used. An app without the file gets
	 * every default.
	 */
	async config(): Promise<Result<ProjectConfig, Error>> {
		let path = join(this.root, CONFIG_FILE);
		let defaults = { viewports: DEFAULT_VIEWPORTS, public: join(this.root, "public") };
		if (!existsSync(path)) return success(defaults);

		try {
			let module: { default?: unknown; config?: StoriesConfig } = await import(path);
			let layout = module.default;
			if (layout !== undefined && typeof layout !== "function") {
				return failure(new Error(`The default export of ${CONFIG_FILE} is not a component`));
			}
			return success({
				path,
				layout: layout as StoriesLayout | undefined,
				viewports: module.config?.viewports ?? defaults.viewports,
				public: join(this.root, module.config?.public ?? "public"),
			});
		} catch (thrown) {
			return failure(toError(thrown));
		}
	}

	/**
	 * Every story file, ordered by path. Files added since the last call are found.
	 *
	 * @param isWanted - Picks files by id before they load, since loading runs their whole view.
	 */
	async files(isWanted: (id: string) => boolean = () => true): Promise<StoryFile[]> {
		let paths = await storyPaths(this.root, this.root);
		let wanted = paths.filter((path) => isWanted(path.slice(0, -STORY_SUFFIX.length)));
		return Promise.all(wanted.sort().map((path) => loadStoryFile(this.root, path)));
	}

	/** The file and story `id` names, or `undefined` when there is neither. */
	async find(id: string): Promise<StoryMatch | undefined> {
		for (let file of await this.files((file) => isWithin(id, file))) {
			if (file.id === id) return { file };
			let story = file.stories.find((candidate) => candidate.id === id);
			if (story) return { file, story };
			if (file.error && id.startsWith(`${file.id}/`)) return { file };
		}
		return undefined;
	}
}

/**
 * Story files under `folder`, as paths from `root`. Installed packages and folders whose name
 * starts with a dot hold no stories of the app, so the walk stays quick in a large project.
 */
async function storyPaths(root: string, folder: string): Promise<string[]> {
	let entries: Dirent[] = await readdir(folder, { withFileTypes: true });
	let found = await Promise.all(
		entries.map(async (entry) => {
			let path = join(folder, entry.name);
			if (entry.isDirectory()) {
				if (entry.name === "node_modules" || entry.name.startsWith(".")) return [];
				return storyPaths(root, path);
			}
			return entry.name.endsWith(STORY_SUFFIX) ? [relative(root, path)] : [];
		}),
	);
	return found.flat();
}

/** Imports one story file and names each function it default-exports. */
async function loadStoryFile(root: string, path: string): Promise<StoryFile> {
	let id = path.slice(0, -STORY_SUFFIX.length);
	let empty = { id, path, stories: [], frames: {}, skipDiff: [] };
	try {
		let module: { default?: unknown; frames?: unknown; skipDiff?: unknown } = await import(
			join(root, path)
		);
		let stories = readStories(id, module.default);
		if (isFailure(stories)) return { ...empty, error: stories.error };
		let frames = readFrames(module.frames);
		if (isFailure(frames)) return { ...empty, error: frames.error };
		let skipDiff = readSkipDiff(stories.data, module.skipDiff);
		if (isFailure(skipDiff)) return { ...empty, error: skipDiff.error };
		return { id, path, stories: stories.data, frames: frames.data, skipDiff: skipDiff.data };
	} catch (thrown) {
		return { ...empty, error: toError(thrown) };
	}
}

/** Checks a story file's default export, whose type is unknown until it loads. */
function readStories(id: string, exported: unknown): Result<Story[], Error> {
	if (typeof exported !== "object" || exported === null) {
		return failure(new Error("The file has to default-export an object of stories"));
	}
	let stories: Story[] = [];
	for (let [name, render] of Object.entries(exported as Stories)) {
		if (typeof render !== "function") {
			return failure(new Error(`"${name}" is not a function that returns a view`));
		}
		stories.push({ id: `${id}/${name}`, name, render });
	}
	return success(stories);
}

/** The stories a file's `skipDiff` export names, each of which has to be one of its own. */
function readSkipDiff(stories: readonly Story[], exported: unknown): Result<string[], Error> {
	if (exported === undefined) return success([]);
	if (exported === true) return success(stories.map((story) => story.id));
	if (!Array.isArray(exported)) {
		return failure(new Error("`skipDiff` has to be `true` or a list of names of stories"));
	}
	let ids: string[] = [];
	for (let name of exported) {
		let story = stories.find((candidate) => candidate.name === name);
		if (!story) return failure(new Error(`\`skipDiff\` names "${name}", which is not a story`));
		ids.push(story.id);
	}
	return success(ids);
}

/** Checks a story file's `frames` export, which most files leave out. */
function readFrames(exported: unknown): Result<StoryFrames, Error> {
	if (exported === undefined) return success({});
	if (typeof exported !== "object" || exported === null) {
		return failure(new Error("`frames` has to be an object of functions by path"));
	}
	for (let [path, render] of Object.entries(exported)) {
		if (typeof render !== "function") {
			return failure(new Error(`The frame "${path}" is not a function that returns a view`));
		}
	}
	return success(exported as StoryFrames);
}
