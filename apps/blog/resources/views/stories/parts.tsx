/**
 * Pieces the story pages share: the shell every story page renders in, its cover, and the
 * reading time readers see beside a chapter or a part.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle, RemixNode } from "remix/component";

import type { Chapter } from "~/app/models/chapters";
import type { Story } from "~/app/models/stories";
import type { StoryImage } from "~/app/models/story-images";
import type { DocumentLayout as DocumentLayoutTypes } from "~/resources/layouts/document";

import { storyImageSrc } from "~/app/services/stories/media";
import DocumentLayout from "~/resources/layouts/document";
import routes from "~/routes/web";

/**
 * Words a reader gets through a minute, set at Wattpad's pace for younger readers and readers in a
 * second language, so the times here match what readers coming from Wattpad already expect.
 */
const WORDS_PER_MINUTE = 190;

/** The script that sets the reader's choices on `<html>` before the first paint. */
const STORY_READING_SCRIPT = "/js/story-reading.js";

/** The page colors the browser paints its chrome with, matching the story pages' ground. */
const STORY_THEME_COLORS = { light: "#f3f2ef", dark: "#151614" };

/**
 * A reading time as readers say it: minutes under an hour, then hours and minutes.
 *
 * @param words How many words.
 */
export function readingTime(words: number): string {
	let minutes = Math.max(1, Math.round(words / WORDS_PER_MINUTE));
	if (minutes < 60) return `${minutes} min`;
	let hours = Math.floor(minutes / 60);
	let rest = minutes % 60;
	return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

/**
 * How many chapters there are, as readers say it: "1 chapter", "6 chapters".
 *
 * @param count How many chapters.
 */
export function chapterCount(count: number): string {
	return count === 1 ? "1 chapter" : `${count} chapters`;
}

/** Props of the story pages' shell. */
export interface StoryShellProps {
	assets: DocumentAssets;
	title: string;
	description: string;
	/** The story's feed, advertised for feed readers to find from the page. */
	feed?: DocumentLayoutTypes.Feed;
	/** Link-preview tags, such as a chapter's card or a shared quote's. */
	meta?: Array<DocumentLayoutTypes.MetaTag>;
	children: RemixNode;
}

/**
 * The document every story page renders in, under the `stories` scope, with a trail back to
 * the site and the list of stories, since the story pages carry no site header of their own.
 */
export function StoryShell(handle: Handle<StoryShellProps>) {
	return () => (
		<DocumentLayout
			assets={handle.props.assets}
			title={handle.props.title}
			description={handle.props.description}
			feeds={handle.props.feed ? [handle.props.feed] : undefined}
			meta={handle.props.meta}
			scope="stories"
			themeColors={STORY_THEME_COLORS}
			blockingScripts={[STORY_READING_SCRIPT]}
		>
			<nav class="story-nav" aria-label="Site">
				<a href={routes.feed.href()}>sergiodxa.com</a>
				<span aria-hidden="true">/</span>
				<a href={routes.stories.href()}>Stories</a>
			</nav>
			{handle.props.children}
		</DocumentLayout>
	);
}

/** A story's cover; until one is uploaded, the title set on a plain cloth cover. */
export function StoryCover(handle: Handle<{ story: Story; cover: StoryImage | null }>) {
	return () => {
		let { story, cover } = handle.props;
		if (cover === null) {
			return (
				<div class="story-cover blank" role="img" aria-label={`Cover of ${story.title}`}>
					{story.title}
				</div>
			);
		}
		return (
			<span class="story-cover">
				<img
					src={storyImageSrc(cover)}
					width={cover.width}
					height={cover.height}
					alt={cover.alt || `Cover of ${story.title}`}
				/>
			</span>
		);
	};
}

/**
 * A chapter's address: its number and slug under the story.
 *
 * @param slug The story's slug.
 * @param chapter The chapter.
 */
export function chapterHref(slug: string, chapter: Pick<Chapter, "number" | "slug">): string {
	return routes.chapter.href({ story: slug, chapter: `${chapter.number}-${chapter.slug}` });
}
