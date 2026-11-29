/**
 * Low Tide's logbook parts: one entry shape per kind of post, the month sections a stream is
 * ruled into, and the filter and tag links built from a post's fields. A stream reads as a log
 * because every entry keeps its kind in a margin column and its date in the meta line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { m, p } from "@sdxc/u/size";
import { focusVisible, hover } from "@sdxc/u/state";
import { font, leading, textDecoration, weight } from "@sdxc/u/typography";
import { HeadingScope } from "@sdxc/ui";
import { LinkHost } from "@sdxc/ui/blog/link-host";
import { NewsletterForm } from "@sdxc/ui/blog/newsletter-form";
import { PostEntry } from "@sdxc/ui/blog/post-entry";
import { PostStream } from "@sdxc/ui/blog/post-stream";
import { TagList } from "@sdxc/ui/blog/tag-list";

import type { DemoBlogPost } from "~/app/services/demo-blogs";
import type { FilterItem } from "~/resources/components/filter-items";
import type { DemoBlogContext } from "~/resources/views/demo-blogs";

import { PostBody } from "~/resources/views/demo-blogs/parts";

/** The column a stream reads in: wide enough for a code line, narrow enough for prose. */
export const STREAM_MEASURE = "46rem";

/** The width from which a column grows by the margin column an entry's kind sits in. */
const GUTTER_QUERY = "(min-width: 52rem)";

/** The margin column holding each entry's kind, matching the entry's own gutter. */
const GUTTER = "6.5rem";

/** A post's kind as a margin label reads it: short, upper case, monospace. */
export function kindLabel(context: DemoBlogContext, post: DemoBlogPost): string {
	return context.site.kinds[post.kind]?.singular ?? post.kind;
}

/** The small monospace label set above a page's title. */
export function labelStyle() {
	return [
		m(0),
		font("mono"),
		raw({ fontSize: "0.6875rem", letterSpacing: "0.08em", textTransform: "uppercase" }),
		fg("brand"),
		weight("medium"),
	];
}

/** A link inside running copy: inherits the colour, underlined thinly, brand on hover. */
export function quietLink() {
	return [
		fg("inherit"),
		raw({
			textDecorationThickness: "1px",
			textUnderlineOffset: "0.2em",
			textDecorationColor: "var(--ui-neutral-border-strong)",
		}),
		hover([fg("brand"), raw({ textDecorationColor: "currentColor" })]),
		focusVisible(raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "2px" })),
	];
}

/** A title link: no underline until hovered, so a column of titles reads as type. */
export function titleLink() {
	return [
		fg("neutral.emphasis"),
		textDecoration("none"),
		hover([fg("brand"), textDecoration("underline")]),
		focusVisible(raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "2px" })),
	];
}

/** The serif face the blog's headings use, for a title that is not a heading element. */
export function headingFont() {
	return raw({ fontFamily: "var(--demo-blog-heading-font, inherit)", fontWeight: 600 });
}

namespace Tags {
	export interface Props {
		tags: string[];
		context: DemoBlogContext;
	}
}

/** A post's tags as `#tag` links to each tag's page; nothing for a post without tags. */
export function Tags(handle: Handle<Tags.Props>) {
	return () => {
		let { context, tags } = handle.props;
		if (tags.length === 0) return null;
		return (
			<TagList aria-label="Tags">
				{tags.map((tag) => (
					<TagList.Tag key={tag} href={context.href(`tags/${tag}`)}>
						{tag}
					</TagList.Tag>
				))}
			</TagList>
		);
	};
}

/**
 * The type filter's links: everything first, then each kind the list holds with its count,
 * the one being shown marked current.
 *
 * @param current The kind the list is narrowed to, `null` for everything.
 * @param counts How many posts each kind holds in the list being filtered.
 * @param href Builds the address of the same list narrowed to a kind, `null` for everything.
 */
export function filterItems(
	context: DemoBlogContext,
	current: string | null,
	counts: Array<{ kind: string; count: number }>,
	total: number,
	href: (kind: string | null) => string,
): FilterItem[] {
	return [
		{
			label: "Everything",
			href: href(null),
			count: total,
			current: current === null,
			mix: currentWeight(current === null),
		},
		...counts.map((entry) => ({
			label: context.site.kinds[entry.kind]?.label ?? entry.kind,
			href: href(entry.kind),
			count: entry.count,
			current: entry.kind === current,
			mix: currentWeight(entry.kind === current),
		})),
	];
}

/** Sets the current filter's label bold, the way the outlined pill marks it. */
function currentWeight(current: boolean) {
	return current ? [raw({ "--ui-filter-links-link-font-weight": "600" })] : [];
}

/**
 * The type filter pulled out to the screen's edge, so its row scrolls under the gutter, with
 * the current kind outlined and bold rather than filled.
 */
export function filterStyle() {
	return raw({
		marginInline: "-1rem",
		paddingInline: "1rem",
		"--ui-filter-links-gap": "0.25rem",
		"--ui-filter-links-link-padding": "0.375rem 0.75rem",
		"--ui-filter-links-link-border-width": "1px",
		"--ui-filter-links-link-border-style": "solid",
		"--ui-filter-links-link-border-color": "transparent",
		"--ui-filter-links-link-font-weight": "400",
		"--ui-filter-links-current-bg": "transparent",
		"--ui-filter-links-current-fg": "var(--ui-neutral-fg-emphasis)",
		"--ui-filter-links-current-border-color": "var(--ui-neutral-border-strong)",
		"--ui-filter-links-count-font-family": "var(--ui-font-mono)",
		"--ui-filter-links-count-font-size": "0.75rem",
		"--ui-filter-links-count-fg": "var(--ui-neutral-fg-muted)",
		"--ui-filter-links-count-opacity": "1",
	});
}

/** A row's or a feature's kind label in the log's small monospace, as the margin reads it. */
export function entryStyle() {
	return raw({
		"--ui-post-entry-kind-font-family": "var(--ui-font-mono)",
		"--ui-post-entry-kind-font-size": "0.6875rem",
		"--ui-post-entry-kind-font-weight": "500",
		"--ui-post-entry-kind-letter-spacing": "0.08em",
		"--ui-post-entry-title-font-family": "var(--demo-blog-heading-font, inherit)",
	});
}

/** The date a row's meta line opens with, as in "Nov 12, 2026". */
export const ROW_DATE_FORMAT: Intl.DateTimeFormatOptions = {
	year: "numeric",
	month: "short",
	day: "numeric",
};

/** The entry's title size per kind: a note's and a link's sit smaller than an article's. */
const TITLE_SIZE: Record<string, string> = {
	note: "1.0625rem",
	bookmark: "1.1875rem",
};

namespace StreamRow {
	export interface Props {
		post: DemoBlogPost;
		context: DemoBlogContext;
	}
}

/**
 * One post in a stream, in the shape its kind takes: an article by its title and lead, a note
 * in full, a link by where it goes and why, a glossary term as a definition card.
 */
export function StreamRow(handle: Handle<StreamRow.Props>) {
	return () => {
		let { context, post } = handle.props;
		let layout = context.site.kinds[post.kind]?.layout ?? "article";
		let href = context.href(post.path);
		let titleSize = TITLE_SIZE[layout];

		return (
			<PostEntry
				layout="margin"
				data-kind={post.kind}
				style={titleSize === undefined ? undefined : { "--ui-post-entry-title-size": titleSize }}
				mix={[entryStyle()]}
			>
				<PostEntry.Kind>
					<PostEntry.KindLink href={`${context.href()}?type=${post.kind}`}>
						{kindLabel(context, post)}
					</PostEntry.KindLink>
				</PostEntry.Kind>
				<RowBody post={post} context={context} href={href} />
			</PostEntry>
		);
	};
}

namespace Row {
	export interface Props extends StreamRow.Props {
		/** The post's own page. */
		href: string;
	}
}

/** The entry's parts in the shape its kind's layout names. */
function RowBody(handle: Handle<Row.Props>) {
	return () => {
		let { context, href, post } = handle.props;
		let layout = context.site.kinds[post.kind]?.layout ?? "article";
		if (layout === "note") {
			return (
				<>
					<PostEntry.Title>
						<PostEntry.TitleLink href={href}>{post.title}</PostEntry.TitleLink>
					</PostEntry.Title>
					<PostEntry.Body>
						{post.body === null ? (
							<p mix={[m(0)]}>{post.description}</p>
						) : (
							<PostBody document={post.body} preset="docs" size="1rem" />
						)}
					</PostEntry.Body>
					<RowMeta post={post} context={context} />
				</>
			);
		}
		if (layout === "bookmark") {
			let url = post.url ?? href;
			return (
				<>
					<PostEntry.Title>
						<PostEntry.TitleLink href={url} rel="noreferrer">
							{post.title}
						</PostEntry.TitleLink>{" "}
						<LinkHost href={url} variant="chip" />
					</PostEntry.Title>
					<PostEntry.Lead>{post.description}</PostEntry.Lead>
					<RowMeta post={post} context={context}>
						<a href={href} mix={[quietLink()]}>
							Why I saved it
						</a>
					</RowMeta>
				</>
			);
		}
		if (layout === "term") {
			return (
				<>
					<TermCard post={post} href={href} />
					<RowMeta post={post} context={context} />
				</>
			);
		}
		return (
			<>
				<PostEntry.Title>
					<PostEntry.TitleLink href={href}>{post.title}</PostEntry.TitleLink>
				</PostEntry.Title>
				<PostEntry.Lead>{post.description}</PostEntry.Lead>
				<RowMeta post={post} context={context}>
					<span>{post.minutes} min read</span>
					{post.series !== undefined && post.part !== undefined ? (
						<span>
							Part {post.part} of {post.series}
						</span>
					) : null}
				</RowMeta>
			</>
		);
	};
}

namespace TermCard {
	export interface Props {
		post: DemoBlogPost;
		href: string;
	}
}

/** A glossary term as a small card: the word and its definition, the entry one click away. */
function TermCard(handle: Handle<TermCard.Props>) {
	return () => {
		let { href, post } = handle.props;
		return (
			<a
				href={href}
				data-slot="term-card"
				mix={[
					vstack({ gap: 1, align: "stretch" }),
					p(4),
					raw({
						borderRadius: "var(--ui-radius-lg)",
						border: "1px solid var(--ui-neutral-border)",
						backgroundColor: "var(--ui-neutral-bg-tint)",
						textDecoration: "none",
						maxInlineSize: "34rem",
					}),
					fg("neutral"),
					hover(raw({ borderColor: "var(--ui-brand-border-strong)" })),
					focusVisible(raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "2px" })),
				]}
			>
				<span mix={[headingFont(), fg("neutral.emphasis"), raw({ fontSize: "1.125rem" })]}>
					{post.title}
				</span>
				<span mix={[leading("relaxed")]}>{post.description}</span>
			</a>
		);
	};
}

namespace RowMeta {
	export interface Props extends StreamRow.Props {
		children?: RemixNode;
	}
}

/** The line under an entry: its date linking to its page, whatever the entry adds, its tags. */
function RowMeta(handle: Handle<RowMeta.Props>) {
	return () => {
		let { children, context, post } = handle.props;
		return (
			<PostEntry.Meta>
				<a
					href={context.href(post.path)}
					mix={[fg("inherit"), textDecoration("none"), hover(fg("neutral.emphasis"))]}
				>
					<PostEntry.Date date={post.date} format={ROW_DATE_FORMAT} />
				</a>
				{children}
				<Tags tags={post.tags} context={context} />
			</PostEntry.Meta>
		);
	};
}

namespace Stream {
	export interface Props {
		posts: DemoBlogPost[];
		context: DemoBlogContext;
		/**
		 * Rules the stream under a sticky heading per month, as a log reads; off for a short
		 * list such as search results or related posts, whose titles sit under the page's h2.
		 * @default true
		 */
		months?: boolean;
	}
}

/** A list of posts in date order, ruled by month so a reader always knows when they are. */
export function Stream(handle: Handle<Stream.Props>) {
	return () => {
		let { context, months = true, posts } = handle.props;
		if (!months) {
			return (
				<HeadingScope level={3}>
					<PostStream>
						{posts.map((post) => (
							<StreamRow key={post.path} post={post} context={context} />
						))}
					</PostStream>
				</HeadingScope>
			);
		}
		let groups: Array<{ month: string; posts: DemoBlogPost[] }> = [];
		for (let post of posts) {
			let month = post.date.slice(0, 7);
			let group = groups.at(-1);
			if (group?.month === month) group.posts.push(post);
			else groups.push({ month, posts: [post] });
		}
		return (
			<HeadingScope level={2}>
				<PostStream
					mix={[
						raw({
							"--ui-post-stream-heading-font-family": "var(--ui-font-sans)",
							"--ui-post-stream-heading-letter-spacing": "0.1em",
						}),
					]}
				>
					{groups.map((group) => (
						<PostStream.Section key={group.month} id={`month-${group.month}`}>
							<PostStream.Heading>{monthLabel(group.month)}</PostStream.Heading>
							{group.posts.map((post) => (
								<StreamRow key={post.path} post={post} context={context} />
							))}
						</PostStream.Section>
					))}
				</PostStream>
			</HeadingScope>
		);
	};
}

/** `2026-11` as "November 2026". */
function monthLabel(month: string): string {
	return new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", {
		month: "long",
		year: "numeric",
		timeZone: "UTC",
	});
}

namespace Portrait {
	export interface Props {
		initials: string;
		/** The square's side, in rem. @default 2.5 */
		size?: number;
	}
}

/** The author's initials on the brand tint, standing in for a photo the demo does not have. */
export function Portrait(handle: Handle<Portrait.Props>) {
	return () => {
		let size = handle.props.size ?? 2.5;
		return (
			<span
				aria-hidden="true"
				mix={[
					hstack({ align: "center", justify: "center" }),
					raw({
						inlineSize: `${size}rem`,
						blockSize: `${size}rem`,
						flexShrink: 0,
						borderRadius: "50%",
						backgroundColor: "var(--ui-brand-bg-tint)",
						border: "1px solid var(--ui-brand-border)",
						fontFamily: "var(--demo-blog-heading-font)",
						fontSize: `${size * 0.38}rem`,
					}),
					fg("brand"),
					weight("semibold"),
				]}
			>
				{handle.props.initials}
			</span>
		);
	};
}

namespace Column {
	export interface Props {
		children: RemixNode;
		/** The column's widest; the stream's measure when omitted. */
		measure?: string;
	}
}

/**
 * The centred column every Low Tide page reads in, padded off the screen's edges; from the
 * gutter width it grows by the margin column, so an entry's text keeps the stream's measure.
 */
export function Column(handle: Handle<Column.Props>) {
	return () => (
		<div
			mix={[
				vstack({ gap: 0, align: "stretch" }),
				raw({
					inlineSize: "100%",
					maxInlineSize: `calc(${handle.props.measure ?? STREAM_MEASURE} + 2rem)`,
					marginInline: "auto",
					paddingInline: "1rem",
					paddingBlock: "2rem 4rem",
				}),
				media(
					GUTTER_QUERY,
					raw({
						maxInlineSize: `calc(${handle.props.measure ?? STREAM_MEASURE} + ${GUTTER} + 1.5rem + 2rem)`,
					}),
				),
			]}
		>
			{handle.props.children}
		</div>
	);
}

namespace SignUp {
	export interface Props {
		/** The blog's sign-up address, which the form posts to. */
		action: string;
		/** The field's label. @default "Email address" */
		children?: RemixNode;
	}
}

/** The monthly letter's sign-up: one email field and a Subscribe button, posted to the blog. */
export function SignUp(handle: Handle<SignUp.Props>) {
	return () => (
		<NewsletterForm action={handle.props.action}>
			<NewsletterForm.Field>
				<NewsletterForm.Label>{handle.props.children ?? "Email address"}</NewsletterForm.Label>
				<NewsletterForm.Input />
			</NewsletterForm.Field>
			<NewsletterForm.Submit>Subscribe</NewsletterForm.Submit>
		</NewsletterForm>
	);
}
