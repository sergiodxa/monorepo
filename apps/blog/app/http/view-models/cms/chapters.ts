/**
 * View model for the CMS chapter screens: list rows naming each chapter's story and number,
 * the create and edit form states, and submitted values normalized for the chapters model,
 * with a blank slug suggested from the story's slug and the chapter's number.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { parseDate, toDayKey } from "@sdxc/dates";
import { isFailure } from "@sdxc/result";
import { slugify } from "@sdxc/strings";

import { isPublishedAt } from "~/app/models/post-values";
import routes from "~/routes/web";

/** Payload contracts between stored chapters, the chapter form and the chapters model. */
export namespace ChapterViewModel {
	/** A story a chapter can belong to, as the form's select offers it. */
	export interface Story {
		id: string;
		title: string;
		slug: string;
	}

	/** A stored chapter as the screens read it. */
	export interface Source {
		id: string;
		title: string;
		slug: string;
		story_id: string;
		chapter_number: string;
		author_note?: string | null;
		content: string;
		published_at: string | null;
	}

	/** The chapter form's values, as strings the fields show. */
	export interface Values {
		title: string;
		slug: string;
		story_id: string;
		chapter_number: string;
		author_note: string;
		content: string;
		published_at: string;
	}

	/** The submitted chapter fields, as `ChapterSchema` parses them. */
	export interface FormData {
		title: string;
		slug?: string;
		story_id: string;
		chapter_number: string;
		author_note: string;
		content: string;
		published_at?: string;
	}

	/** One row of the chapter list. */
	export interface Row {
		id: string;
		title: string;
		slug: string;
		/** The story's title, or empty for a chapter whose story was deleted. */
		story: string;
		chapterNumber: string;
		publicHref: string;
		preview: boolean;
		/** When it went or goes live; `null` for a chapter published on save. */
		publishedAt: string | null;
		href: string;
		deleteAction: string;
	}

	/** The create or edit form: its heading, where it posts, and the values it shows. */
	export interface Form {
		title: string;
		mode: "new" | "edit";
		action: string;
		/** The saved chapter's public URL; absent until it is saved. */
		publicHref?: string;
		deleteAction?: string;
		/** Why the last save was refused, shown above the form. */
		error?: string;
		/** Every story, in the order the select lists them. */
		stories: Array<Story>;
		values: Values;
	}

	/** Submitted values ready for a model write. */
	export interface Input {
		published_at: string | null;
		meta: {
			title: string;
			slug: string;
			story_id: string;
			chapter_number: string;
			author_note: string | null;
			content: string;
		};
	}
}

/** The blank form's values. */
const EMPTY_VALUES: ChapterViewModel.Values = {
	title: "",
	slug: "",
	story_id: "",
	chapter_number: "",
	author_note: "",
	content: "",
	published_at: "",
};

/**
 * Builds the chapter screens and normalizes their submissions, so the controller composes view
 * state and model writes from the same rules.
 */
export class ChapterViewModel {
	/**
	 * Rows for the list, each naming its story, with its public permalink and CMS actions.
	 *
	 * @param chapters The stored chapters, previews included.
	 * @param stories Every story, which names each chapter's.
	 */
	static index(
		chapters: ReadonlyArray<ChapterViewModel.Source>,
		stories: ReadonlyArray<ChapterViewModel.Story>,
	): Array<ChapterViewModel.Row> {
		let titles = new Map(stories.map((story) => [story.id, story.title]));
		return chapters.map((chapter) => ({
			id: chapter.id,
			title: chapter.title,
			slug: chapter.slug,
			story: titles.get(chapter.story_id) ?? "",
			chapterNumber: chapter.chapter_number,
			publicHref: routes.post.href({ postType: "chapters", postSlug: chapter.slug }),
			preview: !isPublishedAt(chapter.published_at),
			publishedAt: chapter.published_at,
			href: routes.cms.chapters.edit.href({ id: chapter.id }),
			deleteAction: routes.cms.chapters.destroy.href({ id: chapter.id }),
		}));
	}

	/**
	 * An empty form for a new chapter, its story picked when the address names one.
	 *
	 * @param stories Every story.
	 * @param storyId The story to preselect.
	 */
	static new(stories: Array<ChapterViewModel.Story>, storyId = ""): ChapterViewModel.Form {
		return {
			title: "New chapter",
			mode: "new",
			action: routes.cms.chapters.index.href(),
			stories,
			values: { ...EMPTY_VALUES, story_id: storyId },
		};
	}

	/**
	 * A create form naming the id that was not found, so the screen stays actionable.
	 *
	 * @param stories Every story.
	 * @param id The id the request named.
	 */
	static notFound(stories: Array<ChapterViewModel.Story>, id?: string): ChapterViewModel.Form {
		return {
			...this.new(stories),
			title: "Chapter not found",
			error: `Chapter ${id ?? ""} was not found.`,
		};
	}

	/**
	 * The edit form of a saved chapter; its slug is its permalink, so the form shows it fixed.
	 *
	 * @param stories Every story.
	 * @param chapter The stored chapter.
	 */
	static edit(
		stories: Array<ChapterViewModel.Story>,
		chapter: ChapterViewModel.Source,
	): ChapterViewModel.Form {
		return {
			title: `Edit ${chapter.title}`,
			mode: "edit",
			action: routes.cms.chapters.update.href({ id: chapter.id }),
			publicHref: routes.post.href({ postType: "chapters", postSlug: chapter.slug }),
			deleteAction: routes.cms.chapters.destroy.href({ id: chapter.id }),
			stories,
			values: {
				title: chapter.title,
				slug: chapter.slug,
				story_id: chapter.story_id,
				chapter_number: chapter.chapter_number,
				author_note: chapter.author_note ?? "",
				content: chapter.content,
				published_at: toDateInputValue(chapter.published_at),
			},
		};
	}

	/**
	 * The form as submitted with why the save was refused, so nothing is retyped. It edits `id`
	 * when given, else creates.
	 *
	 * @param stories Every story.
	 * @param input The edited chapter's id, if any, the submission, and the reason.
	 */
	static rejected(
		stories: Array<ChapterViewModel.Story>,
		input: { id?: string; data: ChapterViewModel.FormData; error: string },
	): ChapterViewModel.Form {
		let { data, id } = input;
		return {
			title: id ? `Edit ${data.title}` : "New chapter",
			mode: id ? "edit" : "new",
			action: id ? routes.cms.chapters.update.href({ id }) : routes.cms.chapters.index.href(),
			...(id ? { deleteAction: routes.cms.chapters.destroy.href({ id }) } : {}),
			error: input.error,
			stories,
			values: {
				title: data.title,
				slug: data.slug ?? "",
				story_id: data.story_id,
				chapter_number: data.chapter_number,
				author_note: data.author_note,
				content: data.content,
				published_at: data.published_at ?? "",
			},
		};
	}

	/**
	 * Submitted values as the chapters model writes them: a blank slug suggested as
	 * `<story slug>-<number>`, a blank author note cleared, and a date-only publish date read as
	 * midnight UTC.
	 *
	 * @param data The validated form values.
	 * @param story The story the chapter names, when it exists.
	 */
	static input(
		data: ChapterViewModel.FormData,
		story: ChapterViewModel.Story | undefined,
	): ChapterViewModel.Input {
		let number = data.chapter_number.trim();
		return {
			published_at: parsePublishedAt(data.published_at),
			meta: {
				title: data.title,
				slug: data.slug?.trim() || this.suggestedSlug(data.title, number, story),
				story_id: data.story_id,
				chapter_number: number,
				author_note: data.author_note.trim() === "" ? null : data.author_note,
				content: data.content,
			},
		};
	}

	/**
	 * The slug a chapter gets when none is typed: its story's slug and its number, such as
	 * `the-tale-3` or `the-tale-3-5` for an interlude, else its title.
	 */
	static suggestedSlug(
		title: string,
		number: string,
		story: ChapterViewModel.Story | undefined,
	): string {
		if (story === undefined || number === "") return slugify(title);
		return slugify(`${story.slug}-${number}`);
	}
}

/** A form's `YYYY-MM-DD` read as midnight UTC; blank or invalid input publishes on save. */
function parsePublishedAt(value: string | undefined): string | null {
	if (!value) return null;
	let parsed = parseDate(value);
	if (isFailure(parsed)) return null;
	return parsed.data.toISOString();
}

/** A stored date as the date input's value, empty when there is none or it does not parse. */
function toDateInputValue(value: string | null): string {
	if (!value) return "";
	let parsed = parseDate(value);
	if (isFailure(parsed)) return "";
	return toDayKey(parsed.data, "UTC");
}
