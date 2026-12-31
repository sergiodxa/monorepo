/**
 * The serialized fiction in the CMS: the story list, one story published, without a cover and with
 * a refused write, and the chapter editor for a saved, a refused and a new chapter.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage, STORY_NOW } from "~/app/test/stories";
import {
	CHAPTER_IMAGE,
	CHAPTERS,
	COVER,
	LONG_TITLE,
	NEW_STORY,
	STORY,
} from "~/app/test/stories-cms";
import {
	CMSChapterView,
	CMSNewChapterView,
	CMSStoriesIndexView,
	CMSStoryView,
} from "~/resources/views/cms/stories";

const NOW = STORY_NOW.toISOString();

/** The page of a story that is out, with work left. */
const PUBLISHED: CMSStoryView.Props = {
	story: STORY,
	cover: COVER,
	chapters: CHAPTERS,
	reads: new Map([
		["chapter-1", 1840],
		["chapter-2", 912],
	]),
	kudos: new Map([["chapter-1", 77]]),
	toReview: 1,
	error: null,
	now: NOW,
};

/** The chapter the author is about to publish. */
const CHAPTER = CHAPTERS[3]!;

/** The chapter's page as it is saved. */
const SAVED: CMSChapterView.Props = {
	story: STORY,
	chapter: CHAPTER,
	part: "Part One: The Inheritance",
	image: null,
	values: {
		title: CHAPTER.title,
		slug: CHAPTER.slug,
		note_before: "",
		note_after: "Thank you for reading! The next chapter is **twice** as long.",
		status: "draft",
		published_at: null,
		text: 'The knock came from the inside of the lamp.\n\n{% .ines %}\n"Don\'t open it," Inés said.\n\n---\n\n<letter from="notary">\nTo whoever keeps the light: three long, one short.\n</letter>\n',
	},
	error: null,
	now: NOW,
};

/** An empty form for the chapter after the last one. */
const NEW_CHAPTER: CMSNewChapterView.Props = {
	story: STORY,
	parts: ["Part One: The Inheritance", "Part Two: The Answer"],
	number: 6,
	fields: { part: "Part Two: The Answer", title: "", note_before: "", note_after: "", text: "" },
	error: null,
};

export default {
	list: () =>
		renderPage(CMSStoriesIndexView, {
			items: [
				{ story: STORY, total: 5, published: 2, reads: 2752, kudos: 77 },
				{
					story: { ...STORY, id: "story-long", title: LONG_TITLE, status: "hiatus" },
					total: 120,
					published: 118,
					reads: 1_204_300,
					kudos: 48_211,
				},
				{ story: NEW_STORY, total: 0, published: 0, reads: 0, kudos: 0 },
			],
			error: null,
		}),
	firstRun: () => renderPage(CMSStoriesIndexView, { items: [], error: null }),
	published: () => renderPage(CMSStoryView, PUBLISHED),
	withoutCover: () =>
		renderPage(CMSStoryView, {
			...PUBLISHED,
			story: NEW_STORY,
			cover: null,
			chapters: [],
			toReview: 0,
		}),
	publishRefused: () =>
		renderPage(CMSStoryView, {
			...PUBLISHED,
			story: { ...NEW_STORY, title: LONG_TITLE },
			cover: null,
			chapters: CHAPTERS.slice(3),
			error: "Upload a cover before publishing the story.",
		}),
	chapter: () => renderPage(CMSChapterView, SAVED),
	chapterRefused: () =>
		renderPage(CMSChapterView, {
			...SAVED,
			chapter: CHAPTERS[2]!,
			image: CHAPTER_IMAGE,
			values: {
				...SAVED.values,
				title: CHAPTERS[2]!.title,
				note_before: "Content note: a storm, and heights.",
				status: "published",
				published_at: CHAPTERS[2]!.published_at,
			},
			error: 'No character is named "ghost". Add them to the cast or fix the tag.',
		}),
	newChapter: () => renderPage(CMSNewChapterView, NEW_CHAPTER),
	newChapterRefused: () =>
		renderPage(CMSNewChapterView, { ...NEW_CHAPTER, error: "The chapter needs a title." }),
} satisfies Stories;
