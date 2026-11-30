/**
 * The front room: a short welcome, the serial on the go with its newest chapter and the
 * reader's kept place, the library standing face out, the study and the commonplace book side
 * by side, the nightstand, the workshop bench, and a record of what changed lately.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";

import type { View } from "~/resources/views/demo-personal/hesper-vane/view";

import { opening } from "~/resources/views/demo-personal/hesper-vane/content";
import { Cover, Spine } from "~/resources/views/demo-personal/hesper-vane/covers";
import {
	BOOKS,
	ESSAYS,
	findBook,
	findStory,
	formatDate,
	NOTES,
	PROJECTS,
	publicationOrder,
	readingOrder,
	SHELVES,
	SHORT_STORIES,
	STATUS_LABELS,
	STORIES,
} from "~/resources/views/demo-personal/hesper-vane/data";
import {
	focusRing,
	Fleuron,
	Frame,
	inkLink,
	pageColumn,
	quietLink,
	SectionHeading,
	siteHref,
	smallCaps,
} from "~/resources/views/demo-personal/hesper-vane/frame";
import { chapterHref, storyHref } from "~/resources/views/demo-personal/hesper-vane/pages/library";
import { Bookshelf } from "~/resources/views/demo-personal/hesper-vane/pages/reading";

namespace HomePage {
	export interface Props {
		view: View;
	}
}

/** The front room, every other room introduced by what is newest or most loved in it. */
export function HomePage(handle: Handle<HomePage.Props>) {
	return () => {
		let { view } = handle.props;
		return (
			<Frame prefs={view.prefs}>
				<div mix={[pageColumn(), vstack({ gap: 0, align: "stretch" })]}>
					<Welcome />
					<KeptPlace view={view} />
					<NowSerialising view={view} />
					<LibraryLedge />
					<StudyAndCommonplace />
					<Nightstand />
					<Bench />
					<Lately />
				</div>
			</Frame>
		);
	};
}

/** The welcome, written as a short letter and signed. */
function Welcome() {
	return () => (
		<section
			aria-labelledby="hv-welcome"
			mix={[
				vstack({ gap: 4, align: "center" }),
				raw({
					textAlign: "center",
					paddingBlock: "clamp(3rem, 9vw, 5.5rem) clamp(2.5rem, 7vw, 4rem)",
				}),
			]}
		>
			<h1
				id="hv-welcome"
				mix={[
					raw({
						margin: "0",
						fontWeight: "400",
						fontStyle: "italic",
						fontSize: "clamp(1.875rem, 4.6vw, 2.875rem)",
						lineHeight: "1.18",
						letterSpacing: "-0.01em",
						maxInlineSize: "24ch",
						textWrap: "balance",
					}),
				]}
			>
				Stories by the chapter, essays by the season, and the books I read in between.
			</h1>
			<p
				mix={[
					raw({
						margin: "0",
						maxInlineSize: "34rem",
						fontSize: "1.1875rem",
						lineHeight: "1.65",
						textWrap: "pretty",
					}),
				]}
			>
				Come in. I write novels slowly and in public, a chapter every other Friday, from a cold room
				above the river Wend. The serials live in the library, finished stories in their own room,
				and everything else I make or read has a shelf somewhere in the house.
			</p>
			<p mix={[raw({ margin: "0", fontStyle: "italic", color: "var(--hv-soft)" })]}>— Hesper</p>
		</section>
	);
}

namespace Viewed {
	export interface Props {
		view: View;
	}
}

/** A note for a returning reader: the chapter they asked to come back to. */
function KeptPlace(handle: Handle<Viewed.Props>) {
	return () => {
		let { place } = handle.props.view;
		let story = findStory(place?.story);
		let entry =
			story === null
				? undefined
				: readingOrder(story).find((item) => item.chapter.slug === place?.chapter);
		if (story === null || entry === undefined) return null;
		return (
			<p
				data-slot="hesper-vane-kept"
				mix={[
					raw({
						margin: "0 auto 3rem",
						padding: "0.875rem 1.25rem",
						border: "1px solid var(--hv-accent)",
						borderRadius: "3px",
						textAlign: "center",
						maxInlineSize: "40rem",
					}),
				]}
			>
				<span mix={[smallCaps(), raw({ color: "var(--hv-accent)" })]}>Welcome back · </span>
				you kept your place at{" "}
				<a href={chapterHref(story, entry.chapter)} mix={[inkLink()]}>
					{entry.chapter.label}, “{entry.chapter.title}”
				</a>{" "}
				of <span mix={[raw({ fontStyle: "italic" })]}>{story.title}</span>.
			</p>
		);
	};
}

/** The serial on the go: its jacket large, the newest instalment, its first line, the next date. */
function NowSerialising(handle: Handle<Viewed.Props>) {
	return () => {
		let { view } = handle.props;
		let story = STORIES.find((item) => item.status === "ongoing");
		if (story === undefined) return null;
		let order = readingOrder(story);
		let newest = publicationOrder(story).at(-1);
		let first = order[0];
		let kept =
			view.place?.story === story.slug
				? order.find((entry) => entry.chapter.slug === view.place?.chapter)
				: undefined;
		let start = kept ?? first;
		let firstLine = opening(first?.chapter.body ?? "").split(/(?<=[.!?”])\s/)[0] ?? "";
		return (
			<section
				aria-labelledby="hv-serialising"
				data-slot="hesper-vane-serialising"
				mix={[
					raw({
						display: "grid",
						gap: "2.5rem",
						alignItems: "center",
						paddingBlock: "clamp(2.5rem, 6vw, 4rem)",
						borderBlock: "1px solid var(--hv-rule)",
					}),
					media(
						"(min-width: 50rem)",
						raw({
							gridTemplateColumns: "minmax(0, 20rem) minmax(0, 1fr)",
							gap: "clamp(3rem, 7vw, 6rem)",
						}),
					),
				]}
			>
				<a
					href={storyHref(story)}
					mix={[
						raw({
							display: "block",
							inlineSize: "min(20rem, 72vw)",
							justifySelf: "center",
							rotate: "-1.5deg",
						}),
						focusRing(),
					]}
				>
					<Cover design={story.cover} label={`Cover of ${story.title}`} />
				</a>
				<div mix={[vstack({ gap: 4, align: "start" })]}>
					<p mix={[smallCaps(), raw({ margin: "0", color: "var(--hv-accent)" })]}>
						Now serialising · {order.at(-1)?.part.label}
					</p>
					<h2
						id="hv-serialising"
						mix={[
							raw({
								margin: "0",
								fontWeight: "400",
								fontSize: "clamp(2.25rem, 5.5vw, 3.5rem)",
								lineHeight: "1.04",
								letterSpacing: "-0.015em",
							}),
						]}
					>
						<a href={storyHref(story)} mix={[quietLink()]}>
							{story.title}
						</a>
					</h2>
					<blockquote
						mix={[
							raw({
								margin: "0",
								paddingInlineStart: "1.25rem",
								borderInlineStart: "2px solid var(--hv-accent)",
								fontStyle: "italic",
								fontSize: "1.3125rem",
								lineHeight: "1.5",
								maxInlineSize: "34rem",
							}),
						]}
					>
						<p mix={[raw({ margin: "0" })]}>{firstLine}</p>
						<footer
							mix={[
								raw({
									fontStyle: "normal",
									fontSize: "0.9375rem",
									color: "var(--hv-soft)",
									marginBlockStart: "0.5rem",
								}),
							]}
						>
							The first line of {first?.chapter.label}
						</footer>
					</blockquote>
					<p mix={[raw({ margin: "0", maxInlineSize: "34rem" })]}>{story.synopsis[1]}</p>
					{newest === undefined ? null : (
						<p mix={[raw({ margin: "0", fontSize: "0.9375rem", color: "var(--hv-soft)" })]}>
							Newest: {newest.chapter.label}, “{newest.chapter.title}”,{" "}
							{formatDate(newest.chapter.published)}.{" "}
							{story.forthcoming === undefined
								? null
								: `${story.forthcoming.label} is expected ${formatDate(story.forthcoming.expected)}.`}
						</p>
					)}
					<div mix={[hstack({ gap: 5, align: "baseline" }), raw({ flexWrap: "wrap" })]}>
						{start === undefined ? null : (
							<a
								href={chapterHref(story, start.chapter)}
								mix={[
									quietLink(),
									smallCaps(),
									raw({
										padding: "0.5rem 1.25rem",
										border: "1px solid var(--hv-ink)",
										borderRadius: "999px",
										backgroundColor: "var(--hv-ink)",
										color: "var(--hv-paper)",
									}),
									raw({
										"&:hover": {
											backgroundColor: "var(--hv-accent)",
											borderColor: "var(--hv-accent)",
											color: "var(--hv-paper)",
										},
									}),
								]}
							>
								{kept === undefined ? "Begin at Chapter One" : `Continue at ${kept.chapter.label}`}
							</a>
						)}
						{newest === undefined ? null : (
							<a href={chapterHref(story, newest.chapter)} mix={[inkLink()]}>
								Read the newest
							</a>
						)}
						<a href={storyHref(story)} mix={[inkLink()]}>
							Contents
						</a>
					</div>
				</div>
			</section>
		);
	};
}

/** Every serial and story standing face out on one ledge, as a shop window would show them. */
function LibraryLedge() {
	return () => {
		let books = [
			...STORIES.map((story) => ({
				href: storyHref(story),
				title: story.title,
				cover: story.cover,
				line: STATUS_LABELS[story.status],
			})),
			...SHORT_STORIES.map((story) => ({
				href: siteHref(`short-fiction/${story.slug}`),
				title: story.title,
				cover: story.cover,
				line: "A short story",
			})),
		];
		return (
			<section
				aria-labelledby="hv-library"
				mix={[raw({ paddingBlockStart: "clamp(3.5rem, 8vw, 5rem)" })]}
			>
				<SectionHeading
					id="hv-library"
					more={{ href: siteHref("library"), label: "The whole library" }}
				>
					The library, face out
				</SectionHeading>
				<ul
					data-slot="hesper-vane-ledge"
					mix={[
						raw({
							listStyle: "none",
							margin: "0",
							padding: "0 0 1.5rem",
							display: "grid",
							gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
							gap: "2rem 1.25rem",
							alignItems: "start",
							backgroundImage:
								"linear-gradient(to top, color-mix(in oklch, var(--hv-ink) 14%, transparent) 0 1px, transparent 1px)",
						}),
						media(
							"(min-width: 44rem)",
							raw({ gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: "2rem" }),
						),
					]}
				>
					{books.map((book) => (
						<li>
							<a href={book.href} mix={[quietLink(), vstack({ gap: 2, align: "stretch" })]}>
								<Cover design={book.cover} />
								<span
									mix={[raw({ fontSize: "1rem", lineHeight: "1.3", marginBlockStart: "0.5rem" })]}
								>
									{book.title}
								</span>
								<span mix={[smallCaps(), raw({ fontSize: "0.875rem", color: "var(--hv-soft)" })]}>
									{book.line}
								</span>
							</a>
						</li>
					))}
				</ul>
			</section>
		);
	};
}

/** The study's essays beside the newest commonplace entries, two columns of different voices. */
function StudyAndCommonplace() {
	return () => (
		<div
			mix={[
				raw({ display: "grid", gap: "3.5rem", paddingBlockStart: "clamp(3.5rem, 8vw, 5rem)" }),
				media(
					"(min-width: 52rem)",
					raw({ gridTemplateColumns: "minmax(0, 1.5fr) minmax(0, 1fr)", gap: "4rem" }),
				),
			]}
		>
			<section aria-labelledby="hv-study">
				<SectionHeading id="hv-study" more={{ href: siteHref("essays"), label: "Every essay" }}>
					From the study
				</SectionHeading>
				<ol
					mix={[
						raw({ listStyle: "none", margin: "0", padding: "0", display: "grid", gap: "2rem" }),
					]}
				>
					{ESSAYS.map((essay) => (
						<li mix={[vstack({ gap: 1, align: "start" })]}>
							<span mix={[smallCaps(), raw({ fontSize: "0.875rem", color: "var(--hv-soft)" })]}>
								{formatDate(essay.published, "short")} · {essay.topics.join(", ")}
							</span>
							<a
								href={siteHref(`essays/${essay.slug}`)}
								mix={[quietLink(), raw({ fontSize: "1.625rem", lineHeight: "1.18" })]}
							>
								{essay.title}
							</a>
							<p mix={[raw({ margin: "0", fontStyle: "italic", color: "var(--hv-soft)" })]}>
								{essay.dek}
							</p>
						</li>
					))}
				</ol>
			</section>
			<section
				aria-labelledby="hv-commonplace"
				mix={[
					raw({ paddingInline: "0" }),
					media(
						"(min-width: 52rem)",
						raw({ borderInlineStart: "1px solid var(--hv-rule)", paddingInlineStart: "2.5rem" }),
					),
				]}
			>
				<SectionHeading
					id="hv-commonplace"
					more={{ href: siteHref("commonplace"), label: "The book" }}
				>
					Commonplace
				</SectionHeading>
				<ol
					mix={[
						raw({ listStyle: "none", margin: "0", padding: "0", display: "grid", gap: "1.75rem" }),
					]}
				>
					{NOTES.slice(0, 3).map((note) => (
						<li mix={[vstack({ gap: 1, align: "start" })]}>
							<a
								href={siteHref(`commonplace/${note.slug}`)}
								mix={[
									quietLink(),
									smallCaps(),
									raw({ fontSize: "0.875rem", color: "var(--hv-accent)" }),
								]}
							>
								{formatDate(note.date, "short")}
							</a>
							<p
								mix={[
									raw({
										margin: "0",
										fontSize: "1.0625rem",
										lineHeight: "1.6",
										fontStyle:
											note.kind === "thought" || note.kind === "list" ? "normal" : "italic",
									}),
								]}
							>
								{note.text}
							</p>
							{note.source === undefined ? null : (
								<span mix={[raw({ fontSize: "0.875rem", color: "var(--hv-soft)" })]}>
									— {note.source}
								</span>
							)}
						</li>
					))}
				</ol>
			</section>
		</div>
	);
}

/** The bedside shelf of spines, with the latest review beside it. */
function Nightstand() {
	return () => {
		let shelf = SHELVES[0];
		let reviewed = BOOKS.filter((book) => book.review !== undefined)
			.slice()
			.sort((a, b) => (b.review?.published ?? "").localeCompare(a.review?.published ?? ""))[0];
		if (shelf === undefined) return null;
		return (
			<section
				aria-labelledby="hv-nightstand"
				mix={[raw({ paddingBlockStart: "clamp(3.5rem, 8vw, 5rem)" })]}
			>
				<SectionHeading
					id="hv-nightstand"
					more={{ href: siteHref("reading"), label: "The reading room" }}
				>
					On the nightstand
				</SectionHeading>
				<div
					mix={[
						raw({ display: "grid", gap: "2.5rem", alignItems: "end" }),
						media(
							"(min-width: 48rem)",
							raw({ gridTemplateColumns: "auto minmax(0, 1fr)", gap: "3.5rem" }),
						),
					]}
				>
					<Bookshelf label={shelf.title}>
						{[...shelf.books, ...(SHELVES[2]?.books.slice(0, 3) ?? [])].map((slug) => {
							let book = findBook(slug);
							return book === null ? null : (
								<Bookshelf.Book>
									<Spine book={book} href={siteHref(`reading/${book.slug}`)} />
								</Bookshelf.Book>
							);
						})}
					</Bookshelf>
					{reviewed?.review === undefined ? null : (
						<article mix={[vstack({ gap: 2, align: "start" }), raw({ paddingBlockEnd: "1rem" })]}>
							<span mix={[smallCaps(), raw({ color: "var(--hv-accent)" })]}>
								Latest review · {formatDate(reviewed.review.published, "short")}
							</span>
							<a
								href={siteHref(`reading/${reviewed.slug}`)}
								mix={[
									quietLink(),
									raw({ fontSize: "1.75rem", lineHeight: "1.15", fontStyle: "italic" }),
								]}
							>
								{reviewed.title}
							</a>
							<span mix={[raw({ color: "var(--hv-soft)" })]}>by {reviewed.author}</span>
							<p mix={[raw({ margin: "0", maxInlineSize: "30rem" })]}>{reviewed.review.dek}</p>
						</article>
					)}
				</div>
			</section>
		);
	};
}

/** The workshop as a numbered row of labels, each a link to its write-up. */
function Bench() {
	return () => (
		<section
			aria-labelledby="hv-bench"
			mix={[raw({ paddingBlockStart: "clamp(3.5rem, 8vw, 5rem)" })]}
		>
			<SectionHeading id="hv-bench" more={{ href: siteHref("workshop"), label: "The workshop" }}>
				On the bench
			</SectionHeading>
			<ol
				mix={[
					raw({ listStyle: "none", margin: "0", padding: "0", display: "grid", gap: "1.75rem" }),
					media("(min-width: 40rem)", raw({ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" })),
					media("(min-width: 64rem)", raw({ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" })),
				]}
			>
				{PROJECTS.map((project, index) => (
					<li mix={[vstack({ gap: 1, align: "start" })]}>
						<span
							mix={[
								raw({
									fontSize: "2rem",
									lineHeight: "1",
									color: "var(--hv-accent)",
									fontVariantNumeric: "oldstyle-nums",
								}),
							]}
						>
							{String(index + 1).padStart(2, "0")}
						</span>
						<a
							href={siteHref(`workshop/${project.slug}`)}
							mix={[quietLink(), raw({ fontSize: "1.25rem" })]}
						>
							{project.name}
						</a>
						<span
							mix={[raw({ fontStyle: "italic", color: "var(--hv-soft)", fontSize: "0.9375rem" })]}
						>
							{project.what}, {project.status}
						</span>
					</li>
				))}
			</ol>
		</section>
	);
}

/**
 * What changed in the house lately, across every room: a record kept beside the rooms, never
 * the way into them.
 */
function Lately() {
	return () => {
		let changes = [
			...STORIES.flatMap((story) =>
				readingOrder(story).map(({ chapter }) => ({
					date: chapter.published,
					room: "Library",
					text: `${chapter.label} of ${story.title}`,
					title: chapter.title,
					href: siteHref(`library/${story.slug}/${chapter.slug}`),
				})),
			),
			...ESSAYS.map((essay) => ({
				date: essay.published,
				room: "Essays",
				text: "An essay",
				title: essay.title,
				href: siteHref(`essays/${essay.slug}`),
			})),
			...NOTES.map((note) => ({
				date: note.date,
				room: "Commonplace",
				text: "A note",
				title: note.title,
				href: siteHref(`commonplace/${note.slug}`),
			})),
			...BOOKS.flatMap((book) =>
				book.review === undefined
					? []
					: [
							{
								date: book.review.published,
								room: "Reading room",
								text: `A review of a book by ${book.author}`,
								title: book.title,
								href: siteHref(`reading/${book.slug}`),
							},
						],
			),
		]
			.slice()
			.sort((a, b) => b.date.localeCompare(a.date))
			.slice(0, 6);
		return (
			<section
				aria-labelledby="hv-lately"
				mix={[raw({ paddingBlockStart: "clamp(3.5rem, 8vw, 5rem)" })]}
			>
				<SectionHeading id="hv-lately">Lately, around the house</SectionHeading>
				<ol
					data-slot="hesper-vane-lately"
					mix={[raw({ listStyle: "none", margin: "0", padding: "0" })]}
				>
					{changes.map((change) => (
						<li
							mix={[
								raw({
									display: "grid",
									gap: "0.125rem",
									paddingBlock: "0.75rem",
									borderBlockEnd: "1px dotted var(--hv-rule)",
								}),
								media(
									"(min-width: 40rem)",
									raw({
										gridTemplateColumns: "7.5rem 9rem minmax(0, 1fr)",
										gap: "1.5rem",
										alignItems: "baseline",
									}),
								),
							]}
						>
							<span
								mix={[
									raw({
										fontSize: "0.9375rem",
										color: "var(--hv-soft)",
										fontVariantNumeric: "oldstyle-nums tabular-nums",
									}),
								]}
							>
								{formatDate(change.date, "short")}
							</span>
							<span mix={[smallCaps(), raw({ color: "var(--hv-accent)", fontSize: "0.9375rem" })]}>
								{change.room}
							</span>
							<span>
								<a href={change.href} mix={[quietLink(), raw({ fontStyle: "italic" })]}>
									{change.title}
								</a>
								<span mix={[raw({ color: "var(--hv-soft)" })]}> · {change.text}</span>
							</span>
						</li>
					))}
				</ol>
				<div mix={[raw({ paddingBlockStart: "3rem" })]}>
					<Fleuron />
				</div>
			</section>
		);
	};
}
