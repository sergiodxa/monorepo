/**
 * Plinth's index parts: the table-like row every post is listed as (date, type code, title,
 * meta), the year-ruled stream those rows sit in, the type filter's links and the side lists.
 * Every list on the blog is built from these, so a post reads the same way wherever it is listed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { HeadingLevel } from "@sdxc/ui";
import type { Handle, RemixNode } from "remix/component";

import { ArrowLeftIcon, ArrowRightIcon, ChevronDownIcon } from "@sdxc/icons";
import { iife } from "@sdxc/iife";
import { fg } from "@sdxc/u/color";
import { cursor, listStyle, raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { focusVisible, hover, when } from "@sdxc/u/state";
import {
	font,
	leading,
	tabularNums,
	text,
	textDecoration,
	tracking,
	weight,
} from "@sdxc/u/typography";
import { HeadingScope, Pagination } from "@sdxc/ui";
import { LinkHost, NewsletterForm, PostEntry, PostStream, SeriesNav, Widget } from "@sdxc/ui/blog";

import type { DemoBlogPost } from "~/app/services/demo-blogs";
import type { FilterItem } from "~/resources/components/filter-items";
import type { DemoBlogContext } from "~/resources/views/demo-blogs";

import { groupByYear } from "~/app/services/demo-blogs";
import { pageWindow } from "~/app/services/page-window";
import { FEED_PAGE, SUBSCRIBE_PAGE } from "~/resources/views/demo-blogs";
import { PostBody } from "~/resources/views/demo-blogs/parts";
import { PAGE_MAX } from "~/resources/views/demo-blogs/plinth/frame";

/** The short code each kind carries in the index's fixed type column. */
export const KIND_CODES: Record<string, string> = {
	articles: "ART",
	tutorials: "TUT",
	notes: "NOTE",
	links: "LINK",
	glossary: "TERM",
};

/** The width from which a page gets wider margins and an index row tightens its padding. */
export const WIDE_QUERY = "(min-width: 48rem)";

/** The width from which the side modules move into a column beside the index. */
export const RAIL_QUERY = "(min-width: 64rem)";

/** The rule between rows, a hairline in the page's border colour. */
const HAIRLINE = "1px solid var(--ui-neutral-border)";

/** The heavy rule over a year or a module, ink on paper and paper on ink. */
export const HEAVY_RULE = "3px solid var(--ui-neutral-fg-emphasis)";

/** A focus ring in the signal colour, offset clear of the element. */
export function focusRing() {
	return focusVisible(raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "2px" }));
}

/** A title link: ink until hovered, then underlined in the signal colour. */
export function titleLink() {
	return [
		fg("neutral.emphasis"),
		textDecoration("none"),
		hover(
			raw({
				textDecoration: "underline",
				textDecorationColor: "var(--ui-brand-fg)",
				textDecorationThickness: "2px",
				textUnderlineOffset: "0.18em",
			}),
		),
		focusRing(),
	];
}

/** A link in running copy, underlined in the signal colour. */
export function inlineLink() {
	return [
		fg("neutral.emphasis"),
		raw({
			textDecorationLine: "underline",
			textDecorationColor: "var(--ui-brand-fg)",
			textDecorationThickness: "2px",
			textUnderlineOffset: "0.18em",
		}),
		hover(fg("brand")),
		focusRing(),
	];
}

/** The small monospace caps used for eyebrows, dates and counts. */
export function monoLabel() {
	return [
		font("mono"),
		raw({ fontSize: "0.75rem", textTransform: "uppercase" }),
		tracking("0.06em"),
		tabularNums(),
	];
}

/** Squares a series box off into Plinth's ink outline on the page's paper, named in the grotesk. */
function seriesBox(titleSize: string) {
	return raw({
		"--ui-series-nav-bg": "transparent",
		"--ui-series-nav-border": "2px solid var(--ui-neutral-fg-emphasis)",
		"--ui-series-nav-radius": "0",
		"--ui-series-nav-title-font-family": "var(--demo-blog-heading-font)",
		"--ui-series-nav-title-font-size": titleSize,
		"--ui-series-nav-title-font-weight": "800",
		"--ui-series-nav-label-font-family": "var(--ui-font-mono)",
		"--ui-series-nav-label-text-transform": "uppercase",
		"--ui-series-nav-label-letter-spacing": "0.06em",
		"--ui-series-nav-number-font-family": "var(--ui-font-mono)",
	});
}

/** Topics as uniform outlined chips, each count in mono beside its name. */
export function topicChips() {
	return raw({
		"--ui-tag-cloud-link-border": "1px solid var(--ui-neutral-border)",
		"--ui-tag-cloud-link-radius": "0",
		"--ui-tag-cloud-link-padding": "0.25rem 0.625rem",
		"--ui-tag-cloud-count-fg": "var(--ui-neutral-fg-muted)",
	});
}

/** A side module's heading: the grotesk in caps under a heavy ink rule. */
function moduleHeading() {
	return raw({
		"--ui-widget-heading-font-family": "var(--demo-blog-heading-font)",
		"--ui-widget-heading-font-size": "0.9375rem",
		"--ui-widget-heading-font-weight": "800",
		"--ui-widget-heading-letter-spacing": "0.04em",
		"--ui-widget-rule-color": "var(--ui-neutral-fg-emphasis)",
	});
}

/** The type filter as one joined bar of square ink boxes, the current one filled in ink. */
export function inkFilters() {
	return raw({
		"--ui-filter-links-gap": "0",
		"--ui-filter-links-link-overlap": "-2px",
		"--ui-filter-links-link-padding": "0.5rem 0.875rem",
		"--ui-filter-links-link-radius": "0",
		"--ui-filter-links-link-border-width": "2px",
		"--ui-filter-links-link-border-style": "solid",
		"--ui-filter-links-link-border-color": "var(--ui-neutral-fg-emphasis)",
		"--ui-filter-links-link-fg": "var(--ui-neutral-fg-emphasis)",
		"--ui-filter-links-link-font-weight": "600",
		"--ui-filter-links-link-hover-bg": "var(--ui-neutral-bg-tint-hover)",
		"--ui-filter-links-link-hover-fg": "var(--ui-neutral-fg-emphasis)",
		"--ui-filter-links-current-bg": "var(--ui-neutral-fg-emphasis)",
		"--ui-filter-links-current-fg": "var(--ui-bg)",
		"--ui-filter-links-link-hover-border-color": "var(--ui-neutral-fg-emphasis)",
		"--ui-filter-links-count-opacity": "0.75",
		"--ui-filter-links-count-font-family": "var(--ui-font-mono)",
		"--ui-filter-links-count-font-size": "0.75rem",
	});
}

/** A post's older and newer links as square ink-outlined boxes. */
export function inkPager() {
	return raw({
		"--ui-pager-link-radius": "0",
		"--ui-pager-link-border-color": "var(--ui-neutral-fg-emphasis)",
		"--ui-pager-link-hover-border-color": "var(--ui-brand-fg)",
		"--ui-pager-caption-fg": "var(--ui-brand-fg)",
	});
}

namespace Container {
	export interface Props {
		children: RemixNode;
		/** The content's widest; the page's when omitted. */
		measure?: string;
		/** Space above and below. @default "2.5rem 5rem" */
		block?: string;
	}
}

/** The centred column every Plinth page sits in, 16px off a phone's edges and 32px off a desk's. */
export function Container(handle: Handle<Container.Props>) {
	return () => (
		<div
			mix={[
				raw({
					inlineSize: "100%",
					maxInlineSize: handle.props.measure ?? PAGE_MAX,
					marginInline: "auto",
					paddingInline: "1rem",
					paddingBlock: handle.props.block ?? "2.5rem 5rem",
					boxSizing: "border-box",
					[`@media ${WIDE_QUERY}`]: { paddingInline: "2rem" },
				}),
			]}
		>
			{handle.props.children}
		</div>
	);
}

namespace Masthead {
	export interface Props {
		/** The monospace line above the title ("Archive", "Topic"). */
		eyebrow: string;
		title: RemixNode;
		lead?: RemixNode;
		/** Anything set under the lead, such as a count or a form. */
		children?: RemixNode;
	}
}

/** A page's title block: a mono eyebrow, a display title and a lead, ruled off below. */
export function Masthead(handle: Handle<Masthead.Props>) {
	return () => {
		let { children, eyebrow, lead, title } = handle.props;
		return (
			<header
				data-slot="plinth-masthead"
				mix={[
					vstack({ gap: 4, align: "stretch" }),
					raw({ paddingBlockEnd: "2rem", marginBlockEnd: "2rem", borderBlockEnd: HEAVY_RULE }),
				]}
			>
				<p mix={[m(0), monoLabel(), fg("brand"), weight("bold")]}>{eyebrow}</p>
				<h1
					mix={[
						m(0),
						raw({ fontSize: "clamp(2.5rem, 1.7rem + 4vw, 5.25rem)", maxInlineSize: "18ch" }),
						leading(0.95),
						fg("neutral.emphasis"),
					]}
				>
					{title}
				</h1>
				{lead === undefined ? null : (
					<p
						mix={[
							m(0),
							raw({
								fontSize: "clamp(1.0625rem, 1rem + 0.4vw, 1.3125rem)",
								maxInlineSize: "40rem",
							}),
							leading("relaxed"),
							fg("neutral"),
						]}
					>
						{lead}
					</p>
				)}
				{children}
			</header>
		);
	};
}

namespace TypeCode {
	export interface Props {
		kind: string;
		/** Where the code links to, the feed narrowed to its kind; plain text when omitted. */
		href?: string;
	}
}

/**
 * A kind's short code in a fixed-width box: filled ink for long reads, outlined for the short
 * kinds, so weight separates them before the label is read.
 */
export function TypeCode(handle: Handle<TypeCode.Props>) {
	return () => {
		let { href, kind } = handle.props;
		let long = kind === "articles" || kind === "tutorials";
		let style = [
			hstack({ align: "center", justify: "center" }),
			monoLabel(),
			weight("bold"),
			raw({
				flex: "none",
				inlineSize: "3.75rem",
				blockSize: "1.375rem",
				boxSizing: "border-box",
				border: "1.5px solid var(--ui-neutral-fg-emphasis)",
				fontSize: "0.6875rem",
				textDecoration: "none",
				backgroundColor: long ? "var(--ui-neutral-fg-emphasis)" : "transparent",
				color: long ? "var(--ui-bg)" : "var(--ui-neutral-fg-emphasis)",
			}),
		];
		let code = KIND_CODES[kind] ?? kind.slice(0, 4).toUpperCase();
		if (href === undefined) {
			return (
				<span data-slot="plinth-type-code" mix={style}>
					{code}
				</span>
			);
		}
		return (
			<a
				href={href}
				data-slot="plinth-type-code"
				mix={[...style, hover(raw({ borderColor: "var(--ui-brand-fg)" })), focusRing()]}
			>
				{code}
			</a>
		);
	};
}

/**
 * The filter links for a list narrowed by kind: "All" first, then every kind the list holds
 * with its count, the one being shown marked current.
 *
 * @param href Builds the address of the same list narrowed to a kind, `null` for everything.
 */
export function kindFilters(
	context: DemoBlogContext,
	current: string | null,
	counts: Array<{ kind: string; count: number }>,
	total: number,
	href: (kind: string | null) => string,
): FilterItem[] {
	return [
		{ label: "All", href: href(null), count: total, current: current === null },
		...counts.map((entry) => ({
			label: context.site.kinds[entry.kind]?.label ?? entry.kind,
			href: href(entry.kind),
			count: entry.count,
			current: entry.kind === current,
		})),
	];
}

namespace IndexEntry {
	export interface Props {
		post: DemoBlogPost;
		context: DemoBlogContext;
		/** `day` when a year heading above already says the year. @default "short" */
		dateStyle?: "day" | "short";
	}
}

/**
 * One post as a row of the index: date, type code, title and meta across one line once the
 * row is wide, the date opening the meta line on a phone. A note opens in place under its title
 * behind a native disclosure.
 */
export function IndexEntry(handle: Handle<IndexEntry.Props>) {
	return () => {
		let { context, dateStyle = "short", post } = handle.props;
		let layout = context.site.kinds[post.kind]?.layout ?? "article";
		return (
			<PostEntry
				layout="row"
				data-kind={post.kind}
				style={{ "--ui-post-entry-gutter": "3.75rem" }}
				mix={[
					raw({
						paddingBlock: "0.875rem",
						paddingInline: "0.5rem",
						[`@media ${WIDE_QUERY}`]: { paddingBlock: "0.75rem" },
					}),
					hover(raw({ backgroundColor: "var(--ui-neutral-bg-tint-hover)" })),
				]}
			>
				<PostEntry.Kind>
					<TypeCode kind={post.kind} />
				</PostEntry.Kind>
				<PostEntry.Title>
					<PostEntry.TitleLink href={context.href(post.path)}>{post.title}</PostEntry.TitleLink>
				</PostEntry.Title>
				<PostEntry.Date
					date={post.date}
					format={
						dateStyle === "day"
							? { month: "short", day: "numeric" }
							: { month: "short", day: "numeric", year: "numeric" }
					}
					mix={[monoLabel()]}
				/>
				{layout === "term" ? (
					<PostEntry.Lead mix={[text("sm"), leading("snug")]}>{post.description}</PostEntry.Lead>
				) : null}
				<PostEntry.Meta mix={[monoLabel()]}>
					<EntryMeta post={post} context={context} />
				</PostEntry.Meta>
				{layout === "note" ? <NoteDisclosure post={post} /> : null}
			</PostEntry>
		);
	};
}

/** What a row's meta says for its kind: series part and minutes, a link's host, a term's label. */
function EntryMeta(handle: Handle<IndexEntry.Props>) {
	return () => {
		let { context, post } = handle.props;
		let layout = context.site.kinds[post.kind]?.layout ?? "article";
		if (layout === "bookmark" && post.url !== undefined) {
			return <LinkHost href={post.url} mix={[monoLabel(), fg("brand")]} />;
		}
		if (layout === "term") return <span>Definition</span>;
		return (
			<>
				{post.series !== undefined && post.part !== undefined ? (
					<span mix={[fg("brand")]}>
						Part {post.part}/{context.posts.filter((other) => other.series === post.series).length}
					</span>
				) : null}
				<span>{post.minutes} min</span>
			</>
		);
	};
}

namespace NoteDisclosure {
	export interface Props {
		post: DemoBlogPost;
	}
}

/** A note's body behind a native disclosure under its title, so it reads in the index script-off. */
function NoteDisclosure(handle: Handle<NoteDisclosure.Props>) {
	return () => {
		let { post } = handle.props;
		return (
			<details
				data-slot="plinth-note"
				mix={[when("&[open] [data-chevron]", raw({ rotate: "180deg" }))]}
			>
				<summary
					mix={[
						hstack({ gap: 1, align: "center" }),
						raw({ inlineSize: "fit-content" }),
						listStyle("none"),
						cursor("pointer"),
						when("&::-webkit-details-marker", raw({ display: "none" })),
						monoLabel(),
						weight("bold"),
						fg("brand"),
						hover(textDecoration("underline")),
						focusRing(),
					]}
				>
					Read the note
					<ChevronDownIcon
						size={14}
						aria-hidden="true"
						data-chevron=""
						mix={[raw({ transition: "rotate 150ms" })]}
					/>
				</summary>
				<PostEntry.Body mix={[raw({ paddingBlock: "0.75rem 0.5rem", maxInlineSize: "46rem" })]}>
					{post.body === null ? (
						<p mix={[m(0)]}>{post.description}</p>
					) : (
						<PostBody document={post.body} preset="docs" />
					)}
				</PostEntry.Body>
			</details>
		);
	};
}

namespace IndexList {
	export interface Props {
		posts: DemoBlogPost[];
		context: DemoBlogContext;
		/**
		 * Rules the list under a heading per year with its count; off for a short list such as
		 * related posts.
		 * @default true
		 */
		years?: boolean;
		/**
		 * The level of the list's first headings: the years', or the titles' without years.
		 * @default 2
		 */
		level?: HeadingLevel;
	}
}

/** Posts as the index: rows in date order, ruled by year so a row needs only its day and month. */
export function IndexList(handle: Handle<IndexList.Props>) {
	return () => {
		let { context, level = 2, posts, years = true } = handle.props;
		return (
			<HeadingScope level={level}>
				<PostStream
					data-slot="plinth-index"
					mix={[
						raw({
							"--ui-post-stream-gap": "0px",
							"--ui-post-stream-entries-padding": "0px",
							"--ui-post-stream-heading-font-family": "var(--demo-blog-heading-font)",
							"--ui-post-stream-heading-font-size": "1.75rem",
							"--ui-post-stream-heading-font-weight": "800",
							"--ui-post-stream-heading-letter-spacing": "-0.02em",
							"--ui-post-stream-heading-text-transform": "none",
							"--ui-post-stream-heading-fg": "var(--ui-neutral-fg-emphasis)",
							"--ui-post-stream-heading-border-color": "transparent",
						}),
						years ? null : raw({ borderBlock: HAIRLINE }),
					]}
				>
					{years
						? groupByYear(posts).map((group) => (
								<PostStream.Section
									key={group.year}
									id={`year-${group.year}`}
									mix={[raw({ borderBlockEnd: HAIRLINE })]}
								>
									<PostStream.Heading mix={[raw({ borderBlockStart: HEAVY_RULE })]}>
										<YearHeading year={group.year} count={group.posts.length} />
									</PostStream.Heading>
									{group.posts.map((post) => (
										<IndexEntry key={post.path} post={post} context={context} dateStyle="day" />
									))}
								</PostStream.Section>
							))
						: posts.map((post) => <IndexEntry key={post.path} post={post} context={context} />)}
				</PostStream>
			</HeadingScope>
		);
	};
}

namespace YearHeading {
	export interface Props {
		year: string;
		count: number;
	}
}

/** A year with its entry count in mono caps at the far end of the heading. */
function YearHeading(handle: Handle<YearHeading.Props>) {
	return () => {
		let { count, year } = handle.props;
		return (
			<span mix={[hstack({ gap: 3, align: "baseline", justify: "between" }), leading(1)]}>
				<span>{year}</span>
				<span mix={[monoLabel(), fg("neutral.muted"), weight("normal")]}>
					{count} {count === 1 ? "entry" : "entries"}
				</span>
			</span>
		);
	};
}

namespace IndexPager {
	export interface Props {
		page: number;
		pageCount: number;
		pageHref: (page: number) => string;
	}
}

/** Numbered pages with Newer and Older either side, nothing at all for a single page. */
export function IndexPager(handle: Handle<IndexPager.Props>) {
	return () => {
		let { page, pageCount, pageHref } = handle.props;
		if (pageCount <= 1) return null;
		return (
			<Pagination
				aria-label="Index pages"
				data-slot="plinth-pager"
				mix={[raw({ paddingBlock: "2rem 0" })]}
			>
				<Pagination.List>
					{page > 1 ? (
						<Pagination.Item>
							<Pagination.Link href={pageHref(page - 1)} rel="prev" aria-label="Newer entries">
								<ArrowLeftIcon size={16} aria-hidden="true" />
							</Pagination.Link>
						</Pagination.Item>
					) : null}
					{pageWindow(page, pageCount).map((item) =>
						item.kind === "gap" ? (
							<Pagination.Item key={`gap-${item.after}`}>
								<Pagination.Link aria-disabled="true">…</Pagination.Link>
							</Pagination.Item>
						) : (
							<Pagination.Item key={item.page}>
								<Pagination.Link
									href={pageHref(item.page)}
									aria-current={item.page === page ? "page" : undefined}
								>
									{item.page}
								</Pagination.Link>
							</Pagination.Item>
						),
					)}
					{page < pageCount ? (
						<Pagination.Item>
							<Pagination.Link href={pageHref(page + 1)} rel="next" aria-label="Older entries">
								<ArrowRightIcon size={16} aria-hidden="true" />
							</Pagination.Link>
						</Pagination.Item>
					) : null}
				</Pagination.List>
			</Pagination>
		);
	};
}

namespace RailList {
	export interface Props {
		posts: DemoBlogPost[];
		context: DemoBlogContext;
	}
}

/** A side module's list of posts, each title led by its kind's code in the signal colour. */
export function RailList(handle: Handle<RailList.Props>) {
	return () => {
		let { context, posts } = handle.props;
		return (
			<ol mix={[m(0), p(0), listStyle("none"), vstack({ gap: 0, align: "stretch" })]}>
				{posts.map((post) => (
					<li
						key={post.path}
						mix={[
							raw({
								display: "grid",
								gridTemplateColumns: "2.5rem minmax(0, 1fr)",
								gap: "0.5rem",
								paddingBlock: "0.625rem",
								borderBlockEnd: HAIRLINE,
							}),
						]}
					>
						<span
							mix={[monoLabel(), fg("brand"), weight("bold"), raw({ paddingBlockStart: "0.2rem" })]}
						>
							{KIND_CODES[post.kind] ?? ""}
						</span>
						<a
							href={context.href(post.path)}
							mix={[titleLink(), weight("medium"), leading("snug")]}
						>
							{post.title}
						</a>
					</li>
				))}
			</ol>
		);
	};
}

namespace SubscribeBlock {
	export interface Props {
		context: DemoBlogContext;
	}
}

/** The newsletter in an outlined block, the one sign-up a page offers, at its end. */
export function SubscribeBlock(handle: Handle<SubscribeBlock.Props>) {
	return () => {
		let { context } = handle.props;
		return (
			<section
				aria-labelledby="plinth-subscribe"
				data-slot="plinth-subscribe-block"
				mix={[
					vstack({ gap: 4, align: "stretch" }),
					raw({ marginBlockStart: "3rem", padding: "1.5rem", border: HEAVY_RULE }),
				]}
			>
				<h2 id="plinth-subscribe" mix={[m(0), raw({ fontSize: "1.5rem" }), fg("neutral.emphasis")]}>
					Every other Sunday, in your inbox
				</h2>
				<p mix={[m(0), fg("neutral")]}>
					Everything published since the last letter, with a line on why it matters. Or follow the{" "}
					<a href={context.href(FEED_PAGE)} mix={[inlineLink()]}>
						RSS feed
					</a>
					.
				</p>
				<PlinthNewsletter context={context} />
			</section>
		);
	};
}

namespace PlinthNewsletter {
	export interface Props {
		context: DemoBlogContext;
	}
}

/** The newsletter sign-up, an email field beside its button, posting to the blog's sign-up. */
export function PlinthNewsletter(handle: Handle<PlinthNewsletter.Props>) {
	return () => (
		<NewsletterForm action={handle.props.context.href(SUBSCRIBE_PAGE)}>
			<NewsletterForm.Field>
				<NewsletterForm.Label>Email address</NewsletterForm.Label>
				<NewsletterForm.Input />
			</NewsletterForm.Field>
			<NewsletterForm.Submit>Subscribe</NewsletterForm.Submit>
		</NewsletterForm>
	);
}

namespace Module {
	export interface Props {
		title: string;
		children: RemixNode;
	}
}

/** A side module: a heavy ink rule over a caps grotesk title, then its list. */
export function Module(handle: Handle<Module.Props>) {
	return () => (
		<Widget mix={[moduleHeading()]}>
			<Widget.Heading>{handle.props.title}</Widget.Heading>
			{handle.props.children}
		</Widget>
	);
}

namespace SeriesBox {
	export interface Props {
		name: string;
		/** Every part of the series, in reading order. */
		parts: DemoBlogPost[];
		context: DemoBlogContext;
		/**
		 * The post being read: marks its part, says where it falls and leads on to the next one.
		 * Without it the box lists the series under its length, as the index's rail does.
		 */
		current?: string;
	}
}

/** A series as Plinth's ink-outlined box: an eyebrow in mono caps, the name, its numbered parts. */
export function SeriesBox(handle: Handle<SeriesBox.Props>) {
	return () => {
		let { context, current, name, parts } = handle.props;
		let index = parts.findIndex((part) => part.path === current);
		let next = index === -1 ? undefined : parts[index + 1];
		return (
			<SeriesNav
				current={index === -1 ? undefined : index + 1}
				total={parts.length}
				mix={
					current === undefined
						? [
								seriesBox("1.375rem"),
								p(4),
								raw({ "--ui-series-nav-label-fg": "var(--ui-neutral-fg-muted)" }),
							]
						: [seriesBox("1.5rem"), p(5)]
				}
			>
				<SeriesNav.Header>
					<SeriesNav.Label>
						{current === undefined ? (
							`${parts.length} parts`
						) : (
							<>
								Series · <SeriesNav.Progress />
							</>
						)}
					</SeriesNav.Label>
					<SeriesNav.Title>{name}</SeriesNav.Title>
				</SeriesNav.Header>
				<SeriesNav.Parts>
					{parts.map((part) => (
						<SeriesNav.Part
							key={part.path}
							href={context.href(part.path)}
							current={part.path === current}
						>
							{part.title}
						</SeriesNav.Part>
					))}
				</SeriesNav.Parts>
				{iife(() => {
					if (current === undefined) return null;
					if (next === undefined) return <SeriesNav.Last>This is the last part.</SeriesNav.Last>;
					return (
						<SeriesNav.Next href={context.href(next.path)}>
							Next: part {index + 2} <span aria-hidden="true">→</span>
						</SeriesNav.Next>
					);
				})}
			</SeriesNav>
		);
	};
}
