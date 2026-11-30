/**
 * Saltbox's pages, drawn as a classic two-column blog: the home loop with a featured post
 * and older/newer paging, each post with its breadcrumb, author box and neighbours, and the
 * archive, topics, search, about, subscribe and not-found pages around them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { ArrowUpRightIcon, RssIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { fg } from "@sdxc/u/color";
import { listStyle, raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { m, p } from "@sdxc/u/size";
import { balance, leading, pretty, text, tracking, weight } from "@sdxc/u/typography";
import {
	Avatar,
	Breadcrumbs,
	Callout,
	FilterLinks,
	HeadingScope,
	LinkButton,
	Pager,
	TableOfContents,
	Typeset,
} from "@sdxc/ui";
import {
	ArchiveList,
	ArticleLayout,
	AuthorCard,
	linkHost,
	NewsletterForm,
	PostEntry,
	SeriesNav,
} from "@sdxc/ui/blog";

import type { DemoBlogPost } from "~/app/services/demo-blogs";
import type { FilterItem } from "~/resources/components/filter-items";
import type {
	DemoBlogContext,
	DemoBlogFeedView,
	DemoBlogPostView,
	DemoBlogView,
} from "~/resources/views/demo-blogs";

import { countKinds, countTags, groupByYear } from "~/app/services/demo-blogs";
import { FilterItems } from "~/resources/components/filter-items";
import {
	ABOUT_PAGE,
	ARCHIVE_PAGE,
	FEED_PAGE,
	SEARCH_PAGE,
	SUBSCRIBE_PAGE,
	TAGS_PAGE,
} from "~/resources/views/demo-blogs";
import { PostBody, PostDate } from "~/resources/views/demo-blogs/parts";
import { Comments } from "~/resources/views/demo-blogs/saltbox/comments";
import { columnOf, previousIssue } from "~/resources/views/demo-blogs/saltbox/community";
import {
	REPLY_EMAIL,
	SaltboxShell,
	TWO_COLUMN_QUERY,
} from "~/resources/views/demo-blogs/saltbox/frame";
import {
	Entry,
	EntryList,
	EntryMeta,
	eyebrow,
	eyebrowText,
	FilterLabel,
	filterLook,
	kindLabel,
	layoutOf,
	PageHeader,
	sansFace,
	SearchForm,
	TagLinks,
	textLink,
} from "~/resources/views/demo-blogs/saltbox/parts";
import {
	AboutWidget,
	monthName,
	SaltboxTagCloud,
	SearchWidget,
} from "~/resources/views/demo-blogs/saltbox/widgets";

namespace SaltboxPage {
	export interface Props {
		view: DemoBlogView;
		context: DemoBlogContext;
	}
}

/** Draws whichever page the controller asked for. */
export function SaltboxPage(handle: Handle<SaltboxPage.Props>) {
	return () => {
		let { context, view } = handle.props;
		if (view.view === "feed") return <FeedPage view={view} context={context} />;
		if (view.view === "post") return <PostPage view={view} context={context} />;
		if (view.view === "archive") {
			return <ArchivePage posts={view.posts} type={view.type} context={context} />;
		}
		if (view.view === "tags") return <TagsPage tags={view.tags} context={context} />;
		if (view.view === "tag") return <TagPage tag={view.tag} posts={view.posts} context={context} />;
		if (view.view === "search") {
			return (
				<SearchPage
					query={view.query}
					type={view.type}
					matches={view.matches}
					results={view.results}
					context={context}
				/>
			);
		}
		if (view.view === "about") return <AboutPage context={context} />;
		if (view.view === "subscribe") return <SubscribePage sent={view.sent} context={context} />;
		return <NotFoundPage path={view.path} context={context} />;
	};
}

/**
 * The filter options over a list of posts: everything, then each kind with posts.
 *
 * @param base The address the list lives at, which each option adds `type=` to.
 * @param joiner `?` when `base` carries no query yet, `&` when it does.
 */
function filterOptions(
	context: DemoBlogContext,
	posts: DemoBlogPost[],
	type: string | null,
	base: string,
	joiner: "?" | "&",
): FilterItem[] {
	return [
		{
			label: <FilterLabel label="Everything" count={posts.length} />,
			href: base,
			current: type === null,
		},
		...countKinds(context.site, posts).map((entry) => ({
			label: (
				<FilterLabel
					label={context.site.kinds[entry.kind]?.label ?? entry.kind}
					count={entry.count}
				/>
			),
			href: `${base}${joiner}type=${entry.kind}`,
			current: type === entry.kind,
		})),
	];
}

namespace FeedPage {
	export interface Props {
		view: DemoBlogFeedView;
		context: DemoBlogContext;
	}
}

/**
 * The home loop. A type filter narrows it into a category page with its own header; the
 * first unfiltered page leads with the featured post, which the loop below then skips.
 */
function FeedPage(handle: Handle<FeedPage.Props>) {
	return () => {
		let { context, view } = handle.props;
		let { featured } = view;
		let kind = view.type === null ? null : context.site.kinds[view.type];
		let options = filterOptions(context, context.posts, view.type, context.href(), "?");
		let loop =
			featured === null ? view.feed : view.feed.filter((post) => post.path !== featured.path);
		let filter = (
			<FilterLinks aria-label="Filter posts by type" wrap mix={[filterLook()]}>
				<FilterItems items={options} />
			</FilterLinks>
		);

		return (
			<SaltboxShell context={context} current={view.type === null ? "" : `?type=${view.type}`}>
				<div mix={[vstack({ gap: 6, align: "stretch" })]}>
					{kind ? (
						<PageHeader label="Category" title={kind.label} description={kind.description}>
							{filter}
						</PageHeader>
					) : (
						<div mix={[vstack({ gap: 4, align: "stretch" })]}>
							<h1 mix={[m(0), visuallyHidden()]}>{context.site.name}: latest posts</h1>
							{filter}
						</div>
					)}
					{featured ? (
						<HeadingScope level={2}>
							<Entry post={featured} context={context} featured />
						</HeadingScope>
					) : null}
					<EntryList posts={loop} context={context} />
					<Paging view={view} />
				</div>
			</SaltboxShell>
		);
	};
}

namespace Paging {
	export interface Props {
		view: DemoBlogFeedView;
	}
}

/**
 * "← Older posts" and "Newer posts →" either side of where the reader is in the loop. The
 * loop runs newest first, so the older page is the next one in order.
 */
function Paging(handle: Handle<Paging.Props>) {
	return () => {
		let { page, pageCount, pageHref } = handle.props.view;
		if (pageCount <= 1) return null;
		return (
			<Pager
				aria-label="Posts"
				mix={[
					raw({
						paddingBlockStart: "0.5rem",
						"--ui-pager-link-padding": "0.5rem 1rem",
						"--ui-pager-link-fg": "var(--ui-brand-fg)",
						"--ui-pager-link-font-weight": "600",
					}),
				]}
			>
				{page < pageCount ? (
					<Pager.Previous href={pageHref(page + 1)} rel="next">
						Older posts
					</Pager.Previous>
				) : null}
				<Pager.Status>
					Page {page} of {pageCount}
				</Pager.Status>
				{page > 1 ? (
					<Pager.Next href={pageHref(page - 1)} rel="prev">
						Newer posts
					</Pager.Next>
				) : null}
			</Pager>
		);
	};
}

namespace PostPage {
	export interface Props {
		view: DemoBlogPostView;
		context: DemoBlogContext;
	}
}

/**
 * One post's page. The body is framed by its breadcrumb and entry header above, and by its
 * tags, the author box, the previous and next posts, related posts and a reply-by-email
 * note below. A long article puts its outline in the sidebar, or above the body on phones.
 */
function PostPage(handle: Handle<PostPage.Props>) {
	return () => {
		let { context, view } = handle.props;
		let { post } = view.article;
		let layout = layoutOf(context, post);
		let kind = context.site.kinds[post.kind];
		let outlined = layout === "article" && view.article.toc.length >= 2;

		return (
			<SaltboxShell
				context={context}
				current={`?type=${post.kind}`}
				sidebar={outlined ? <OutlineSidebar view={view} context={context} /> : undefined}
			>
				<ArticleLayout data-slot="post" data-layout={layout} measure="100%">
					<ArticleLayout.Header>
						<div mix={[vstack({ gap: 7, align: "stretch" })]}>
							<Breadcrumbs aria-label="Breadcrumb">
								<Breadcrumbs.List mix={[raw({ flexWrap: "wrap" })]}>
									<Breadcrumbs.Item>
										<Breadcrumbs.Link href={context.href()}>Home</Breadcrumbs.Link>
									</Breadcrumbs.Item>
									<Breadcrumbs.Item>
										<Breadcrumbs.Link href={`${context.href()}?type=${post.kind}`}>
											{kind?.label ?? post.kind}
										</Breadcrumbs.Link>
									</Breadcrumbs.Item>
									<Breadcrumbs.Item>
										<Breadcrumbs.Link href={context.href(post.path)} aria-current="page">
											{post.title}
										</Breadcrumbs.Link>
									</Breadcrumbs.Item>
								</Breadcrumbs.List>
							</Breadcrumbs>
							<PostHeader view={view} context={context} />
						</div>
					</ArticleLayout.Header>
					<ArticleLayout.Body mix={[vstack({ gap: 7, align: "stretch" })]}>
						{view.series.length > 0 ? <SeriesBox view={view} context={context} /> : null}

						{outlined ? (
							<div
								mix={[
									raw({
										position: "sticky",
										insetBlockStart: "4rem",
										zIndex: 2,
										backgroundColor: "var(--ui-bg)",
										borderBlock: "1px solid var(--ui-neutral-border)",
									}),
									media(TWO_COLUMN_QUERY, raw({ display: "none" })),
								]}
							>
								<TableOfContents items={view.article.toc} label="In this article" layout="bar" />
							</div>
						) : null}

						{columnOf(post) ? <ColumnBox view={view} context={context} /> : null}

						<PostLead view={view} context={context} />

						<PostBody document={view.article.document} />
					</ArticleLayout.Body>
					<ArticleLayout.Footer>
						<PostFooter view={view} context={context} />
					</ArticleLayout.Footer>
				</ArticleLayout>
			</SaltboxShell>
		);
	};
}

/**
 * What closes a post: its tags and permalink, the author box, the previous and next posts,
 * related posts, and the comments with the form to add one.
 */
function PostFooter(handle: Handle<PostPage.Props>) {
	return () => {
		let { context, view } = handle.props;
		let { post } = view.article;
		let kind = context.site.kinds[post.kind];
		return (
			<div mix={[vstack({ gap: 7, align: "stretch" })]}>
				<div
					data-slot="entry-footer"
					mix={[
						vstack({ gap: 2, align: "stretch" }),
						raw({ paddingBlock: "1rem", borderBlock: "1px solid var(--ui-neutral-border)" }),
					]}
				>
					<TagLinks tags={post.tags} context={context} />
					<p mix={[m(0), text("sm"), fg("neutral.muted")]}>
						Filed in{" "}
						<a href={`${context.href()}?type=${post.kind}`} mix={[textLink()]}>
							{kind?.label ?? post.kind}
						</a>
						. Bookmark the{" "}
						<a href={context.href(post.path)} mix={[textLink()]}>
							permalink
						</a>
						.
					</p>
				</div>

				<AuthorBox context={context} />

				<Pager
					aria-label="Post navigation"
					mix={[
						raw({
							"--ui-pager-link-inline-size": "100%",
							"--ui-pager-link-padding": "1rem 1.25rem",
							"--ui-pager-link-radius": "var(--ui-radius-lg)",
							"--ui-pager-link-hover-border-color": "var(--ui-brand-border)",
						}),
					]}
				>
					{view.older ? (
						<Pager.Previous href={context.href(view.older.path)}>
							<Pager.Caption>
								{neighbourCaption("Previous post", context, view.older, post)}
							</Pager.Caption>
							<Pager.Label>{view.older.title}</Pager.Label>
						</Pager.Previous>
					) : null}
					{view.newer ? (
						<Pager.Next href={context.href(view.newer.path)}>
							<Pager.Caption>
								{neighbourCaption("Next post", context, view.newer, post)}
							</Pager.Caption>
							<Pager.Label>{view.newer.title}</Pager.Label>
						</Pager.Next>
					) : null}
				</Pager>

				{view.related.length > 0 ? <RelatedPosts posts={view.related} context={context} /> : null}

				<Comments post={post} context={context} commented={view.commented} />
			</div>
		);
	};
}

/**
 * The line over a neighbouring post's title: the direction, and the neighbour's kind when it
 * differs from the post being read.
 *
 * @example neighbourCaption("Next post", context, note, article) // "Next post · Note"
 */
function neighbourCaption(
	direction: string,
	context: DemoBlogContext,
	neighbour: DemoBlogPost,
	post: DemoBlogPost,
): string {
	if (neighbour.kind === post.kind) return direction;
	return `${direction} · ${kindLabel(context, neighbour)}`;
}

/** The post's kind, title and "Posted on" line. */
function PostHeader(handle: Handle<PostPage.Props>) {
	return () => {
		let { context, view } = handle.props;
		let { post } = view.article;
		let layout = layoutOf(context, post);
		return (
			<div mix={[vstack({ gap: 3, align: "stretch" })]}>
				<p mix={[eyebrow(), fg("brand")]}>{eyebrowText(context, post)}</p>
				<h1
					mix={[
						m(0),
						leading("tight"),
						tracking("tight"),
						balance(),
						fg("neutral.emphasis"),
						raw({
							fontSize:
								layout === "note"
									? "clamp(1.75rem, 1.4rem + 1.2vw, 2.125rem)"
									: "clamp(2rem, 1.4rem + 2.4vw, 2.875rem)",
						}),
					]}
				>
					{post.title}
				</h1>
				<EntryMeta post={post} context={context} minutes={layout === "article"} />
			</div>
		);
	};
}

/**
 * What a post says before its body, by kind: an article's standfirst, a link's destination
 * card, a term's definition. A note goes straight to its body.
 */
function PostLead(handle: Handle<PostPage.Props>) {
	return () => {
		let { context, view } = handle.props;
		let { post } = view.article;
		let layout = layoutOf(context, post);

		if (layout === "bookmark" && post.url) {
			return (
				<div
					data-slot="link-card"
					mix={[
						vstack({ gap: 3, align: "start" }),
						raw({
							padding: "1.25rem",
							borderRadius: "var(--ui-radius-lg)",
							border: "1px solid var(--ui-neutral-border)",
							backgroundColor: "var(--ui-neutral-bg-tint-hover)",
						}),
					]}
				>
					<p mix={[eyebrow(), fg("neutral.muted")]}>Link to {linkHost(post.url)}</p>
					<p
						mix={[
							m(0),
							fg("neutral.emphasis"),
							raw({
								fontFamily: "var(--demo-blog-reading-font)",
								fontSize: "1.125rem",
								lineHeight: 1.6,
							}),
						]}
					>
						{post.description}
					</p>
					<LinkButton href={post.url} rel="noreferrer" color="brand">
						Visit {linkHost(post.url)}
						<ArrowUpRightIcon size={16} aria-hidden="true" />
					</LinkButton>
				</div>
			);
		}
		if (layout === "term") {
			return (
				<div
					data-slot="definition"
					mix={[
						vstack({ gap: 2, align: "stretch" }),
						raw({
							paddingInlineStart: "1.25rem",
							borderInlineStart: "4px solid var(--ui-brand-bg-solid)",
						}),
					]}
				>
					<p mix={[eyebrow(), fg("neutral.muted")]}>Definition</p>
					<p
						mix={[
							m(0),
							pretty(),
							fg("neutral.emphasis"),
							raw({
								fontFamily: "var(--demo-blog-reading-font)",
								fontStyle: "italic",
								fontSize: "1.3125rem",
								lineHeight: 1.5,
							}),
						]}
					>
						{post.description}
					</p>
				</div>
			);
		}
		if (layout === "note") return null;
		return (
			<p
				mix={[
					m(0),
					pretty(),
					fg("neutral"),
					raw({
						fontFamily: "var(--demo-blog-reading-font)",
						fontSize: "1.25rem",
						lineHeight: 1.55,
					}),
				]}
			>
				{post.description}
			</p>
		);
	};
}

/**
 * What a column's issue says before its body: the column it belongs to, how often it runs,
 * and a link back to the issue before it.
 */
function ColumnBox(handle: Handle<PostPage.Props>) {
	return () => {
		let { context, view } = handle.props;
		let { post } = view.article;
		let column = columnOf(post);
		if (column === null) return null;
		let previous = previousIssue(context.posts, post);
		return (
			<p
				data-slot="column-box"
				mix={[
					m(0),
					text("sm"),
					fg("neutral"),
					leading("relaxed"),
					raw({
						paddingInlineStart: "1rem",
						borderInlineStart: "4px solid var(--ui-brand-bg-solid)",
						fontFamily: "var(--ui-font-sans)",
					}),
				]}
			>
				<strong mix={[fg("neutral.emphasis")]}>{column.name}</strong> is a short list of what I read
				that week, out every other Friday. This is issue {column.issue}.
				{previous ? (
					<>
						{" "}
						<a href={context.href(previous.path)} mix={[textLink()]}>
							Read issue {column.issue - 1} <span aria-hidden="true">→</span>
						</a>
					</>
				) : null}
			</p>
		);
	};
}

/** Where a tutorial sits in its series: "Part n of m", every part in order, and what's next. */
function SeriesBox(handle: Handle<PostPage.Props>) {
	return () => {
		let { context, view } = handle.props;
		let { post } = view.article;
		let index = view.series.findIndex((part) => part.path === post.path);
		let next = view.series[index + 1];
		return (
			<SeriesNav
				data-slot="series-box"
				aria-label={post.series ?? "Series"}
				current={index + 1}
				total={view.series.length}
				mix={[
					raw({
						"--ui-series-nav-bg": "var(--ui-brand-bg-tint)",
						"--ui-series-nav-border": "1px solid var(--ui-brand-border)",
					}),
				]}
			>
				<p mix={[m(0), text("sm"), fg("neutral")]}>
					This post is part {index + 1} of {view.series.length} in{" "}
					<strong mix={[fg("neutral.emphasis")]}>{post.series}</strong>.
				</p>
				<SeriesNav.Parts>
					{view.series.map((part) => (
						<SeriesNav.Part
							key={part.path}
							href={context.href(part.path)}
							current={part.path === post.path}
						>
							{shortTitle(part)}
						</SeriesNav.Part>
					))}
				</SeriesNav.Parts>
				{next ? (
					<SeriesNav.Next href={context.href(next.path)}>
						Next in the series: {shortTitle(next)} <span aria-hidden="true">→</span>
					</SeriesNav.Next>
				) : null}
			</SeriesNav>
		);
	};
}

/**
 * A series part's title without the series name it opens with, since the box already names it.
 *
 * @example shortTitle({ title: "Self-hosting a Go service: Caddy in front", ... }) // "Caddy in front"
 */
function shortTitle(post: DemoBlogPost): string {
	let prefix = `${post.series}: `;
	let rest = post.title.startsWith(prefix) ? post.title.slice(prefix.length) : post.title;
	return `${rest.charAt(0).toUpperCase()}${rest.slice(1)}`;
}

/** The sidebar of a long article: search, the author, and the outline, which sticks while read. */
function OutlineSidebar(handle: Handle<PostPage.Props>) {
	return () => {
		let { context, view } = handle.props;
		return (
			<>
				<SearchWidget context={context} />
				<AboutWidget context={context} />
				<div
					data-slot="post-outline"
					mix={[
						raw({ display: "none" }),
						media(
							TWO_COLUMN_QUERY,
							raw({
								display: "block",
								position: "sticky",
								insetBlockStart: "5.5rem",
								paddingBlockStart: "0.625rem",
								borderBlockStart: "3px solid var(--ui-brand-bg-solid)",
							}),
						),
					]}
				>
					<TableOfContents items={view.article.toc} label="In this article" />
				</div>
			</>
		);
	};
}

namespace ContextProps {
	export interface Props {
		context: DemoBlogContext;
	}
}

/** The author box under every post: portrait, name, bio and where to read more. */
function AuthorBox(handle: Handle<ContextProps.Props>) {
	return () => {
		let { href, site } = handle.props.context;
		return (
			<AuthorCard data-slot="author-box" variant="tinted">
				<AuthorCard.Portrait initials={site.author.initials} />
				<AuthorCard.Details>
					<AuthorCard.Name href={href(ABOUT_PAGE)}>{site.author.name}</AuthorCard.Name>
					<AuthorCard.Subtitle>{site.author.role}</AuthorCard.Subtitle>
					<AuthorCard.Bio
						mix={[raw({ fontFamily: "var(--demo-blog-reading-font)", lineHeight: 1.6 })]}
					>
						{site.author.bio}
					</AuthorCard.Bio>
					<AuthorCard.Links>
						<AuthorCard.Link href={href(ARCHIVE_PAGE)}>
							View all posts by {site.author.name.split(" ")[0]} →
						</AuthorCard.Link>
						<AuthorCard.Link href={href(ABOUT_PAGE)}>About this blog</AuthorCard.Link>
					</AuthorCard.Links>
				</AuthorCard.Details>
			</AuthorCard>
		);
	};
}

namespace RelatedPosts {
	export interface Props extends ContextProps.Props {
		posts: DemoBlogPost[];
	}
}

/** Up to three posts sharing tags with this one, side by side on wide screens. */
function RelatedPosts(handle: Handle<RelatedPosts.Props>) {
	return () => {
		let { context, posts } = handle.props;
		return (
			<section
				aria-labelledby="related-title"
				data-slot="related-posts"
				mix={[vstack({ gap: 4, align: "stretch" })]}
			>
				<h2 id="related-title" mix={[m(0), raw({ fontSize: "1.25rem" }), fg("neutral.emphasis")]}>
					Related posts
				</h2>
				<HeadingScope level={3}>
					<ul
						mix={[
							m(0),
							p(0),
							listStyle(),
							raw({
								display: "grid",
								gap: "1rem",
								gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 12rem), 1fr))",
							}),
						]}
					>
						{posts.map((post) => (
							<li key={post.path}>
								<PostEntry
									style={{ "--ui-post-entry-title-size": "1rem" }}
									mix={[
										raw({
											paddingBlockStart: "0.75rem",
											borderBlockStart: "2px solid var(--ui-neutral-border)",
										}),
									]}
								>
									<PostEntry.Kind mix={[sansFace()]}>{kindLabel(context, post)}</PostEntry.Kind>
									<PostEntry.Title mix={[sansFace()]}>
										<PostEntry.TitleLink href={context.href(post.path)}>
											{post.title}
										</PostEntry.TitleLink>
									</PostEntry.Title>
									<PostEntry.Meta mix={[text("xs")]}>
										<PostDate date={post.date} style="long" />
									</PostEntry.Meta>
								</PostEntry>
							</li>
						))}
					</ul>
				</HeadingScope>
			</section>
		);
	};
}

namespace ArchivePage {
	export interface Props extends ContextProps.Props {
		posts: DemoBlogPost[];
		type: string | null;
	}
}

/**
 * Every post by month, newest first, narrowed by type. Each month heading carries its
 * `YYYY-MM` id, which the sidebar's Archives widget links to.
 */
function ArchivePage(handle: Handle<ArchivePage.Props>) {
	return () => {
		let { context, posts, type } = handle.props;
		let options = filterOptions(context, context.posts, type, context.href(ARCHIVE_PAGE), "?");
		let label =
			type === null ? "posts" : (context.site.kinds[type]?.label.toLowerCase() ?? "posts");
		return (
			<SaltboxShell context={context} current={ARCHIVE_PAGE}>
				<div mix={[vstack({ gap: 8, align: "stretch" })]}>
					<PageHeader
						title="Archives"
						description={`${posts.length} ${label}, newest first, by the month they went out.`}
					>
						<FilterLinks aria-label="Filter the archive by type" wrap mix={[filterLook()]}>
							<FilterItems items={options} />
						</FilterLinks>
					</PageHeader>
					<div data-slot="archive-list" mix={[vstack({ gap: 8, align: "stretch" })]}>
						{groupByYear(posts).map((year) => (
							<section
								key={year.year}
								aria-labelledby={`year-${year.year}`}
								mix={[vstack({ gap: 4, align: "stretch" })]}
							>
								<h2
									id={`year-${year.year}`}
									mix={[
										m(0),
										hstack({ gap: 2, align: "baseline" }),
										raw({ fontSize: "1.75rem" }),
										fg("neutral.emphasis"),
									]}
								>
									{year.year}
									<span mix={[text("sm"), weight("normal"), fg("neutral.muted")]}>
										{year.posts.length} {year.posts.length === 1 ? "post" : "posts"}
									</span>
								</h2>
								<ArchiveList
									data-slot="archive-months"
									mix={[
										raw({
											"--ui-archive-list-scroll-margin": "5rem",
											"--ui-archive-list-title-font-family": "var(--demo-blog-reading-font)",
											"--ui-archive-list-kind-font-family": "var(--demo-blog-heading-font)",
											"--ui-archive-list-heading-font-family": "var(--demo-blog-heading-font)",
											"--ui-archive-list-heading-font-size": "var(--ui-text-xs)",
											"--ui-archive-list-heading-font-weight": "700",
											"--ui-archive-list-heading-fg": "var(--ui-brand-fg)",
											"--ui-archive-list-heading-text-transform": "uppercase",
											"--ui-archive-list-heading-letter-spacing": "0.05em",
											"--ui-archive-list-heading-border-color": "var(--ui-neutral-border)",
										}),
									]}
								>
									{groupByMonth(year.posts).map((group) => (
										<ArchiveList.Group key={group.month} id={group.month}>
											<ArchiveList.Heading level={3}>{monthName(group.month)}</ArchiveList.Heading>
											<ArchiveList.Entries>
												{group.posts.map((post) => (
													<ArchiveList.Entry key={post.path}>
														<ArchiveList.Day date={post.date} />
														<ArchiveList.Title href={context.href(post.path)}>
															{post.title}
														</ArchiveList.Title>
														<ArchiveList.Extra mix={[eyebrow(), fg("neutral.muted")]}>
															{kindLabel(context, post)}
														</ArchiveList.Extra>
													</ArchiveList.Entry>
												))}
											</ArchiveList.Entries>
										</ArchiveList.Group>
									))}
								</ArchiveList>
							</section>
						))}
					</div>
				</div>
			</SaltboxShell>
		);
	};
}

/**
 * Posts grouped by the month they went out, in the order given.
 *
 * @param posts Posts newest first, which each group keeps.
 */
function groupByMonth(posts: DemoBlogPost[]): Array<{ month: string; posts: DemoBlogPost[] }> {
	let months: Array<{ month: string; posts: DemoBlogPost[] }> = [];
	for (let post of posts) {
		let month = post.date.slice(0, 7);
		let group = months.at(-1);
		if (group?.month === month) group.posts.push(post);
		else months.push({ month, posts: [post] });
	}
	return months;
}

namespace TagsPage {
	export interface Props extends ContextProps.Props {
		tags: Array<{ tag: string; count: number }>;
	}
}

/** Every tag as a large cloud, then each one with what it collects and how many posts. */
function TagsPage(handle: Handle<TagsPage.Props>) {
	return () => {
		let { context, tags } = handle.props;
		return (
			<SaltboxShell context={context}>
				<div mix={[vstack({ gap: 8, align: "stretch" })]}>
					<PageHeader
						title="Topics"
						description={`${tags.length} tags across ${context.posts.length} posts. The bigger the word, the more I have written about it.`}
					/>
					<div data-slot="topics-cloud">
						<SaltboxTagCloud context={context} counts={tags} scale={1.5} />
					</div>
					<dl mix={[m(0), vstack({ gap: 0, align: "stretch" })]}>
						{tags.map((entry) => (
							<div
								key={entry.tag}
								mix={[
									vstack({ gap: 1, align: "stretch" }),
									raw({
										paddingBlock: "1rem",
										borderBlockEnd: "1px solid var(--ui-neutral-border)",
									}),
								]}
							>
								<dt mix={[hstack({ gap: 2, align: "baseline" })]}>
									<a
										href={context.href(`${TAGS_PAGE}/${encodeURIComponent(entry.tag)}`)}
										mix={[textLink(), weight("bold"), raw({ fontSize: "1.125rem" })]}
									>
										{entry.tag}
									</a>
									<span mix={[text("sm"), fg("neutral.muted")]}>
										{entry.count} {entry.count === 1 ? "post" : "posts"}
									</span>
								</dt>
								{context.site.tags[entry.tag] ? (
									<dd
										mix={[
											m(0),
											fg("neutral"),
											raw({ fontFamily: "var(--demo-blog-reading-font)", lineHeight: 1.6 }),
										]}
									>
										{context.site.tags[entry.tag]}
									</dd>
								) : null}
							</div>
						))}
					</dl>
				</div>
			</SaltboxShell>
		);
	};
}

namespace TagPage {
	export interface Props extends ContextProps.Props {
		tag: string;
		posts: DemoBlogPost[];
	}
}

/** One tag's posts in the loop, under a header naming the tag and what it collects. */
function TagPage(handle: Handle<TagPage.Props>) {
	return () => {
		let { context, posts, tag } = handle.props;
		return (
			<SaltboxShell context={context}>
				<div mix={[vstack({ gap: 4, align: "stretch" })]}>
					<PageHeader label="Tag" title={tag} description={context.site.tags[tag]}>
						<p mix={[m(0), text("sm"), fg("neutral.muted")]}>
							{posts.length} {posts.length === 1 ? "post" : "posts"} ·{" "}
							<a href={context.href(TAGS_PAGE)} mix={[textLink()]}>
								All topics
							</a>
						</p>
					</PageHeader>
					<EntryList posts={posts} context={context} />
				</div>
			</SaltboxShell>
		);
	};
}

namespace SearchPage {
	export interface Props extends ContextProps.Props {
		query: string;
		type: string | null;
		matches: DemoBlogPost[];
		results: DemoBlogPost[];
	}
}

/** Results for `?q=` in the loop, a type filter counted over every match, and a way on when none. */
function SearchPage(handle: Handle<SearchPage.Props>) {
	return () => {
		let { context, matches, query, results, type } = handle.props;
		let trimmed = query.trim();
		let base = `${context.href(SEARCH_PAGE)}?q=${encodeURIComponent(trimmed)}`;
		let options = filterOptions(context, matches, type, base, "&");
		return (
			<SaltboxShell context={context}>
				<div mix={[vstack({ gap: 4, align: "stretch" })]}>
					<PageHeader
						label={trimmed === "" ? undefined : "Search results"}
						title={trimmed === "" ? "Search" : `“${trimmed}”`}
						description={
							trimmed === ""
								? "Search every post by its title, summary, tags and text."
								: `${results.length} ${results.length === 1 ? "post matches" : "posts match"} every word.`
						}
					>
						<SearchForm context={context} id="search-page-query" query={trimmed} />
						{matches.length > 0 ? (
							<FilterLinks aria-label="Filter results by type" wrap mix={[filterLook()]}>
								<FilterItems items={options} />
							</FilterLinks>
						) : null}
					</PageHeader>
					{results.length > 0 ? (
						<div data-slot="search-results">
							<EntryList posts={results} context={context} />
						</div>
					) : (
						<NothingFound query={trimmed} context={context} />
					)}
				</div>
			</SaltboxShell>
		);
	};
}

namespace NothingFound {
	export interface Props extends ContextProps.Props {
		query: string;
	}
}

/** What a search with no results offers instead: a hint and the topics to browse. */
function NothingFound(handle: Handle<NothingFound.Props>) {
	return () => {
		let { context, query } = handle.props;
		return (
			<div
				data-slot="nothing-found"
				mix={[vstack({ gap: 4, align: "stretch" }), raw({ paddingBlock: "1.5rem" })]}
			>
				<p
					mix={[
						m(0),
						fg("neutral"),
						raw({ fontFamily: "var(--demo-blog-reading-font)", fontSize: "1.125rem" }),
					]}
				>
					{query === ""
						? "Type a word or two above, or browse by topic:"
						: "Nothing matched every word. Try fewer or broader words, or browse by topic:"}
				</p>
				<SaltboxTagCloud context={context} counts={countTags(context.posts)} scale={1.2} />
			</div>
		);
	};
}

/** The about page: the author's portrait and role, their prose, and where to find them. */
function AboutPage(handle: Handle<ContextProps.Props>) {
	return () => {
		let { context } = handle.props;
		let { author } = context.site;
		return (
			<SaltboxShell context={context} current={ABOUT_PAGE}>
				<article data-slot="about" mix={[vstack({ gap: 7, align: "stretch" })]}>
					<PageHeader title={`About ${context.site.name}`}>
						<div mix={[hstack({ gap: 3, align: "center" })]}>
							<Avatar size="lg">
								<Avatar.Fallback>{author.initials}</Avatar.Fallback>
							</Avatar>
							<div mix={[vstack({ gap: 0, align: "start" })]}>
								<p mix={[m(0), weight("bold"), fg("neutral.emphasis")]}>{author.name}</p>
								<p mix={[m(0), text("sm"), fg("neutral.muted")]}>{author.role}</p>
							</div>
						</div>
					</PageHeader>
					<Typeset
						preset="reading"
						mix={[m(0), raw({ fontFamily: "var(--demo-blog-reading-font)" })]}
					>
						{context.site.about()}
					</Typeset>
					<section aria-labelledby="elsewhere" mix={[vstack({ gap: 2, align: "stretch" })]}>
						<h2 id="elsewhere" mix={[m(0), raw({ fontSize: "1.125rem" })]}>
							Elsewhere
						</h2>
						<ul
							mix={[
								m(0),
								p(0),
								listStyle(),
								hstack({ gap: 4, align: "center" }),
								raw({ flexWrap: "wrap" }),
							]}
						>
							{author.links.map((link) => (
								<li key={link.href}>
									<a href={link.href} rel="noreferrer me" mix={[textLink()]}>
										{link.label}
									</a>
								</li>
							))}
							<li>
								<a href={`mailto:${REPLY_EMAIL}`} mix={[textLink()]}>
									Email
								</a>
							</li>
							<li>
								<a href={context.href(FEED_PAGE)} mix={[textLink()]}>
									RSS feed
								</a>
							</li>
						</ul>
					</section>
				</article>
			</SaltboxShell>
		);
	};
}

namespace SubscribePage {
	export interface Props extends ContextProps.Props {
		sent: boolean;
	}
}

/** The newsletter sign-up, its confirmation once posted, and the feed for readers who prefer one. */
function SubscribePage(handle: Handle<SubscribePage.Props>) {
	return () => {
		let { context, sent } = handle.props;
		return (
			<SaltboxShell context={context}>
				<div data-slot="subscribe" mix={[vstack({ gap: 7, align: "stretch" })]}>
					<PageHeader
						title="Subscribe"
						description="One plain-text email at the start of each month, with everything I published in the last one. No tracking pixels, and one click to leave."
					/>
					{sent ? (
						<Callout kind="tip" data-slot="subscribe-confirmation">
							<Callout.Title>Almost there</Callout.Title>
							Check your inbox for a confirmation link. Nothing was sent, since Saltbox is a demo,
							but this is where a real sign-up lands.
						</Callout>
					) : (
						<NewsletterForm action={context.href(SUBSCRIBE_PAGE)}>
							<NewsletterForm.Field>
								<NewsletterForm.Label>Email address</NewsletterForm.Label>
								<NewsletterForm.Input />
							</NewsletterForm.Field>
							<NewsletterForm.Submit>Subscribe</NewsletterForm.Submit>
						</NewsletterForm>
					)}
					<section
						aria-labelledby="feed-title"
						mix={[
							vstack({ gap: 3, align: "start" }),
							raw({
								paddingBlockStart: "1.5rem",
								borderBlockStart: "1px solid var(--ui-neutral-border)",
							}),
						]}
					>
						<h2 id="feed-title" mix={[m(0), raw({ fontSize: "1.25rem" })]}>
							Prefer a feed reader?
						</h2>
						<p
							mix={[
								m(0),
								fg("neutral"),
								raw({ fontFamily: "var(--demo-blog-reading-font)", fontSize: "1.0625rem" }),
							]}
						>
							Every post goes out in the RSS feed the moment it is published, notes and links
							included.
						</p>
						<LinkButton href={context.href(FEED_PAGE)} variant="outline">
							<RssIcon size={16} aria-hidden="true" />
							Subscribe by RSS
						</LinkButton>
					</section>
				</div>
			</SaltboxShell>
		);
	};
}

namespace NotFoundPage {
	export interface Props extends ContextProps.Props {
		path: string;
	}
}

/**
 * The 404: the address that missed, a search box filled from its last segment, and the
 * latest posts to start from instead.
 */
function NotFoundPage(handle: Handle<NotFoundPage.Props>) {
	return () => {
		let { context, path } = handle.props;
		let guess = decodeURIComponent(path.split("/").filter(Boolean).at(-1) ?? "").replace(
			/[-_]+/g,
			" ",
		);
		return (
			<SaltboxShell context={context}>
				<div data-slot="not-found" mix={[vstack({ gap: 7, align: "stretch" })]}>
					<PageHeader
						label="Error 404"
						title="That page can't be found"
						description={
							<>
								Nothing lives at{" "}
								<code mix={[raw({ fontSize: "0.9em", overflowWrap: "anywhere" })]}>{path}</code>. It
								may have moved, or the address has a typo. Try a search:
							</>
						}
					>
						<SearchForm context={context} id="not-found-query" query={guess} />
					</PageHeader>
					<section aria-labelledby="start-here" mix={[vstack({ gap: 3, align: "stretch" })]}>
						<h2 id="start-here" mix={[m(0), raw({ fontSize: "1.25rem" })]}>
							Or start with something recent
						</h2>
						<RecentList posts={context.posts.slice(0, 5)} context={context} />
						<p mix={[m(0), text("sm")]}>
							<a href={context.href(ARCHIVE_PAGE)} mix={[textLink(), weight("semibold")]}>
								Browse the archives <span aria-hidden="true">→</span>
							</a>
						</p>
					</section>
				</div>
			</SaltboxShell>
		);
	};
}

namespace RecentList {
	export interface Props extends ContextProps.Props {
		posts: DemoBlogPost[];
	}
}
/** Posts as a short list of title, kind and date, each titled as an `h3` under its section. */
function RecentList(handle: Handle<RecentList.Props>) {
	return () => {
		let { context, posts } = handle.props;
		return (
			<HeadingScope level={3}>
				<ul mix={[m(0), p(0), listStyle(), vstack({ gap: 0, align: "stretch" })]}>
					{posts.map((post) => (
						<li key={post.path}>
							<PostEntry
								style={{ "--ui-post-entry-title-size": "1rem" }}
								mix={[
									raw({
										paddingBlock: "0.75rem",
										borderBlockEnd: "1px solid var(--ui-neutral-border)",
									}),
								]}
							>
								<PostEntry.Title mix={[sansFace()]}>
									<PostEntry.TitleLink href={context.href(post.path)}>
										{post.title}
									</PostEntry.TitleLink>
								</PostEntry.Title>
								<PostEntry.Meta mix={[text("xs")]}>
									<span>{kindLabel(context, post)}</span>
									<PostDate date={post.date} style="long" />
								</PostEntry.Meta>
							</PostEntry>
						</li>
					))}
				</ul>
			</HeadingScope>
		);
	};
}
