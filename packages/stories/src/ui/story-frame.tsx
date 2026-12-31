/**
 * The iframe a story is shown in, which gives it a viewport and a color scheme of its own.
 *
 * An island keyed by the page it shows, so opening another replaces the iframe: the browser's Back button
 * then goes one story back, and the open story's page never sees the change as a navigation
 * of its own to stop.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle } from "@remix-run/component";

import { clientEntry, css, on } from "@remix-run/component";

import { STORY_FRAME_ID } from "../browser/names.js";

import type { Direction, Scheme } from "./view.js";

import { gridStyle } from "./grid.js";
import { storyHref } from "./view.js";

/** What the page gives the island. */
export type StoryFrameProps = {
	/** The open story's id. */
	story: string;
	/** In CSS pixels; absent for all the room there is. */
	width?: number;
	/** Absent when the story follows the system's setting. */
	scheme?: Scheme;
	/** Absent when the story runs the way its page declares. */
	dir?: Direction;
	/** Cell size in pixels of the grid drawn over it; absent for none. */
	grid?: number;
};

/** The background of a fully transparent element. */
const TRANSPARENT = "rgba(0, 0, 0, 0)";

/** Uncovers a story whose `load` event never comes: Safari drops it when a navigation interrupts. */
const COVER_LIMIT_MS = 1000;

/**
 * Shows one story, keeping what the reader did in it while its width or scheme changes; another
 * direction starts it again. A new iframe paints white until its page arrives, so a cover in the
 * last story's background hides it: Safari paints a page late when its iframe itself was invisible.
 */
export const StoryFrame: EntryComponent<StoryFrameProps> = clientEntry(
	import.meta.url,
	function StoryFrame(handle: Handle<StoryFrameProps>) {
		let shown = storyHref(handle.props.story, handle.props.dir);
		let isLoaded = false;
		let backdrop = "var(--canvas)";

		/** Reveals the story, once its page has loaded with its styles and color scheme. */
		function reveal() {
			if (isLoaded) return;
			isLoaded = true;
			void handle.update();
		}

		/** The server's iframe can finish loading before this island starts listening. */
		handle.queueTask(() => {
			let page = storyDocument();
			if (page?.readyState === "complete" && page.URL !== "about:blank") reveal();
		});

		return () => {
			let { story, width, scheme, dir, grid } = handle.props;
			let href = storyHref(story, dir);
			if (href !== shown) {
				backdrop = pageBackground(storyDocument());
				shown = href;
				isLoaded = false;
			}

			return (
				<div
					style={{
						inlineSize: width === undefined ? "100%" : `${width}px`,
						colorScheme: scheme ?? "light dark",
						background: backdrop,
					}}
					mix={css({
						position: "relative",
						flexShrink: 0,
						margin: "0 auto",
						blockSize: "100%",
						boxShadow: "0 0 0 1px var(--grid-strong)",
					})}
				>
					{[href].map((src) => (
						<iframe
							key={src}
							id={STORY_FRAME_ID}
							title={story}
							src={src}
							style={{ colorScheme: scheme ?? "light dark" }}
							mix={[
								css({ display: "block", inlineSize: "100%", blockSize: "100%", border: 0 }),
								on("load", reveal),
							]}
						></iframe>
					))}
					{!isLoaded &&
						[href].map((src) => (
							<div
								key={`cover:${src}`}
								data-cover
								style={{ background: backdrop }}
								mix={css({
									position: "absolute",
									inset: 0,
									pointerEvents: "none",
									animation: `story-uncover 0s ${COVER_LIMIT_MS}ms forwards`,
									"@keyframes story-uncover": { to: { visibility: "hidden" } },
								})}
							/>
						))}
					{grid !== undefined && (
						<div
							data-grid={grid}
							style={gridStyle(grid, dir)}
							mix={css({ position: "absolute", inset: 0, pointerEvents: "none" })}
						/>
					)}
				</div>
			);
		};
	},
);

/** The page inside the iframe on screen. */
function storyDocument(): Document | null {
	let frame = document.getElementById(STORY_FRAME_ID);
	return frame instanceof HTMLIFrameElement ? frame.contentDocument : null;
}

/** What fills a page's canvas: its root's background, its body's, or the browser's own. */
function pageBackground(page: Document | null): string {
	if (!page) return "Canvas";
	let colors = [page.documentElement, page.body].map(
		(element) => element && getComputedStyle(element).backgroundColor,
	);
	return colors.find((color) => color && color !== TRANSPARENT) ?? "Canvas";
}
