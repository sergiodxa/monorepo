/**
 * The stories server: the browsing UI at `/`, each story as its own page under `/stories/`,
 * compiled scripts and CSS, and the app's static files. The app's router, controllers and
 * bindings stay out of it, so any other path answers 404.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { join, sep } from "node:path";

import type { Result } from "@sdxc/result";

import { renderToStream, renderToString } from "@remix-run/component/server";
import { isFailure } from "@sdxc/result";

import type { Direction } from "../ui/view.js";

import { FRAME_PATH, STORIES_PATH, STORY_SCRIPT_PATH } from "../browser/names.js";
import { BrowsePage } from "../ui/browse-page.js";
import { ErrorPage } from "../ui/error-page.js";
import { isDirection, readView } from "../ui/view.js";

import type { ProjectConfig } from "./project.js";
import type { RemixRuntime } from "./remix.js";

import {
	Assets,
	buildOwnScript,
	buildStyles,
	ownModule,
	STYLE_FILES_PATH,
	STYLES_PATH,
} from "./assets.js";
import { Project } from "./project.js";
import { loadRemix } from "./remix.js";
import { renderHTML } from "./render.js";
import { renderFrame, renderStoryPage } from "./story-page.js";

/**
 * Names this server answers to. A page of another site can point its own hostname at this
 * machine, and this server hands out source code.
 */
const LOCAL_HOSTNAMES: ReadonlySet<string> = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** Serves one app's stories from its folder. */
export class StoriesServer {
	#project: Project;
	#assets: Assets;
	#remix: Promise<Result<RemixRuntime, Error>>;
	#storyScript: Promise<string>;

	/** @param root - Absolute path of the app's folder. */
	constructor(root: string) {
		this.#project = new Project(root);
		this.#assets = new Assets(root);
		this.#remix = loadRemix(root);
		this.#storyScript = buildOwnScript("browser/story");
	}

	/** Answers one request from this machine. */
	async fetch(request: Request): Promise<Response> {
		let { hostname, pathname, searchParams } = new URL(request.url);
		if (!LOCAL_HOSTNAMES.has(hostname)) return new Response("Forbidden", { status: 403 });

		if (pathname === "/") return this.#browse(searchParams);
		if (pathname.startsWith(STORIES_PATH)) {
			let dir = searchParams.get("dir");
			return this.#story(
				decodeURIComponent(pathname.slice(STORIES_PATH.length)),
				isDirection(dir) ? dir : undefined,
			);
		}
		if (pathname === STORY_SCRIPT_PATH) {
			return new Response(await this.#storyScript, {
				headers: { "content-type": "text/javascript; charset=utf-8" },
			});
		}
		if (pathname === FRAME_PATH) {
			return this.#frame(searchParams.get("src") ?? "", searchParams.get("story") ?? "");
		}
		if (pathname === STYLES_PATH || pathname.startsWith(STYLE_FILES_PATH)) {
			return this.#styles(pathname);
		}
		return (await this.#assets.fetch(request)) ?? this.#static(pathname);
	}

	/** The browsing UI, open on the story the URL names or on the first one there is. */
	async #browse(searchParams: URLSearchParams): Promise<Response> {
		let [files, config, script] = await Promise.all([
			this.#project.files(),
			this.#project.config(),
			this.#assets.script(ownModule("browser/browse")),
		]);
		let viewports = isFailure(config) ? {} : config.data.viewports;
		let view = readView(searchParams, files, viewports);
		let page = await renderHTML(
			<BrowsePage
				files={files.map(({ id, error, stories }) => ({
					id,
					failed: error !== undefined,
					stories: stories.map((story) => story.name),
				}))}
				viewports={viewports}
				view={view}
				script={script}
			/>,
			{ renderToStream, assets: this.#assets },
		);
		if (isFailure(page)) return failed("The browsing UI", page.error);
		return htmlResponse(page.data);
	}

	/** One story's page, or the error that keeps it from rendering, in its place. */
	async #story(id: string, dir?: Direction): Promise<Response> {
		let match = await this.#project.find(id);
		if (match === undefined) return new Response("Not Found", { status: 404 });
		let { file } = match;
		let story = match.story ?? file.stories[0];

		if (file.error) return failed(file.path, file.error);
		if (story === undefined) return failed(file.path, new Error("The file has no stories"));

		let [config, remix] = await Promise.all([this.#project.config(), this.#remix]);
		if (isFailure(config)) return failed(".config/stories.tsx", config.error);
		if (isFailure(remix)) return failed(file.path, remix.error);

		let page = await renderStoryPage({
			story,
			frames: file.frames,
			layout: config.data.layout,
			remix: remix.data,
			assets: this.#assets,
			dir,
		});
		if (isFailure(page)) return failed(`${file.path}, ${story.name}`, page.error);
		return htmlResponse(page.data);
	}

	/** What the file of the story `id` names shows in its frame at `src`. */
	async #frame(src: string, id: string): Promise<Response> {
		let [match, remix] = await Promise.all([this.#project.find(id), this.#remix]);
		if (isFailure(remix)) return new Response(remix.error.message, { status: 500 });
		let frames = match?.file.frames ?? {};
		let html = await renderFrame(src, { frames, remix: remix.data, assets: this.#assets });
		if (isFailure(html)) return new Response(html.error.message, { status: 500 });
		return new Response(html.data, { headers: { "content-type": "text/html; charset=utf-8" } });
	}

	/** The app's stylesheet, or one of the files it names. */
	async #styles(pathname: string): Promise<Response> {
		let config = await this.#project.config();
		let styles = await buildStyles(isFailure(config) ? undefined : config.data.path);
		if (isFailure(styles)) return new Response(styles.error.message, { status: 500 });
		if (pathname === STYLES_PATH) {
			return new Response(styles.data.css, { headers: { "content-type": "text/css" } });
		}
		let file = styles.data.files.get(decodeURIComponent(pathname.slice(STYLE_FILES_PATH.length)));
		return file ? new Response(file) : new Response("Not Found", { status: 404 });
	}

	/** A file from the app's static folder. */
	async #static(pathname: string): Promise<Response> {
		let config: Result<ProjectConfig, Error> = await this.#project.config();
		if (!isFailure(config)) {
			let path = join(config.data.public, decodeURIComponent(pathname));
			let file = Bun.file(path);
			if (path.startsWith(config.data.public + sep) && (await file.exists())) {
				return new Response(file);
			}
		}
		return new Response("Not Found", { status: 404 });
	}
}

/** Answers a complete page. */
function htmlResponse(page: string, status = 200): Response {
	let body = /^\s*<!doctype/i.test(page) ? page : `<!doctype html>${page}`;
	return new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8" } });
}

/** The page shown in place of a story that failed. */
async function failed(subject: string, error: Error): Promise<Response> {
	return htmlResponse(await renderToString(<ErrorPage subject={subject} error={error} />), 500);
}
