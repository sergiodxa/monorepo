/**
 * The unlocked chapter, with the text readers get: with its e-reader file, without it when no link
 * could be signed, and with its sections unfolded, as a phone lists them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { toRemix } from "@sdxc/markdown/remix";
import { unwrap } from "@sdxc/result";

import { readAnchoredChapter } from "~/app/services/sample-chapter";
import { STORY_BOOK, STORY_COPY, STORY_LINKS, StoryBookPage } from "~/app/test/stories";
import ChapterView from "~/resources/views/book/chapter";
import routes from "~/routes/web";

/** The page as an unlocked address gets it, the chapter's own title left to the page's heading. */
function chapterPage() {
	let { document, sections } = unwrap(readAnchoredChapter());
	let children = document.children.filter((node) => !(node.type === "heading" && node.level === 1));
	return {
		bookTitle: STORY_COPY.shortTitle,
		title: "OAuth2 in Simple Terms",
		chapter: toRemix({ ...document, children }),
		sections,
		minutes: 10,
		download: routes.sampleDownload.href(null, {
			searchParams: { expires: "1798761600", signature: "sample" },
		}),
		filename: STORY_BOOK.sample?.filename ?? "sample.epub",
		pricing: `${STORY_LINKS.landing}#pricing`,
	};
}

export default {
	usual: () => (
		<StoryBookPage>
			<ChapterView {...chapterPage()} />
		</StoryBookPage>
	),
	withoutFile: () => (
		<StoryBookPage>
			<ChapterView {...chapterPage()} download={undefined} />
		</StoryBookPage>
	),
	sectionsUnfolded: () => (
		<StoryBookPage>
			<div data-story-press="summary">
				<ChapterView {...chapterPage()} />
			</div>
		</StoryBookPage>
	),
} satisfies Stories;
