/**
 * The library: every serial as a catalogue entry, each story's page (cover, synopsis, details
 * and contents in reading or publication order) and the chapter reader, which follows the
 * story's own order wherever a chapter fell on the calendar.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { when } from "@sdxc/u/state";
import { Breadcrumbs, FilterLinks, Pager } from "@sdxc/ui";
import { ProgressTrack, ReadingProgress, SerialContents } from "@sdxc/ui/reading";

import type { Chapter, Part, Story } from "~/resources/views/demo-personal/hesper-vane/data";
import type { View } from "~/resources/views/demo-personal/hesper-vane/view";

import { readingMinutes, wordCount } from "~/resources/views/demo-personal/hesper-vane/content";
import { Cover } from "~/resources/views/demo-personal/hesper-vane/covers";
import {
	formatDate,
	lastUpdated,
	publicationOrder,
	readingOrder,
	STATUS_LABELS,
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
	Tags,
} from "~/resources/views/demo-personal/hesper-vane/frame";
import { Prose } from "~/resources/views/demo-personal/hesper-vane/prose";
import { PlaceForm, SettingsForm } from "~/resources/views/demo-personal/hesper-vane/reader";

/** A story's address. */
export function storyHref(story: Story): string {
	return siteHref(`library/${story.slug}`);
}

/** A chapter's address. */
export function chapterHref(story: Story, chapter: Chapter): string {
	return siteHref(`library/${story.slug}/${chapter.slug}`);
}

/** The words a story holds across every chapter. */
export function storyWords(story: Story): number {
	return readingOrder(story).reduce((sum, entry) => sum + wordCount(entry.chapter.body), 0);
}

/** A count with thousands separated, as a contents page prints it. */
function count(value: number): string {
	return value.toLocaleString("en-GB");
}

/** Every genre the library holds, in first-seen order, for the genre filter. */
function allGenres(): string[] {
	return [...new Set(STORIES.flatMap((story) => story.genres))];
}

namespace LibraryPage {
	export interface Props {
		view: View;
	}
}

/** The library: a filter by status and genre over a catalogue of every serial. */
export function LibraryPage(handle: Handle<LibraryPage.Props>) {
	return () => {
		let { view } = handle.props;
		let status = view.context.query.get("status");
		let genre = view.context.query.get("genre");
		let shown = STORIES.filter(
			(story) =>
				(status === null || story.status === status) &&
				(genre === null || story.genres.includes(genre)),
		);
		let base = siteHref("library");
		return (
			<Frame prefs={view.prefs} current="library">
				<div mix={[pageColumn()]}>
					<PageTitle
						eyebrow="The library"
						title="Serials, in the order they are meant to be read"
						dek="Novels I am writing in public, a chapter at a time, and the shorter ones I have finished. Every story keeps its own contents, so a chapter published late still sits where it belongs."
					/>
					<div
						data-slot="hesper-vane-filters"
						mix={[
							vstack({ gap: 3, align: "center" }),
							raw({
								marginBlockEnd: "3rem",
								"& ul": { justifyContent: "center" },
								"--ui-filter-links-link-font-family": "inherit",
								"--ui-filter-links-link-font-size": "1rem",
								"--ui-filter-links-link-font-weight": "400",
								"--ui-filter-links-current-bg": "var(--hv-ink)",
								"--ui-filter-links-current-fg": "var(--hv-paper)",
								"--ui-filter-links-link-fg": "var(--hv-soft)",
								"--ui-filter-links-link-hover-bg": "var(--hv-wash)",
								"--ui-filter-links-link-hover-fg": "var(--hv-ink)",
							}),
						]}
					>
						<FilterLinks aria-label="Status" wrap mix={[raw({ justifyContent: "center" })]}>
							<FilterLinks.Link href={withQuery(base, { genre })} current={status === null}>
								Every status
							</FilterLinks.Link>
							{(["ongoing", "complete", "hiatus"] as const).map((option) => (
								<FilterLinks.Link
									href={withQuery(base, { status: option, genre })}
									current={status === option}
								>
									{STATUS_LABELS[option]}
									<FilterLinks.Count>
										{STORIES.filter((story) => story.status === option).length}
									</FilterLinks.Count>
								</FilterLinks.Link>
							))}
						</FilterLinks>
						<FilterLinks
							aria-label="Genre"
							wrap
							mix={[
								raw({
									justifyContent: "center",
									"--ui-filter-links-link-font-size": "0.9375rem",
									"--ui-filter-links-link-font-style": "italic",
								}),
							]}
						>
							<FilterLinks.Link href={withQuery(base, { status })} current={genre === null}>
								Every genre
							</FilterLinks.Link>
							{allGenres().map((option) => (
								<FilterLinks.Link
									href={withQuery(base, { status, genre: option })}
									current={genre === option}
								>
									{option}
								</FilterLinks.Link>
							))}
						</FilterLinks>
					</div>
					{shown.length === 0 ? (
						<p mix={[raw({ textAlign: "center", fontStyle: "italic", color: "var(--hv-soft)" })]}>
							Nothing on these shelves matches both.{" "}
							<a href={base} mix={[inkLink()]}>
								See every story
							</a>
							.
						</p>
					) : (
						<ol
							mix={[
								raw({
									listStyle: "none",
									margin: "0",
									padding: "0",
									display: "grid",
									gap: "clamp(3rem, 8vw, 5rem)",
								}),
							]}
						>
							{shown.map((story, index) => (
								<CatalogueEntry story={story} view={view} flip={index % 2 === 1} />
							))}
						</ol>
					)}
					<p
						mix={[
							raw({
								marginBlockStart: "4rem",
								textAlign: "center",
								fontStyle: "italic",
								color: "var(--hv-soft)",
							}),
						]}
					>
						Looking for something you can finish tonight? The{" "}
						<a href={siteHref("short-fiction")} mix={[inkLink()]}>
							short fiction
						</a>{" "}
						is all on one page each.
					</p>
				</div>
			</Frame>
		);
	};
}

/** An address with the given query values, leaving out the empty ones. */
function withQuery(base: string, values: Record<string, string | null>): string {
	let params = new URLSearchParams();
	for (let [key, value] of Object.entries(values)) if (value !== null) params.set(key, value);
	let query = params.toString();
	return query === "" ? base : `${base}?${query}`;
}

namespace CatalogueEntry {
	export interface Props {
		story: Story;
		view: View;
		/** Puts the cover on the right, so the catalogue alternates like a printed list. */
		flip: boolean;
	}
}

/** One serial as an indie press catalogue lists it: the jacket, the strap, a paragraph, the facts. */
function CatalogueEntry(handle: Handle<CatalogueEntry.Props>) {
	return () => {
		let { flip, story, view } = handle.props;
		let chapters = readingOrder(story);
		let first = chapters[0]?.chapter;
		let kept =
			view.place?.story === story.slug
				? chapters.find((entry) => entry.chapter.slug === view.place?.chapter)?.chapter
				: undefined;
		return (
			<li
				mix={[
					raw({ display: "grid", gap: "1.75rem", alignItems: "start" }),
					media(
						"(min-width: 44rem)",
						raw({
							gridTemplateColumns: flip ? "minmax(0, 1fr) 15rem" : "15rem minmax(0, 1fr)",
							gap: "clamp(2rem, 5vw, 4rem)",
						}),
					),
				]}
			>
				<a
					href={storyHref(story)}
					mix={[
						raw({ display: "block", inlineSize: "min(15rem, 62vw)", justifySelf: "center" }),
						media("(min-width: 44rem)", raw({ inlineSize: "100%", order: flip ? "2" : "0" })),
						focusRing(),
					]}
				>
					<Cover design={story.cover} label={`Cover of ${story.title}`} />
				</a>
				<article mix={[vstack({ gap: 3, align: "start" })]}>
					<StatusLine story={story} />
					<h2
						mix={[
							raw({
								margin: "0",
								fontWeight: "400",
								fontSize: "clamp(1.75rem, 4vw, 2.375rem)",
								lineHeight: "1.1",
							}),
						]}
					>
						<a href={storyHref(story)} mix={[quietLink()]}>
							{story.title}
						</a>
					</h2>
					<p
						mix={[
							raw({
								margin: "0",
								fontStyle: "italic",
								fontSize: "1.1875rem",
								color: "var(--hv-soft)",
							}),
						]}
					>
						{story.strap}
					</p>
					<p mix={[raw({ margin: "0", maxInlineSize: "38rem", textWrap: "pretty" })]}>
						{story.synopsis[0]}
					</p>
					<Tags items={story.genres} />
					<p
						mix={[
							raw({
								margin: "0",
								fontSize: "0.9375rem",
								color: "var(--hv-soft)",
								fontVariantNumeric: "oldstyle-nums",
							}),
						]}
					>
						{chapters.length} {chapters.length === 1 ? "piece" : "pieces"} ·{" "}
						{count(storyWords(story))} words · updated {formatDate(lastUpdated(story))}
					</p>
					<div
						mix={[
							hstack({ gap: 5, align: "baseline" }),
							raw({ flexWrap: "wrap", marginBlockStart: "0.5rem" }),
						]}
					>
						{kept === undefined ? null : (
							<a
								href={chapterHref(story, kept)}
								data-slot="hesper-vane-continue"
								mix={[inkLink(), raw({ color: "var(--hv-accent)" })]}
							>
								Continue at {kept.label}
							</a>
						)}
						{first === undefined || kept !== undefined ? null : (
							<a href={chapterHref(story, first)} mix={[inkLink()]}>
								Begin at {first.label}
							</a>
						)}
						<a href={storyHref(story)} mix={[inkLink()]}>
							Contents &amp; details
						</a>
					</div>
				</article>
			</li>
		);
	};
}

namespace StatusLine {
	export interface Props {
		story: Story;
	}
}

/** A story's status as a small-capitals line with a mark: a filled dot ongoing, a ring at rest. */
export function StatusLine(handle: Handle<StatusLine.Props>) {
	return () => {
		let { story } = handle.props;
		let mark = statusMark(story.status);
		return (
			<p
				data-status={story.status}
				mix={[
					hstack({ gap: 2, align: "center" }),
					smallCaps(),
					raw({ margin: "0", color: "var(--hv-accent)" }),
				]}
			>
				<span aria-hidden="true">{mark}</span>
				{STATUS_LABELS[story.status]}
			</p>
		);
	};
}

/** The glyph a status wears: ● ongoing, ◆ complete, ○ on hiatus. */
function statusMark(status: Story["status"]): string {
	if (status === "ongoing") return "●";
	if (status === "complete") return "◆";
	return "○";
}

namespace StoryPage {
	export interface Props {
		view: View;
		story: Story;
	}
}

/**
 * A story's own page: jacket and facts, synopsis, where to begin or carry on, and the contents.
 * `?order=published` lists the contents by publication date, each entry saying where it reads.
 */
export function StoryPage(handle: Handle<StoryPage.Props>) {
	return () => {
		let { story, view } = handle.props;
		let order = readingOrder(story);
		let first = order[0]?.chapter;
		let kept =
			view.place?.story === story.slug
				? order.find((entry) => entry.chapter.slug === view.place?.chapter)
				: undefined;
		let words = storyWords(story);
		let published = view.context.query.get("order") === "published";
		let latest = publicationOrder(story).at(-1);
		return (
			<Frame prefs={view.prefs} current="library">
				<div mix={[pageColumn()]}>
					<Trail
						items={[{ label: "Library", href: siteHref("library") }, { label: story.title }]}
					/>
					<div
						mix={[
							raw({ display: "grid", gap: "2.5rem", paddingBlockStart: "2rem" }),
							media(
								"(min-width: 52rem)",
								raw({
									gridTemplateColumns: "17rem minmax(0, 1fr)",
									gap: "clamp(2.5rem, 6vw, 5rem)",
								}),
							),
						]}
					>
						<aside
							mix={[
								vstack({ gap: 5, align: "stretch" }),
								raw({ alignSelf: "start" }),
								media("(min-width: 52rem)", raw({ position: "sticky", insetBlockStart: "2rem" })),
							]}
						>
							<div
								mix={[
									raw({ inlineSize: "min(17rem, 70vw)", marginInline: "auto" }),
									media("(min-width: 52rem)", raw({ inlineSize: "100%" })),
								]}
							>
								<Cover
									design={story.cover}
									label={`Cover of ${story.title}`}
									slot="hesper-vane-cover"
								/>
							</div>
							<dl
								data-slot="hesper-vane-facts"
								mix={[
									raw({
										display: "grid",
										gridTemplateColumns: "auto minmax(0, 1fr)",
										columnGap: "1.25rem",
										rowGap: "0.375rem",
										margin: "0",
										fontSize: "0.9375rem",
										fontVariantNumeric: "oldstyle-nums",
									}),
									when("& dt", [smallCaps(), raw({ color: "var(--hv-soft)" })]),
									when("& dd", raw({ margin: "0" })),
								]}
							>
								<dt>Status</dt>
								<dd>{STATUS_LABELS[story.status]}</dd>
								<dt>Began</dt>
								<dd>{formatDate(publicationOrder(story)[0]?.chapter.published ?? "", "short")}</dd>
								<dt>Updated</dt>
								<dd>{formatDate(lastUpdated(story), "short")}</dd>
								<dt>Length</dt>
								<dd>
									{order.length} pieces, {count(words)} words
								</dd>
								<dt>Reading</dt>
								<dd>about {Math.max(1, Math.round(words / 240))} minutes</dd>
							</dl>
						</aside>
						<div mix={[vstack({ gap: 4, align: "stretch" }), raw({ minInlineSize: "0" })]}>
							<StatusLine story={story} />
							<h1
								mix={[
									raw({
										margin: "0",
										fontWeight: "400",
										fontSize: "clamp(2.25rem, 6vw, 3.5rem)",
										lineHeight: "1.04",
										letterSpacing: "-0.015em",
										textWrap: "balance",
									}),
								]}
							>
								{story.title}
							</h1>
							<p
								mix={[
									raw({
										margin: "0",
										fontStyle: "italic",
										fontSize: "1.25rem",
										color: "var(--hv-soft)",
									}),
								]}
							>
								{story.strap}
							</p>
							<Tags items={story.genres} />
							<div
								mix={[
									vstack({ gap: 3, align: "stretch" }),
									raw({
										marginBlockStart: "1rem",
										fontSize: "1.1875rem",
										lineHeight: "1.65",
										maxInlineSize: "38rem",
									}),
								]}
							>
								{story.synopsis.map((paragraph) => (
									<p mix={[raw({ margin: "0", textWrap: "pretty" })]}>{paragraph}</p>
								))}
							</div>
							<p
								mix={[
									raw({
										margin: "0",
										fontStyle: "italic",
										color: "var(--hv-soft)",
										maxInlineSize: "38rem",
									}),
								]}
							>
								{story.statusNote}
							</p>
							<div
								data-slot="hesper-vane-begin"
								mix={[
									raw({
										display: "grid",
										gap: "1rem",
										marginBlock: "1.5rem 1rem",
										paddingBlock: "1.25rem",
										borderBlock: "1px solid var(--hv-rule)",
									}),
									media("(min-width: 36rem)", raw({ gridTemplateColumns: "1fr 1fr" })),
								]}
							>
								{kept === undefined ? null : (
									<BeginLink
										href={chapterHref(story, kept.chapter)}
										caption="Continue where you left off"
										title={`${kept.chapter.label}: ${kept.chapter.title}`}
										primary
									/>
								)}
								{first === undefined ? null : (
									<BeginLink
										href={chapterHref(story, first)}
										caption={kept === undefined ? "Begin reading" : "Or start again"}
										title={`${first.label}: ${first.title}`}
										primary={kept === undefined}
									/>
								)}
								{latest === undefined || kept !== undefined ? null : (
									<BeginLink
										href={chapterHref(story, latest.chapter)}
										caption={`Newest, ${formatDate(latest.chapter.published, "short")}`}
										title={`${latest.chapter.label}: ${latest.chapter.title}`}
									/>
								)}
							</div>
							<p
								mix={[
									raw({
										margin: "0",
										fontSize: "0.9375rem",
										fontStyle: "italic",
										color: "var(--hv-soft)",
										maxInlineSize: "38rem",
									}),
								]}
							>
								<span mix={[smallCaps(), raw({ fontStyle: "normal", color: "var(--hv-ink)" })]}>
									Before you begin ·{" "}
								</span>
								{story.notes}
							</p>
							<section aria-labelledby="hv-contents" mix={[raw({ marginBlockStart: "2.5rem" })]}>
								<SectionHeading id="hv-contents">Contents</SectionHeading>
								<OrderSwitch story={story} published={published} />
								{published ? (
									<PublishedContents story={story} view={view} />
								) : (
									<ReadingContents story={story} view={view} />
								)}
							</section>
						</div>
					</div>
				</div>
			</Frame>
		);
	};
}

namespace BeginLink {
	export interface Props {
		href: string;
		caption: string;
		title: string;
		primary?: boolean;
	}
}

/** A way into a story: a small-capitals caption over the chapter it leads to. */
function BeginLink(handle: Handle<BeginLink.Props>) {
	return () => {
		let { caption, href, primary = false, title } = handle.props;
		return (
			<a
				href={href}
				mix={[
					vstack({ gap: 1, align: "start" }),
					quietLink(),
					raw({
						padding: "0.875rem 1.125rem",
						border: `1px solid ${primary ? "var(--hv-accent)" : "var(--hv-rule)"}`,
						borderRadius: "3px",
						backgroundColor: primary
							? "color-mix(in oklch, var(--hv-accent) 7%, var(--hv-paper))"
							: "transparent",
					}),
				]}
			>
				<span mix={[smallCaps(), raw({ color: "var(--hv-accent)", fontSize: "0.9375rem" })]}>
					{caption}
				</span>
				<span mix={[raw({ fontSize: "1.125rem", lineHeight: "1.3" })]}>{title} →</span>
			</a>
		);
	};
}

namespace OrderSwitch {
	export interface Props {
		story: Story;
		published: boolean;
	}
}

/** The two honest orders of a serial's contents, as two links; the story's own is the default. */
function OrderSwitch(handle: Handle<OrderSwitch.Props>) {
	return () => {
		let { published, story } = handle.props;
		let differs = readingOrder(story).some(
			(entry, index) => publicationOrder(story)[index]?.chapter !== entry.chapter,
		);
		return (
			<div mix={[vstack({ gap: 2, align: "start" }), raw({ marginBlockEnd: "2rem" })]}>
				<SerialContents.OrderSwitch
					aria-label="Order of the contents"
					data-slot="hesper-vane-order"
					order={published ? "published" : "reading"}
				>
					<SerialContents.OrderLink value="reading" href={storyHref(story)}>
						Reading order
					</SerialContents.OrderLink>
					<SerialContents.OrderLink value="published" href={`${storyHref(story)}?order=published`}>
						Order of publication
					</SerialContents.OrderLink>
				</SerialContents.OrderSwitch>
				<p
					mix={[
						raw({
							margin: "0",
							fontSize: "0.9375rem",
							fontStyle: "italic",
							color: "var(--hv-soft)",
						}),
					]}
				>
					{differs
						? "These differ: one chapter came out after the ones it sits between. Read in reading order; the other is here for the record."
						: "Here they are the same: every chapter came out in the order it is read."}
				</p>
			</div>
		);
	};
}

namespace Contents {
	export interface Props {
		story: Story;
		view: View;
	}
}

/** A line of the contents: a chapter where it reads, or the one still to come at the end. */
type ContentsItem =
	| { kind: "chapter"; chapter: Chapter; part: Part; index: number }
	| { kind: "forthcoming"; part: Part; label: string; title: string; expected: string };

/** Every line of a story's contents in reading order, the forthcoming chapter last. */
function contentsItems(story: Story): ContentsItem[] {
	let items: ContentsItem[] = readingOrder(story).map((entry) => ({ kind: "chapter", ...entry }));
	let last = story.parts.at(-1);
	if (story.forthcoming !== undefined && last !== undefined) {
		items.push({ kind: "forthcoming", part: last, ...story.forthcoming });
	}
	return items;
}

/** The contents in the story's order, grouped into its parts, with what is still to come. */
function ReadingContents(handle: Handle<Contents.Props>) {
	return () => {
		let { story, view } = handle.props;
		return (
			<SerialContents
				data-slot="hesper-vane-contents"
				items={contentsItems(story)}
				partOf={(item) => item.part}
				renderPart={(part) => (
					<SerialContents.Part>
						<SerialContents.PartLabel>{part.label}</SerialContents.PartLabel>
						{part.title}
					</SerialContents.Part>
				)}
			>
				{(item) => {
					if (item.kind === "forthcoming") {
						return (
							<SerialContents.Entry tone="forthcoming">
								<SerialContents.Label>{item.label}</SerialContents.Label>
								<SerialContents.Title>{item.title}</SerialContents.Title>
								<SerialContents.Meta>
									expected {formatDate(item.expected, "short")}
								</SerialContents.Meta>
							</SerialContents.Entry>
						);
					}
					let { chapter } = item;
					return (
						<SerialContents.Entry
							tone={chapter.placement === undefined ? "default" : "aside"}
							marked={view.place?.story === story.slug && view.place.chapter === chapter.slug}
						>
							<SerialContents.Label>{chapter.label}</SerialContents.Label>
							<SerialContents.Title href={chapterHref(story, chapter)}>
								{chapter.title}
							</SerialContents.Title>
							<SerialContents.Meta>
								{formatDate(chapter.published, "short")} · {readingMinutes(chapter.body)} min
							</SerialContents.Meta>
							{chapter.placement === undefined ? null : (
								<SerialContents.Note>
									Out of order on purpose. {chapter.placement}
								</SerialContents.Note>
							)}
						</SerialContents.Entry>
					);
				}}
			</SerialContents>
		);
	};
}

/** The contents by publication date, each entry naming the part and place it reads in. */
function PublishedContents(handle: Handle<Contents.Props>) {
	return () => {
		let { story, view } = handle.props;
		let reading = readingOrder(story);
		return (
			<div data-slot="hesper-vane-contents" mix={[vstack({ gap: 3, align: "stretch" })]}>
				<SerialContents.Part>
					<SerialContents.PartLabel>As published</SerialContents.PartLabel>
					From the first instalment to the newest
				</SerialContents.Part>
				<SerialContents
					items={reading}
					order="published"
					publishedOf={(entry) => entry.chapter.published}
				>
					{(entry, index) => {
						let before = reading[entry.index - 1]?.chapter;
						let moved = entry.index !== index;
						return (
							<SerialContents.Entry
								tone={moved ? "aside" : "default"}
								marked={
									view.place?.story === story.slug && view.place.chapter === entry.chapter.slug
								}
							>
								<SerialContents.Label>
									{formatDate(entry.chapter.published)} · {entry.part.label}
								</SerialContents.Label>
								<SerialContents.Title href={chapterHref(story, entry.chapter)}>
									{entry.chapter.label}: {entry.chapter.title}
								</SerialContents.Title>
								<SerialContents.Meta>No. {index + 1}</SerialContents.Meta>
								{moved && before !== undefined ? (
									<SerialContents.Note>
										Reads after {before.label}, “{before.title}”.
									</SerialContents.Note>
								) : null}
							</SerialContents.Entry>
						);
					}}
				</SerialContents>
			</div>
		);
	};
}

namespace ChapterPage {
	export interface Props {
		view: View;
		story: Story;
		chapter: Chapter;
	}
}

/**
 * One chapter, set for reading: the progress rule, its place in the story, settings folded
 * under the title, the text, a bookmark, and the chapters either side in reading order.
 */
export function ChapterPage(handle: Handle<ChapterPage.Props>) {
	return () => {
		let { chapter, story, view } = handle.props;
		let order = readingOrder(story);
		let position = order.findIndex((entry) => entry.chapter === chapter);
		let entry = order[position];
		let previous = order[position - 1];
		let next = order[position + 1];
		let here = siteHref(view.context.path);
		let kept = view.place?.story === story.slug && view.place.chapter === chapter.slug;
		let noun = story.cover === "moths" ? "letters" : "pieces";
		return (
			<Frame prefs={view.prefs} compact>
				<ReadingProgress />
				<article mix={[pageColumn("52rem")]}>
					<header
						mix={[vstack({ gap: 4, align: "stretch" }), raw({ paddingBlock: "1.75rem 2.5rem" })]}
					>
						<Trail
							items={[
								{ label: "Library", href: siteHref("library") },
								{ label: story.title, href: storyHref(story) },
								{ label: chapter.label },
							]}
						/>
						<ProgressTrack aria-label="Your place in the story" data-slot="hesper-vane-position">
							<ProgressTrack.Caption mix={[smallCaps()]}>
								{position + 1} of {order.length} {noun}, in reading order
							</ProgressTrack.Caption>
							<ProgressTrack.Steps>
								{order.map((step, index) => (
									<ProgressTrack.Step
										href={chapterHref(story, step.chapter)}
										title={`${step.chapter.label}: ${step.chapter.title}`}
										current={index === position}
									>
										{step.chapter.label}: {step.chapter.title}
									</ProgressTrack.Step>
								))}
							</ProgressTrack.Steps>
						</ProgressTrack>
						<div
							mix={[
								vstack({ gap: 2, align: "center" }),
								raw({ textAlign: "center", paddingBlockStart: "clamp(1.5rem, 6vw, 3.5rem)" }),
							]}
						>
							<p mix={[smallCaps(), raw({ margin: "0", color: "var(--hv-soft)" })]}>
								{entry?.part.label} · {entry?.part.title}
							</p>
							<p
								mix={[
									smallCaps(),
									raw({ margin: "0", color: "var(--hv-accent)", fontSize: "1.125rem" }),
								]}
							>
								{chapter.label}
							</p>
							<h1
								mix={[
									raw({
										margin: "0",
										fontWeight: "400",
										fontSize: "clamp(2rem, 6vw, 3rem)",
										lineHeight: "1.1",
										letterSpacing: "-0.01em",
										textWrap: "balance",
									}),
								]}
							>
								{chapter.title}
							</h1>
							<p
								mix={[
									raw({
										margin: "0",
										fontSize: "0.9375rem",
										fontStyle: "italic",
										color: "var(--hv-soft)",
										fontVariantNumeric: "oldstyle-nums",
									}),
								]}
							>
								Published {formatDate(chapter.published)} · {count(wordCount(chapter.body))} words ·
								about {readingMinutes(chapter.body)} minutes
							</p>
						</div>
						{chapter.placement === undefined ? null : (
							<aside
								data-slot="hesper-vane-placement"
								mix={[
									raw({
										maxInlineSize: "34rem",
										marginInline: "auto",
										padding: "0.875rem 1.125rem",
										borderInlineStart: "3px solid var(--hv-accent)",
										backgroundColor: "var(--hv-wash)",
										fontSize: "0.9375rem",
										fontStyle: "italic",
									}),
								]}
							>
								<span mix={[smallCaps(), raw({ fontStyle: "normal", color: "var(--hv-accent)" })]}>
									Out of order, on purpose ·{" "}
								</span>
								{chapter.placement}
							</aside>
						)}
						<details
							open={view.saved === "reader"}
							mix={[
								raw({ alignSelf: "center", maxInlineSize: "100%" }),
								when("& > summary", [
									smallCaps(),
									raw({
										cursor: "pointer",
										color: "var(--hv-soft)",
										textAlign: "center",
										listStyle: "none",
										padding: "0.25rem 0.5rem",
									}),
								]),
								when("& > summary::-webkit-details-marker", raw({ display: "none" })),
								when("&[open] > summary", raw({ color: "var(--hv-ink)", marginBlockEnd: "1rem" })),
								when(
									"& > summary:focus-visible",
									raw({ outline: "2px solid var(--hv-accent)", outlineOffset: "2px" }),
								),
							]}
						>
							<summary>Reading settings</summary>
							<div
								mix={[
									raw({
										padding: "1.25rem",
										border: "1px solid var(--hv-rule)",
										borderRadius: "4px",
										backgroundColor: "var(--hv-paper)",
									}),
								]}
							>
								<SettingsForm prefs={view.prefs} action={here} saved={view.saved === "reader"} />
							</div>
						</details>
					</header>
					<Prose body={chapter.body} prefs={view.prefs} />
					<footer
						mix={[
							vstack({ gap: 6, align: "center" }),
							raw({ paddingBlockStart: "3rem", textAlign: "center" }),
						]}
					>
						<p mix={[smallCaps(), raw({ margin: "0", color: "var(--hv-accent)" })]}>
							❦ End of {chapter.label.toLowerCase()} ❦
						</p>
						<PlaceForm
							action={here}
							story={story.slug}
							chapter={chapter.slug}
							kept={kept}
							saved={view.saved === "place"}
						/>
						<div
							mix={[
								raw({
									inlineSize: "100%",
									"--ui-pager-link-border-color": "var(--hv-rule)",
									"--ui-pager-link-fg": "var(--hv-ink)",
									"--ui-pager-link-hover-bg": "var(--hv-wash)",
									"--ui-pager-link-font-weight": "400",
									"--ui-pager-caption-fg": "var(--hv-accent)",
									"--ui-pager-link-radius": "3px",
									textAlign: "start",
								}),
							]}
						>
							<Pager aria-label="Chapters">
								{previous === undefined ? null : (
									<Pager.Previous href={chapterHref(story, previous.chapter)}>
										<Pager.Caption>{previous.chapter.label}</Pager.Caption>
										<Pager.Label>{previous.chapter.title}</Pager.Label>
									</Pager.Previous>
								)}
								{next === undefined ? null : (
									<Pager.Next href={chapterHref(story, next.chapter)}>
										<Pager.Caption>{next.chapter.label}</Pager.Caption>
										<Pager.Label>{next.chapter.title}</Pager.Label>
									</Pager.Next>
								)}
							</Pager>
						</div>
						<NextNote story={story} hasNext={next !== undefined} />
						<a href={storyHref(story)} mix={[inkLink(), raw({ fontStyle: "italic" })]}>
							Back to the contents of {story.title}
						</a>
					</footer>
				</article>
			</Frame>
		);
	};
}

namespace NextNote {
	export interface Props {
		story: Story;
		hasNext: boolean;
	}
}

/** What follows the last chapter out: the next one's date, the end, or the pause. */
function NextNote(handle: Handle<NextNote.Props>) {
	return () => {
		let { hasNext, story } = handle.props;
		if (hasNext) return null;
		return (
			<p
				mix={[
					raw({
						margin: "0",
						fontStyle: "italic",
						color: "var(--hv-soft)",
						maxInlineSize: "32rem",
					}),
				]}
			>
				{closingLine(story)}
			</p>
		);
	};
}

/** The sentence after the newest chapter, by the story's status. */
function closingLine(story: Story): string {
	if (story.forthcoming !== undefined) {
		return `That is everything so far. ${story.forthcoming.label}, “${story.forthcoming.title}”, is expected on ${formatDate(story.forthcoming.expected)}.`;
	}
	if (story.status === "complete") return "The end. Thank you for reading it all the way here.";
	return story.statusNote;
}

namespace Trail {
	export interface Props {
		items: { label: string; href?: string }[];
	}
}

/** The breadcrumb trail, in small capitals, the last item the page itself. */
export function Trail(handle: Handle<Trail.Props>) {
	return () => (
		<Breadcrumbs
			aria-label="You are here"
			mix={[
				smallCaps(),
				raw({
					fontSize: "0.9375rem",
					"--ui-breadcrumbs-fg": "var(--hv-soft)",
					"--ui-breadcrumbs-current-fg": "var(--hv-ink)",
					paddingBlockStart: "1.5rem",
				}),
			]}
		>
			<Breadcrumbs.List>
				{handle.props.items.map((item) => (
					<Breadcrumbs.Item>
						{item.href === undefined ? (
							<Breadcrumbs.Current
								mix={[raw({ fontSize: "inherit", fontWeight: "400", color: "var(--hv-ink)" })]}
							>
								{item.label}
							</Breadcrumbs.Current>
						) : (
							<Breadcrumbs.Link href={item.href} mix={[raw({ color: "var(--hv-soft)" })]}>
								{item.label}
							</Breadcrumbs.Link>
						)}
					</Breadcrumbs.Item>
				))}
			</Breadcrumbs.List>
		</Breadcrumbs>
	);
}

/** Reads `library/<story>/<chapter>` into the records it names. */
export function findChapter(
	story: Story,
	slug: string | undefined,
): { chapter: Chapter; part: Part } | null {
	let entry = readingOrder(story).find((item) => item.chapter.slug === slug);
	return entry === undefined ? null : { chapter: entry.chapter, part: entry.part };
}
