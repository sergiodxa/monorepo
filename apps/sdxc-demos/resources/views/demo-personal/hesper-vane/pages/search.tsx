/**
 * Search across the whole house with a plain GET form: chapters, stories, essays, reviews,
 * notes and projects, matched on their full text and grouped by room, each with the passage
 * the words were found in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";

import type { View } from "~/resources/views/demo-personal/hesper-vane/view";

import { plainText } from "~/resources/views/demo-personal/hesper-vane/content";
import {
	BOOKS,
	ESSAYS,
	NOTES,
	PROJECTS,
	readingOrder,
	SHORT_STORIES,
	STORIES,
} from "~/resources/views/demo-personal/hesper-vane/data";
import {
	focusRing,
	Frame,
	inkLink,
	PageTitle,
	pageColumn,
	quietLink,
	SectionHeading,
	siteHref,
	smallCaps,
} from "~/resources/views/demo-personal/hesper-vane/frame";

/** Searches a visitor can start from, so the empty page already goes somewhere. */
const SUGGESTIONS = ["ledger", "lantern", "thaw", "moth", "typeset", "bell"];

/** One thing in the house a search can find. */
interface Document {
	room: string;
	title: string;
	/** A line under the title: the story a chapter is from, a book's author. */
	context?: string;
	href: string;
	text: string;
}

/** Everything searchable, in the order the rooms are listed. */
function documents(): Document[] {
	return [
		...STORIES.flatMap((story) => [
			{
				room: "Library",
				title: story.title,
				context: "A serial",
				href: siteHref(`library/${story.slug}`),
				text: [story.strap, ...story.synopsis, story.genres.join(" ")].join(" "),
			},
			...readingOrder(story).map(({ chapter }) => ({
				room: "Library",
				title: `${chapter.label}: ${chapter.title}`,
				context: story.title,
				href: siteHref(`library/${story.slug}/${chapter.slug}`),
				text: plainText(chapter.body),
			})),
		]),
		...SHORT_STORIES.map((story) => ({
			room: "Short fiction",
			title: story.title,
			href: siteHref(`short-fiction/${story.slug}`),
			text: `${story.blurb} ${plainText(story.body)}`,
		})),
		...ESSAYS.map((essay) => ({
			room: "Essays",
			title: essay.title,
			href: siteHref(`essays/${essay.slug}`),
			text: `${essay.dek} ${plainText(essay.body)}`,
		})),
		...BOOKS.map((book) => ({
			room: "Reading room",
			title: book.title,
			context: `by ${book.author}`,
			href: siteHref(`reading/${book.slug}`),
			text: `${book.author} ${book.note ?? ""} ${book.review === undefined ? "" : `${book.review.dek} ${plainText(book.review.body)}`}`,
		})),
		...NOTES.map((note) => ({
			room: "Commonplace",
			title: note.title,
			href: siteHref(`commonplace/${note.slug}`),
			text: `${note.text} ${note.source ?? ""}`,
		})),
		...PROJECTS.map((project) => ({
			room: "Workshop",
			title: project.name,
			context: project.what,
			href: siteHref(`workshop/${project.slug}`),
			text: `${project.summary} ${project.tools.join(" ")} ${plainText(project.body)}`,
		})),
	];
}

/**
 * The passage around the first place the words appear, cut at word boundaries, split so the
 * match itself can be marked.
 */
function passage(text: string, query: string): { before: string; match: string; after: string } {
	let at = text.toLowerCase().indexOf(query.toLowerCase());
	if (at === -1) return { before: `${text.slice(0, 180)}…`, match: "", after: "" };
	let start = Math.max(0, text.lastIndexOf(" ", Math.max(0, at - 90)));
	let end = text.indexOf(" ", Math.min(text.length, at + query.length + 110));
	let before = `${start > 0 ? "…" : ""}${text.slice(start, at).trimStart()}`;
	let after = `${text.slice(at + query.length, end === -1 ? text.length : end)}${end === -1 ? "" : "…"}`;
	return { before, match: text.slice(at, at + query.length), after };
}

namespace SearchPage {
	export interface Props {
		view: View;
	}
}

/** The search form and its results, grouped by room; an empty search offers words to try. */
export function SearchPage(handle: Handle<SearchPage.Props>) {
	return () => {
		let { view } = handle.props;
		let query = (view.context.query.get("q") ?? "").trim();
		let matches =
			query === ""
				? []
				: documents().filter((document) =>
						`${document.title} ${document.text}`.toLowerCase().includes(query.toLowerCase()),
					);
		let rooms = [...new Set(matches.map((match) => match.room))];
		return (
			<Frame prefs={view.prefs}>
				<div mix={[pageColumn("48rem")]}>
					<PageTitle eyebrow="Search" title="Look for something in the house" />
					<form
						method="get"
						action={siteHref("search")}
						role="search"
						data-slot="hesper-vane-search"
						mix={[
							hstack({ gap: 0, align: "stretch" }),
							raw({ borderBlockEnd: "2px solid var(--hv-ink)", marginBlockEnd: "1rem" }),
						]}
					>
						<label
							htmlFor="hv-q"
							mix={[
								raw({
									position: "absolute",
									inlineSize: "1px",
									blockSize: "1px",
									overflow: "hidden",
									clipPath: "inset(50%)",
								}),
							]}
						>
							Search every room
						</label>
						<input
							id="hv-q"
							type="search"
							name="q"
							value={query}
							placeholder="A word from a chapter, a book, a note…"
							mix={[
								raw({
									flex: "1",
									minInlineSize: "0",
									font: "inherit",
									fontSize: "1.375rem",
									padding: "0.5rem 0",
									border: "0",
									backgroundColor: "transparent",
									color: "var(--hv-ink)",
									outline: "none",
								}),
								raw({
									"&::placeholder": {
										color: "var(--hv-soft)",
										fontStyle: "italic",
										opacity: "0.8",
									},
								}),
							]}
						/>
						<button
							type="submit"
							mix={[
								smallCaps(),
								raw({
									font: "inherit",
									fontSize: "1.0625rem",
									border: "0",
									background: "transparent",
									color: "var(--hv-accent)",
									cursor: "pointer",
									paddingInline: "0.75rem",
								}),
								focusRing(),
							]}
						>
							Search
						</button>
					</form>
					{query === "" ? (
						<p mix={[raw({ fontStyle: "italic", color: "var(--hv-soft)" })]}>
							Try{" "}
							{SUGGESTIONS.map((word, index) => (
								<>
									<a href={`${siteHref("search")}?q=${word}`} mix={[inkLink()]}>
										{word}
									</a>
									{index < SUGGESTIONS.length - 1 ? ", " : "."}
								</>
							))}
						</p>
					) : (
						<p mix={[raw({ fontStyle: "italic", color: "var(--hv-soft)" })]} aria-live="polite">
							{matches.length === 0
								? `Nothing in the house says “${query}”. Try a shorter word, or browse the library.`
								: `“${query}” turns up in ${matches.length} ${matches.length === 1 ? "place" : "places"}.`}
						</p>
					)}
					<div mix={[vstack({ gap: 10, align: "stretch" }), raw({ marginBlockStart: "2.5rem" })]}>
						{rooms.map((room) => (
							<section aria-label={room}>
								<SectionHeading>{room}</SectionHeading>
								<ol
									mix={[
										raw({
											listStyle: "none",
											margin: "0",
											padding: "0",
											display: "grid",
											gap: "1.75rem",
										}),
									]}
								>
									{matches
										.filter((match) => match.room === room)
										.map((match) => {
											let found = passage(match.text, query);
											return (
												<li mix={[vstack({ gap: 1, align: "start" })]}>
													<a
														href={match.href}
														mix={[quietLink(), raw({ fontSize: "1.3125rem", lineHeight: "1.25" })]}
													>
														{match.title}
													</a>
													{match.context === undefined ? null : (
														<span
															mix={[
																smallCaps(),
																raw({ color: "var(--hv-soft)", fontSize: "0.9375rem" }),
															]}
														>
															{match.context}
														</span>
													)}
													<p
														mix={[raw({ margin: "0", color: "var(--hv-soft)", fontSize: "1rem" })]}
													>
														{found.before}
														{found.match === "" ? null : (
															<mark
																mix={[
																	raw({
																		backgroundColor:
																			"color-mix(in oklch, var(--hv-accent) 18%, transparent)",
																		color: "var(--hv-ink)",
																		padding: "0 0.1em",
																	}),
																]}
															>
																{found.match}
															</mark>
														)}
														{found.after}
													</p>
												</li>
											);
										})}
								</ol>
							</section>
						))}
					</div>
				</div>
			</Frame>
		);
	};
}
