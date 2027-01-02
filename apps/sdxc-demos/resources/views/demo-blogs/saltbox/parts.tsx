/**
 * The pieces Saltbox's pages share: a post as the classic loop draws it (title, "Posted on"
 * meta line, excerpt, "Continue reading" and tags), shaped per kind, plus the search form
 * and the archive-style page header.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { ArrowUpRightIcon, PinIcon, TagIcon } from "@sdxc/icons";
import { iife } from "@sdxc/iife";
import { visuallyHidden } from "@sdxc/u/a11y";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { focusVisible, hover } from "@sdxc/u/state";
import { balance, leading, pretty, text, tracking, weight } from "@sdxc/u/typography";
import { Badge, Button, HeadingScope, SearchField } from "@sdxc/ui";
import { LinkHost, linkHost, PostEntry, TagList } from "@sdxc/ui/blog";

import type { DemoBlogPost } from "~/app/services/demo-blogs";
import type { DemoBlogContext, DemoBlogLayout } from "~/resources/views/demo-blogs";

import { ABOUT_PAGE, SEARCH_PAGE, TAGS_PAGE } from "~/resources/views/demo-blogs";
import { PostBody, PostDate } from "~/resources/views/demo-blogs/parts";
import { columnOf, countComments, readsOf } from "~/resources/views/demo-blogs/saltbox/community";

/**
 * The layout a post's kind draws it with.
 *
 * @returns The kind's layout, `article` for a kind that names none.
 */
export function layoutOf(context: DemoBlogContext, post: DemoBlogPost): DemoBlogLayout {
	return context.site.kinds[post.kind]?.layout ?? "article";
}

/**
 * One post of a kind as its label reads ("Tutorial").
 *
 * @returns The kind's singular, or its key for a kind the blog does not describe.
 */
export function kindLabel(context: DemoBlogContext, post: DemoBlogPost): string {
	return context.site.kinds[post.kind]?.singular ?? post.kind;
}

/**
 * The line over a post's title: its kind, and the column it runs in when it is an issue of
 * one, since the title already carries the issue's number.
 *
 * @example eyebrowText(context, fridayLinks) // "Note · Column, every other Friday"
 */
export function eyebrowText(context: DemoBlogContext, post: DemoBlogPost): string {
	let kind = kindLabel(context, post);
	return columnOf(post) === null ? kind : `${kind} · Column, every other Friday`;
}

/** A text link in the blog's colours: brand, underlined on hover, ringed on focus. */
export function textLink() {
	return [
		fg("brand"),
		raw({ textDecoration: "none", textUnderlineOffset: "0.2em" }),
		hover(raw({ textDecoration: "underline" })),
		focusVisible(raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "2px" })),
	];
}

/** The small uppercase sans line that labels a post's kind or a widget. */
export function eyebrow() {
	return [
		m(0),
		text("xs"),
		weight("bold"),
		tracking("wider"),
		raw({ textTransform: "uppercase", fontFamily: "var(--demo-blog-heading-font)" }),
	];
}

/** The blog's interface sans at its heading weight, for a kit part's kind label or title. */
export function sansFace() {
	return [weight("bold"), raw({ fontFamily: "var(--demo-blog-heading-font)" })];
}

/** A post's lead set in the reading serif, the size the loop's excerpts read at. */
function excerptFace() {
	return [
		fg("neutral.emphasis"),
		raw({
			fontFamily: "var(--demo-blog-reading-font)",
			fontSize: "1.125rem",
			lineHeight: 1.65,
		}),
	];
}

/**
 * Saltbox's filter pills through the kit's properties: squared, outlined on hover, the
 * current one filled in brand red.
 */
export function filterLook() {
	return raw({
		"--ui-filter-links-gap": "0.25rem",
		"--ui-filter-links-link-padding": "0.3rem 0.65rem",
		"--ui-filter-links-link-radius": "var(--ui-radius-md)",
		"--ui-filter-links-link-border-width": "1px",
		"--ui-filter-links-link-border-color": "transparent",
		"--ui-filter-links-link-font-family": "var(--ui-font-sans)",
		"--ui-filter-links-link-font-weight": "400",
		"--ui-filter-links-link-hover-bg": "transparent",
		"--ui-filter-links-link-hover-fg": "var(--ui-brand-fg)",
		"--ui-filter-links-link-hover-border-color": "var(--ui-neutral-border)",
		"--ui-filter-links-current-bg": "var(--ui-brand-bg-solid)",
		"--ui-filter-links-current-fg": "var(--ui-brand-fg-on-solid)",
	});
}

namespace FilterLabel {
	export interface Props {
		label: string;
		count: number;
	}
}

/** A filter's label with its count in parentheses, the way classic category lists print it. */
export function FilterLabel(handle: Handle<FilterLabel.Props>) {
	return () => (
		<>
			{handle.props.label}{" "}
			<span mix={[raw({ opacity: 0.75, fontVariantNumeric: "tabular-nums" })]}>
				({handle.props.count})
			</span>
		</>
	);
}

namespace PostProps {
	export interface Props {
		post: DemoBlogPost;
		context: DemoBlogContext;
	}
}

namespace EntryMeta {
	export interface Props extends PostProps.Props {
		/** Adds the reading time after the kind, for posts long enough to plan around. */
		minutes?: boolean;
	}
}

/**
 * "Posted on <date> by <author> in <Type>", each part linking where a reader expects, then
 * how often the post was read and how many comments it has, which link to the thread.
 */
export function EntryMeta(handle: Handle<EntryMeta.Props>) {
	return () => {
		let { context, minutes, post } = handle.props;
		let label = context.site.kinds[post.kind]?.label ?? post.kind;
		return (
			<PostEntry.Meta mix={[raw({ fontFamily: "var(--ui-font-sans)" })]}>
				<span>
					Posted on{" "}
					<a href={context.href(post.path)} mix={[textLink()]}>
						<PostDate date={post.date} style="long" />
					</a>{" "}
					by{" "}
					<a href={context.href(ABOUT_PAGE)} mix={[textLink()]}>
						{context.site.author.name}
					</a>{" "}
					in{" "}
					<a href={`${context.href()}?type=${post.kind}`} mix={[textLink()]}>
						{label}
					</a>
				</span>
				{minutes ? <span>{post.minutes} min read</span> : null}
				<span>{readsOf(post).toLocaleString("en-US")} reads</span>
				<a href={`${context.href(post.path)}#comments`} mix={[textLink()]}>
					{commentCount(countComments(post))}
				</a>
				{post.updated ? (
					<span>
						Updated <PostDate date={post.updated} style="long" />
					</span>
				) : null}
			</PostEntry.Meta>
		);
	};
}

/**
 * A comment count as the meta line reads it, inviting the first comment on a post with none.
 *
 * @example commentCount(1) // "1 comment"
 */
function commentCount(count: number): string {
	if (count === 0) return "Leave a comment";
	return `${count} ${count === 1 ? "comment" : "comments"}`;
}

namespace TagLinks {
	export interface Props {
		tags: string[];
		context: DemoBlogContext;
	}
}

/** "Tagged" and each of a post's tags, linking to the tag's page. */
export function TagLinks(handle: Handle<TagLinks.Props>) {
	return () => {
		let { context, tags } = handle.props;
		if (tags.length === 0) return null;
		return (
			<div
				data-slot="entry-tags"
				mix={[
					hstack({ gap: 2, align: "center" }),
					raw({ flexWrap: "wrap", fontFamily: "var(--ui-font-sans)" }),
					text("sm"),
					fg("neutral.muted"),
				]}
			>
				<TagIcon size={14} aria-hidden="true" />
				<span>Tagged</span>
				<TagList
					prefix=""
					mix={[
						raw({
							"--ui-tag-list-gap": "0",
							"--ui-tag-list-separator": '",\\00a0"',
							"--ui-tag-list-link-fg": "var(--ui-brand-fg)",
							"--ui-tag-list-link-hover-fg": "var(--ui-brand-fg)",
						}),
					]}
				>
					{tags.map((tag) => (
						<TagList.Tag key={tag} href={context.href(`${TAGS_PAGE}/${encodeURIComponent(tag)}`)}>
							{tag}
						</TagList.Tag>
					))}
				</TagList>
			</div>
		);
	};
}

namespace ReadMore {
	export interface Props {
		href: string;
		/** The visible prompt, before the arrow. */
		label: string;
		/** The post's title, read after the prompt by assistive technology. */
		title: string;
	}
}

/** "Continue reading →", naming the post to a screen reader so every link is distinct. */
export function ReadMore(handle: Handle<ReadMore.Props>) {
	return () => {
		let { href, label, title } = handle.props;
		return (
			<a
				href={href}
				mix={[
					textLink(),
					weight("semibold"),
					raw({ fontFamily: "var(--ui-font-sans)", fontSize: "0.9375rem" }),
				]}
			>
				{label}
				<span mix={[visuallyHidden()]}>: {title}</span> <span aria-hidden="true">→</span>
			</a>
		);
	};
}

namespace Entry {
	export interface Props extends PostProps.Props {
		/** Draws the post as the home's featured post: tinted, pinned and a size larger. */
		featured?: boolean;
	}
}

/**
 * One post as the loop draws it. Articles and tutorials show their excerpt and "Continue
 * reading"; a note shows in full; a link names where it goes; a term reads as a definition.
 * Its title takes the ambient heading level, so a list sets it with a `HeadingScope`.
 */
export function Entry(handle: Handle<Entry.Props>) {
	return () => {
		let { context, featured = false, post } = handle.props;
		let layout = layoutOf(context, post);
		let bookmark = layout === "bookmark" && Boolean(post.url);
		let titleSize = iife(() => {
			if (layout === "note") return "1.3125rem";
			if (featured) return "clamp(1.75rem, 1.3rem + 1.6vw, 2.25rem)";
			return "clamp(1.4375rem, 1.2rem + 0.9vw, 1.75rem)";
		});

		return (
			<PostEntry
				featured={featured}
				data-slot={featured ? "featured-post" : "entry"}
				style={{ "--ui-post-entry-title-size": titleSize }}
				mix={[
					featured
						? []
						: raw({
								paddingBlock: "2.25rem",
								borderBlockEnd: "1px solid var(--ui-neutral-border)",
							}),
				]}
			>
				<div mix={[hstack({ gap: 2, align: "center" }), raw({ flexWrap: "wrap" })]}>
					{featured ? (
						<Badge color="brand">
							<Badge.Icon>
								<PinIcon />
							</Badge.Icon>
							<Badge.Text>Featured</Badge.Text>
						</Badge>
					) : null}
					<PostEntry.Kind mix={[sansFace()]}>
						{eyebrowText(context, post)}
						{post.series ? ` · Part ${post.part} of ${post.series}` : null}
					</PostEntry.Kind>
				</div>
				<PostEntry.Title mix={[sansFace()]}>
					<PostEntry.TitleLink
						href={bookmark && post.url ? post.url : context.href(post.path)}
						rel={bookmark ? "noreferrer" : undefined}
					>
						{post.title}
						{bookmark ? (
							<span
								mix={[
									raw({
										display: "inline-flex",
										marginInlineStart: "0.3em",
										verticalAlign: "-0.1em",
									}),
								]}
							>
								<ArrowUpRightIcon size={20} aria-label="(opens the linked site)" />
							</span>
						) : null}
					</PostEntry.TitleLink>
				</PostEntry.Title>
				<EntryMeta post={post} context={context} minutes={layout === "article"} />
				<EntryBody post={post} context={context} />
				<TagLinks tags={post.tags} context={context} />
			</PostEntry>
		);
	};
}

/** The part of an entry its kind decides: excerpt, full note, link comment or definition. */
function EntryBody(handle: Handle<PostProps.Props>) {
	return () => {
		let { context, post } = handle.props;
		let layout = layoutOf(context, post);
		let permalink = context.href(post.path);

		if (layout === "note" && post.body !== null) {
			return (
				<PostEntry.Body>
					<PostBody document={post.body} preset="docs" />
				</PostEntry.Body>
			);
		}
		if (layout === "bookmark") {
			return (
				<>
					<PostEntry.Lead mix={[excerptFace()]}>{post.description}</PostEntry.Lead>
					<p mix={[m(0), hstack({ gap: 4, align: "baseline" }), raw({ flexWrap: "wrap" })]}>
						{post.url ? (
							<LinkHost
								href={post.url}
								mix={[
									fg("brand"),
									weight("semibold"),
									raw({ fontFamily: "var(--ui-font-sans)", fontSize: "0.9375rem" }),
									hover(raw({ textDecoration: "underline" })),
								]}
							>
								Visit {linkHost(post.url)}
							</LinkHost>
						) : null}
						<ReadMore href={permalink} label="Why I saved it" title={post.title} />
					</p>
				</>
			);
		}
		if (layout === "term") {
			return (
				<>
					<PostEntry.Lead
						mix={[
							p(0, 0, 0, 4),
							fg("neutral.emphasis"),
							raw({
								borderInlineStart: "3px solid var(--ui-neutral-border-hover)",
								fontFamily: "var(--demo-blog-reading-font)",
								fontStyle: "italic",
								fontSize: "1.125rem",
								lineHeight: 1.55,
							}),
						]}
					>
						{post.description}
					</PostEntry.Lead>
					<p mix={[m(0)]}>
						<ReadMore href={permalink} label="Read the full entry" title={post.title} />
					</p>
				</>
			);
		}
		return (
			<>
				<PostEntry.Lead mix={[excerptFace()]}>{post.description}</PostEntry.Lead>
				<p mix={[m(0)]}>
					<ReadMore href={permalink} label="Continue reading" title={post.title} />
				</p>
			</>
		);
	};
}

namespace EntryList {
	export interface Props {
		posts: DemoBlogPost[];
		context: DemoBlogContext;
	}
}

/** Posts drawn one after another in the loop, each ruled off from the next, titled as `h2`s. */
export function EntryList(handle: Handle<EntryList.Props>) {
	return () => {
		let { context, posts } = handle.props;
		return (
			<HeadingScope level={2} data-slot="entry-list" mix={[vstack({ gap: 0, align: "stretch" })]}>
				{posts.map((post) => (
					<Entry key={post.path} post={post} context={context} />
				))}
			</HeadingScope>
		);
	};
}

namespace SearchForm {
	export interface Props {
		context: DemoBlogContext;
		/** What the box starts filled with. */
		query?: string;
		/** The input's id, unique on the page, since a page can hold the widget and its own form. */
		id: string;
	}
}

/** The search box and its button, a GET form so a result page is an address to share. */
export function SearchForm(handle: Handle<SearchForm.Props>) {
	return () => {
		let { context, id, query } = handle.props;
		return (
			<form
				method="get"
				action={context.href(SEARCH_PAGE)}
				data-slot="search-form"
				mix={[hstack({ gap: 2, align: "end" })]}
			>
				<SearchField
					aria-label={`Search ${context.site.name}`}
					mix={[raw({ flex: "1 1 auto", minInlineSize: 0 })]}
				>
					<SearchField.Input id={id} name="q" defaultValue={query} placeholder="Search posts…" />
				</SearchField>
				<Button type="submit" color="brand">
					Search
				</Button>
			</form>
		);
	};
}

namespace PageHeader {
	export interface Props {
		/** The small label over the title ("Category", "Tag", "Search results"). */
		label?: string;
		title: RemixNode;
		/** A sentence or two under the title. */
		description?: RemixNode;
		children?: RemixNode;
	}
}

/** The boxed header an archive-style page opens with, as classic blogs title a category. */
export function PageHeader(handle: Handle<PageHeader.Props>) {
	return () => {
		let { children, description, label, title } = handle.props;
		return (
			<header
				data-slot="page-header"
				mix={[
					vstack({ gap: 3, align: "stretch" }),
					raw({
						paddingBlockEnd: "1.5rem",
						borderBlockEnd: "3px double var(--ui-neutral-border-hover)",
					}),
				]}
			>
				{label ? <p mix={[eyebrow(), fg("brand")]}>{label}</p> : null}
				<h1
					mix={[
						m(0),
						leading("tight"),
						tracking("tight"),
						balance(),
						raw({ fontSize: "clamp(1.875rem, 1.4rem + 1.8vw, 2.5rem)" }),
						fg("neutral.emphasis"),
					]}
				>
					{title}
				</h1>
				{description ? (
					<p
						mix={[
							m(0),
							fg("neutral.muted"),
							pretty(),
							raw({
								fontFamily: "var(--demo-blog-reading-font)",
								fontSize: "1.125rem",
								lineHeight: 1.6,
							}),
						]}
					>
						{description}
					</p>
				) : null}
				{children}
			</header>
		);
	};
}
