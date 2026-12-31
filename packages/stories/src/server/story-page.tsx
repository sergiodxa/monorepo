/**
 * Turns one story into a complete page: rendered with the app's Remix, inside the app's layout,
 * with the stylesheet and script that make it look and behave as it does in the app. A view, or
 * a layout, that renders its own `<html>` keeps its document and only gains those tags.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Result } from "@sdxc/result";

import { renderToString } from "@remix-run/component/server";
import { failure, isFailure, isSuccess, success } from "@sdxc/result";

import type { StoryFrames } from "../index.js";
import type { Direction } from "../ui/view.js";

import { RUNTIME_META, STORY_SCRIPT_PATH } from "../browser/names.js";

import type { Assets } from "./assets.js";
import type { StoriesLayout, Story } from "./project.js";
import type { RemixRuntime } from "./remix.js";

import { STYLES_PATH } from "./assets.js";
import { toError } from "./project.js";
import { renderHTML } from "./render.js";

/** Everything a story's page is built from. */
export interface StoryPageOptions {
	story: Story;
	frames: StoryFrames;
	layout?: StoriesLayout;
	remix: RemixRuntime;
	assets: Assets;
	/** The direction to show it in; absent for the one its page declares. */
	dir?: Direction;
}

/** Markup that starts with its own `<html>`. */
const FULL_PAGE = /^\s*(?:<!doctype[^>]*>)?\s*<html[\s>]/i;

/** The page around a story when neither its view nor the app's layout renders one. */
function StoryDocument(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<html lang="en">
			<head>
				<meta charSet="utf-8" />
				<meta name="viewport" content="width=device-width, initial-scale=1" />
				<meta name="color-scheme" content="light dark" />
			</head>
			<body>{handle.props.children}</body>
		</html>
	);
}

/** What takes the place of a `<Frame>`'s content when its story file has none for it. */
function FramePlaceholder(handle: Handle<{ src: string }>) {
	return () => <p>Frame: {handle.props.src}</p>;
}

/** What a frame's content is rendered from. */
export type FrameOptions = Pick<StoryPageOptions, "frames" | "remix" | "assets">;

/**
 * Renders what a story file has for the frame at `src`, or a note naming the route it would load.
 * Frames inside it are answered from the same file.
 */
export async function renderFrame(
	src: string,
	options: FrameOptions,
): Promise<Result<string, Error>> {
	let { frames, remix, assets } = options;
	try {
		let url = new URL(src, "http://localhost");
		let render = Object.hasOwn(frames, url.pathname) ? frames[url.pathname] : undefined;
		if (render === undefined) {
			return success(await renderToString(<FramePlaceholder src={src} />));
		}
		return await renderHTML(render(url), {
			renderToStream: remix.renderToStream,
			assets,
			frame: (inner) => frameHTML(inner, options),
		});
	} catch (thrown) {
		return failure(toError(thrown));
	}
}

/** A frame's content for the page around it, which fails when its frame does. */
async function frameHTML(src: string, options: FrameOptions): Promise<string> {
	let frame = await renderFrame(src, options);
	if (isFailure(frame)) throw frame.error;
	return frame.data;
}

/** Whether a render worked and still needs a page around it. */
function isPart(page: Result<string, Error>): boolean {
	return isSuccess(page) && !FULL_PAGE.test(page.data);
}

/**
 * Renders a story's page, or answers the first error its view, its layout or the compiling of
 * one of its islands raised.
 */
export async function renderStoryPage(options: StoryPageOptions): Promise<Result<string, Error>> {
	let { story, layout: Layout, remix, assets } = options;
	let settings = {
		renderToStream: remix.renderToStream,
		assets,
		frame: (src: string) => frameHTML(src, options),
	};

	try {
		let page = await renderHTML(story.render(), settings);
		if (Layout && isPart(page)) {
			page = await renderHTML(<Layout>{story.render()}</Layout>, settings);
		}
		if (isPart(page)) {
			let view = Layout ? <Layout>{story.render()}</Layout> : story.render();
			page = await renderHTML(<StoryDocument>{view}</StoryDocument>, settings);
		}
		if (isFailure(page)) return page;
		return success(await addHeadTags(page.data, options));
	} catch (thrown) {
		return failure(toError(thrown));
	}
}

/** Declares the direction on the page's root, in place of one it declares itself. */
function setDirection(page: string, dir: Direction | undefined): string {
	if (dir === undefined) return page;
	return page.replace(/<html([^>]*)>/i, (_tag, attributes: string) => {
		let others = attributes.replace(/\sdir(?:=(?:"[^"]*"|'[^']*'|[^\s"'>]+))?(?=\s|$)/i, "");
		return `<html${others} dir="${dir}">`;
	});
}

/**
 * Adds the app's stylesheet at the start of the page's `<head>`, before anything the page
 * declares itself, and the story script at the end, after the page's import map. A page without
 * a title is named after its story.
 */
async function addHeadTags(page: string, options: StoryPageOptions): Promise<string> {
	let { story, remix, assets } = options;
	let isUntitled = !/<title[\s>]/i.test(page.slice(0, page.search(/<\/head>/i)));
	let runtime = await assets.script(remix.clientPath);
	let start = await renderToString(<link rel="stylesheet" href={STYLES_PATH} />);
	let end = await renderToString(
		<>
			{isUntitled && <title>{story.name}</title>}
			<meta name={RUNTIME_META} content={runtime.href} />
			<script type="module" src={STORY_SCRIPT_PATH}></script>
		</>,
	);

	let html = /<head[\s>]/i.test(page) ? page : page.replace(/<html[^>]*>/i, "$&<head></head>");
	return setDirection(html, options.dir)
		.replace(/<head(?:\s[^>]*)?>/i, (open) => open + start)
		.replace(/<\/head>/i, (close) => end + close)
		.replace(/^\s*(?:<!doctype[^>]*>)?/i, "<!doctype html>");
}
