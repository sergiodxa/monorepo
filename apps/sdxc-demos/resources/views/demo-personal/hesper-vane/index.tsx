/**
 * Hesper Vane, the home of an invented author: a library of serials read in their own order,
 * short fiction, essays, a reading room of shelves and reviews, a commonplace book and a
 * workshop. Routes its own pages and takes two posts: reading settings and a kept place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";
import * as f from "remix/data-schema/form-data";

import type { DemoPersonalSite } from "~/resources/views/demo-personal";
import type { DemoPersonalPage } from "~/resources/views/demo-personal";

import {
	BOOKS,
	ESSAYS,
	findBook,
	findStory,
	NOTES,
	PROJECTS,
	readingOrder,
	SHORT_STORIES,
	STORIES,
} from "~/resources/views/demo-personal/hesper-vane/data";
import { siteHref } from "~/resources/views/demo-personal/hesper-vane/frame";
import {
	AboutPage,
	NowPage,
	SettingsPage,
} from "~/resources/views/demo-personal/hesper-vane/pages/about";
import {
	CommonplacePage,
	NotePage,
} from "~/resources/views/demo-personal/hesper-vane/pages/commonplace";
import { HomePage } from "~/resources/views/demo-personal/hesper-vane/pages/home";
import {
	ChapterPage,
	findChapter,
	LibraryPage,
	StoryPage,
} from "~/resources/views/demo-personal/hesper-vane/pages/library";
import { NotFoundPage } from "~/resources/views/demo-personal/hesper-vane/pages/not-found";
import {
	BookPage,
	ReadingRoomPage,
} from "~/resources/views/demo-personal/hesper-vane/pages/reading";
import { SearchPage } from "~/resources/views/demo-personal/hesper-vane/pages/search";
import {
	ProjectPage,
	WorkshopPage,
} from "~/resources/views/demo-personal/hesper-vane/pages/workshop";
import {
	EssayPage,
	EssaysPage,
	ShortFictionPage,
	ShortStoryPage,
} from "~/resources/views/demo-personal/hesper-vane/pages/writing";
import {
	BRAND,
	NEUTRAL,
	parsePrefs,
	PLACE_COOKIE,
	READER_COOKIE,
	SAVED_PARAM,
	SERIF,
	serializePrefs,
	setCookie,
} from "~/resources/views/demo-personal/hesper-vane/theme";
import { readView } from "~/resources/views/demo-personal/hesper-vane/view";

/** The reading settings form's fields; any value the site does not offer falls back to its default. */
const READER_FORM = f.object({
	size: f.field(s.defaulted(s.string(), "m")),
	measure: f.field(s.defaulted(s.string(), "standard")),
	paper: f.field(s.defaulted(s.string(), "auto")),
	face: f.field(s.defaulted(s.string(), "serif")),
});

/** The bookmark form's fields: the story and the chapter to come back to. */
const PLACE_FORM = f.object({ story: f.field(s.string()), chapter: f.field(s.string()) });

/** The page a path names, or `null` for one the house has no room for. */
function route(view: ReturnType<typeof readView>): DemoPersonalPage | null {
	let [room, item, detail, ...rest] = view.context.segments;
	if (rest.length > 0) return null;
	if (room === undefined) return { title: "Hesper Vane", body: <HomePage view={view} /> };

	if (room === "library") {
		if (item === undefined) return { title: "The library", body: <LibraryPage view={view} /> };
		let story = findStory(item);
		if (story === null) return null;
		if (detail === undefined)
			return { title: story.title, body: <StoryPage view={view} story={story} /> };
		let found = findChapter(story, detail);
		if (found === null) return null;
		return {
			title: `${found.chapter.title} · ${story.title}`,
			body: <ChapterPage view={view} story={story} chapter={found.chapter} />,
		};
	}
	if (detail !== undefined) return null;

	if (room === "short-fiction") {
		if (item === undefined)
			return { title: "Short fiction", body: <ShortFictionPage view={view} /> };
		let story = SHORT_STORIES.find((entry) => entry.slug === item);
		return story === undefined
			? null
			: { title: story.title, body: <ShortStoryPage view={view} story={story} /> };
	}
	if (room === "essays") {
		if (item === undefined) return { title: "Essays", body: <EssaysPage view={view} /> };
		let essay = ESSAYS.find((entry) => entry.slug === item);
		return essay === undefined
			? null
			: { title: essay.title, body: <EssayPage view={view} essay={essay} /> };
	}
	if (room === "reading") {
		if (item === undefined)
			return { title: "The reading room", body: <ReadingRoomPage view={view} /> };
		let book = findBook(item);
		return book === null
			? null
			: { title: `${book.title}, by ${book.author}`, body: <BookPage view={view} book={book} /> };
	}
	if (room === "commonplace") {
		if (item === undefined) return { title: "Commonplace", body: <CommonplacePage view={view} /> };
		let note = NOTES.find((entry) => entry.slug === item);
		return note === undefined
			? null
			: { title: note.title, body: <NotePage view={view} note={note} /> };
	}
	if (room === "workshop") {
		if (item === undefined) return { title: "The workshop", body: <WorkshopPage view={view} /> };
		let project = PROJECTS.find((entry) => entry.slug === item);
		return project === undefined
			? null
			: { title: project.name, body: <ProjectPage view={view} project={project} /> };
	}
	if (item !== undefined) return null;
	if (room === "about") return { title: "About", body: <AboutPage view={view} /> };
	if (room === "now") return { title: "Now", body: <NowPage view={view} /> };
	if (room === "settings") return { title: "Reading settings", body: <SettingsPage view={view} /> };
	if (room === "search") return { title: "Search", body: <SearchPage view={view} /> };
	return null;
}

/** The author's home, with its palette, rooms and posts. */
const HESPER_VANE: DemoPersonalSite = {
	name: "Hesper Vane",
	kind: "Personal library",
	tagline: "An author’s home: serials, stories, essays and the books beside them.",
	artDirection: "Laid paper, iron-gall ink, one cinnabar rule, an old-style serif",
	description:
		"The invented author Hesper Vane’s home on the web: serialized novels read in their own order, short fiction, essays, reviews, shelves, notes and projects.",
	theme: {
		brand: BRAND,
		neutral: NEUTRAL,
		tokens: { "--ui-font-sans": SERIF, "--ui-radius-md": "0.1875rem", "--ui-radius-lg": "0.25rem" },
	},
	cookies: [READER_COOKIE, PLACE_COOKIE],
	render: (context) => route(readView(context)),
	pages: () => [
		"",
		"library",
		...STORIES.flatMap((story) => [
			`library/${story.slug}`,
			...readingOrder(story).map((entry) => `library/${story.slug}/${entry.chapter.slug}`),
		]),
		"short-fiction",
		...SHORT_STORIES.map((story) => `short-fiction/${story.slug}`),
		"essays",
		...ESSAYS.map((essay) => `essays/${essay.slug}`),
		"reading",
		...BOOKS.map((book) => `reading/${book.slug}`),
		"commonplace",
		...NOTES.map((note) => `commonplace/${note.slug}`),
		"workshop",
		...PROJECTS.map((project) => `workshop/${project.slug}`),
		"about",
		"now",
		"settings",
		"search",
	],
	notFound: (context) => <NotFoundPage view={readView(context)} />,
	submit: ({ form, path }) => {
		let intent = form.get("intent");
		if (intent === "reader") {
			let fields = s.parseSafe(READER_FORM, form);
			if (!fields.success) return null;
			let { face, measure, paper, size } = fields.value;
			let prefs = parsePrefs([size, measure, paper, face].join("."));
			return {
				location: `${siteHref(path)}?${SAVED_PARAM}=reader`,
				cookies: [setCookie(READER_COOKIE, serializePrefs(prefs), siteHref())],
			};
		}
		if (intent === "place") {
			let fields = s.parseSafe(PLACE_FORM, form);
			if (!fields.success) return null;
			let story = findStory(fields.value.story);
			if (story === null || findChapter(story, fields.value.chapter) === null) return null;
			return {
				location: `${siteHref(path)}?${SAVED_PARAM}=place`,
				cookies: [setCookie(PLACE_COOKIE, `${story.slug}/${fields.value.chapter}`, siteHref())],
			};
		}
		return null;
	},
};

export default HESPER_VANE;
