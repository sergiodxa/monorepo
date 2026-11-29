/**
 * Overtone's pages, each drawn as a state of one app shell: the sidebar section it belongs to,
 * the list column it shows or folds away, and what its detail pane holds. Every view the
 * blog's controller builds is decided here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { ArrowUpRightIcon, ChevronDownIcon, ChevronUpIcon, RssIcon, SearchIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { listStyle, raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { leading, text, weight } from "@sdxc/u/typography";
import { Callout, FilterLinks, HeadingScope, LinkButton, Pager, Timeline, Typeset } from "@sdxc/ui";
import { ArchiveList } from "@sdxc/ui/blog/archive-list";
import { ArticleLayout } from "@sdxc/ui/blog/article-layout";
import { AuthorCard } from "@sdxc/ui/blog/author-card";
import { LinkHost, linkHost } from "@sdxc/ui/blog/link-host";
import { PostByline } from "@sdxc/ui/blog/post-byline";
import { PostEntry } from "@sdxc/ui/blog/post-entry";
import { SeriesNav } from "@sdxc/ui/blog/series-nav";

import type { DemoBlogPost } from "~/app/services/demo-blogs";
import type {
	DemoBlogContext,
	DemoBlogFeedView,
	DemoBlogPostView,
	DemoBlogView,
} from "~/resources/views/demo-blogs";

import {
	countKinds,
	countTags,
	groupByYear,
	listSeries,
	searchPosts,
} from "~/app/services/demo-blogs";
import {
	ARCHIVE_PAGE,
	FEED_PAGE,
	SEARCH_PAGE,
	SUBSCRIBE_PAGE,
	TAGS_PAGE,
} from "~/resources/views/demo-blogs";
import {
	BAR_HEIGHT,
	barCaption,
	barIconLink,
	OvertoneShell,
} from "~/resources/views/demo-blogs/overtone/frame";
import {
	eyebrowStyle,
	KindIcon,
	kindLabel,
	layoutOf,
	PageHeading,
	Portrait,
	PostRows,
	quietLink,
	SearchForm,
	sectionHeading,
	Sheet,
	PostTags,
	TopicCloud,
	Newsletter,
	Waveform,
} from "~/resources/views/demo-blogs/overtone/parts";
import { PostBody, PostDate } from "~/resources/views/demo-blogs/parts";

/** The column a post's prose reads in inside the detail pane. */
const ARTICLE_MEASURE = "40rem";

/** How many posts the welcome page's activity lists. */
const RECENT_COUNT = 6;

namespace OvertonePage {
	export interface Props {
		view: DemoBlogView;
		context: DemoBlogContext;
	}
}

/** Draws whichever page the controller asked for as one state of the app shell. */
export function OvertonePage(handle: Handle<OvertonePage.Props>) {
	return () => {
		let { context, view } = handle.props;
		return <OvertoneShell {...shellFor(view, context)} />;
	};
}

/**
 * Decides the shell's state for a view: a feed, a tag and a post keep the list column, with a
 * post selected in it; the archive, topics, search, about, sign-up and 404 fold it away and
 * use the whole width for the page.
 */
function shellFor(view: DemoBlogView, context: DemoBlogContext): OvertoneShell.Props {
	let { site } = context;
	switch (view.view) {
		case "feed": {
			let kind = view.type === null ? null : site.kinds[view.type];
			let all = view.type === null ? context.posts : postsOfKind(context, view.type);
			return {
				context,
				section: view.type === null ? "all" : `kind:${view.type}`,
				active: "list",
				list: {
					title: kind?.label ?? "All posts",
					count: all.length,
					actions: <ListActions context={context} />,
					narrow: <SectionFilter context={context} type={view.type} />,
					children: <FeedList view={view} context={context} />,
				},
				detail: {
					title: kind?.label ?? site.name,
					children:
						view.type === null ? (
							<Welcome context={context} featured={view.featured} />
						) : (
							<SectionOverview context={context} kind={view.type} />
						),
				},
			};
		}
		case "post": {
			let { post } = view.article;
			let kind = site.kinds[post.kind];
			let siblings = postsOfKind(context, post.kind);
			return {
				context,
				section: `kind:${post.kind}`,
				active: "detail",
				list: {
					title: kind?.label ?? post.kind,
					count: siblings.length,
					actions: <ListActions context={context} />,
					narrow: <SectionFilter context={context} type={post.kind} />,
					children: <PostRows posts={siblings} context={context} selected={post.path} />,
				},
				detail: {
					title: post.title,
					back: { href: `${context.href()}?type=${post.kind}`, label: kind?.label ?? "Back" },
					selected: context.href(post.path),
					actions: <Stepper context={context} post={post} siblings={siblings} />,
					children: <PostDetail view={view} context={context} />,
				},
			};
		}
		case "tag":
			return {
				context,
				section: "topics",
				active: "list",
				list: {
					title: `#${view.tag}`,
					count: view.posts.length,
					actions: <ListActions context={context} />,
					children: <PostRows posts={view.posts} context={context} mixed />,
				},
				detail: {
					title: `#${view.tag}`,
					children: <TagOverview tag={view.tag} posts={view.posts} context={context} />,
				},
			};
		case "archive":
			return {
				context,
				section: "archive",
				active: "detail",
				list: null,
				detail: {
					title: "Archive",
					children: <ArchivePage posts={view.posts} type={view.type} context={context} />,
				},
			};
		case "tags":
			return {
				context,
				section: "topics",
				active: "detail",
				list: null,
				detail: { title: "Topics", children: <TagsPage tags={view.tags} context={context} /> },
			};
		case "search":
			return {
				context,
				section: "search",
				active: "detail",
				list: null,
				detail: { title: "Search", children: <SearchPage view={view} context={context} /> },
			};
		case "about":
			return {
				context,
				section: "about",
				active: "detail",
				list: null,
				detail: { title: "About", children: <AboutPage context={context} /> },
			};
		case "subscribe":
			return {
				context,
				section: "subscribe",
				active: "detail",
				list: null,
				detail: {
					title: "Subscribe",
					children: <SubscribePage sent={view.sent} context={context} />,
				},
			};
		case "not-found":
			return {
				context,
				active: "detail",
				list: null,
				detail: {
					title: "Not found",
					children: <NotFoundPage path={view.path} context={context} />,
				},
			};
	}
}

/** Every post of one kind, newest first, as that kind's list holds them. */
function postsOfKind(context: DemoBlogContext, kind: string): DemoBlogPost[] {
	return context.posts.filter((post) => post.kind === kind);
}

namespace ContextProps {
	export interface Props {
		context: DemoBlogContext;
	}
}

/** The list bar's own controls: search and the feed, one click from any list. */
function ListActions(handle: Handle<ContextProps.Props>) {
	return () => {
		let { context } = handle.props;
		return (
			<>
				<a
					href={context.href(SEARCH_PAGE)}
					aria-label={`Search ${context.site.name}`}
					mix={[barIconLink()]}
				>
					<SearchIcon size={16} aria-hidden="true" />
				</a>
				<a href={context.href(FEED_PAGE)} aria-label="RSS feed" mix={[barIconLink()]}>
					<RssIcon size={16} aria-hidden="true" />
				</a>
			</>
		);
	};
}

namespace SectionFilter {
	export interface Props {
		context: DemoBlogContext;
		type: string | null;
		/** Builds the address of the same list narrowed to a kind, `null` for everything. */
		href?: (kind: string | null) => string;
		/** The posts the counts are taken from; every post when omitted. */
		posts?: DemoBlogPost[];
	}
}

/**
 * The sections as a row of filter links with counts: the sidebar's job while the sidebar is a
 * sheet, and the archive's and search's own filter.
 */
function SectionFilter(handle: Handle<SectionFilter.Props>) {
	return () => {
		let { context, type } = handle.props;
		let posts = handle.props.posts ?? context.posts;
		let href =
			handle.props.href ??
			((kind: string | null) =>
				kind === null ? context.href() : `${context.href()}?type=${kind}`);
		return (
			<FilterLinks
				aria-label="Filter by section"
				mix={[
					raw({
						"--ui-filter-links-gap": "0.25rem",
						"--ui-filter-links-link-padding": "0.25rem 0.625rem",
						"--ui-filter-links-link-radius": "999px",
						"--ui-filter-links-font-size": "0.8125rem",
						"--ui-filter-links-current-bg": "var(--ui-brand-bg-solid)",
						"--ui-filter-links-current-fg": "var(--ui-brand-fg-on-solid)",
						"--ui-filter-links-count-font-size": "0.75rem",
					}),
				]}
			>
				<FilterLinks.Link href={href(null)} current={type === null}>
					All
					<FilterLinks.Count>{posts.length}</FilterLinks.Count>
				</FilterLinks.Link>
				{countKinds(context.site, posts).map((entry) => (
					<FilterLinks.Link href={href(entry.kind)} current={entry.kind === type}>
						{context.site.kinds[entry.kind]?.label ?? entry.kind}
						<FilterLinks.Count>{entry.count}</FilterLinks.Count>
					</FilterLinks.Link>
				))}
			</FilterLinks>
		);
	};
}

namespace FeedList {
	export interface Props {
		view: DemoBlogFeedView;
		context: DemoBlogContext;
	}
}

/** One page of the feed as rows, every kind named when they are mixed, paged back in time. */
function FeedList(handle: Handle<FeedList.Props>) {
	return () => {
		let { context, view } = handle.props;
		return (
			<>
				<PostRows posts={view.feed} context={context} mixed={view.type === null} />
				{view.pageCount > 1 ? (
					<Pager
						aria-label="Pages"
						mix={[
							raw({ paddingBlock: "0.75rem 0", paddingInline: "0.25rem", fontSize: "0.8125rem" }),
						]}
					>
						{view.page > 1 ? (
							<Pager.Previous href={view.pageHref(view.page - 1)}>Newer</Pager.Previous>
						) : null}
						<Pager.Status>
							<span mix={[fg("neutral.muted")]}>
								{view.page} of {view.pageCount}
							</span>
						</Pager.Status>
						{view.page < view.pageCount ? (
							<Pager.Next href={view.pageHref(view.page + 1)}>Older</Pager.Next>
						) : null}
					</Pager>
				) : null}
			</>
		);
	};
}

namespace Stepper {
	export interface Props {
		context: DemoBlogContext;
		post: DemoBlogPost;
		/** The list the post is open in, newest first. */
		siblings: DemoBlogPost[];
	}
}

/** "2 of 4" and the previous and next posts of the list, as a mail app steps through messages. */
function Stepper(handle: Handle<Stepper.Props>) {
	return () => {
		let { context, post, siblings } = handle.props;
		let index = siblings.findIndex((entry) => entry.path === post.path);
		let newer = index > 0 ? siblings[index - 1] : undefined;
		let older = siblings[index + 1];
		let singular = kindLabel(context, post).toLowerCase();
		return (
			<div
				data-slot="overtone-stepper"
				mix={[hstack({ gap: 0.5, align: "center" }), raw({ flexShrink: 0 })]}
			>
				<span mix={[barCaption(), raw({ paddingInlineEnd: "0.375rem" })]}>
					{index + 1} of {siblings.length}
				</span>
				{newer ? (
					<a
						href={context.href(newer.path)}
						aria-label={`Newer ${singular}: ${newer.title}`}
						mix={[barIconLink()]}
					>
						<ChevronUpIcon size={16} aria-hidden="true" />
					</a>
				) : (
					<span aria-hidden="true" mix={[barIconLink(), raw({ opacity: 0.35 })]}>
						<ChevronUpIcon size={16} />
					</span>
				)}
				{older ? (
					<a
						href={context.href(older.path)}
						aria-label={`Older ${singular}: ${older.title}`}
						mix={[barIconLink()]}
					>
						<ChevronDownIcon size={16} aria-hidden="true" />
					</a>
				) : (
					<span aria-hidden="true" mix={[barIconLink(), raw({ opacity: 0.35 })]}>
						<ChevronDownIcon size={16} />
					</span>
				)}
			</div>
		);
	};
}

namespace Welcome {
	export interface Props {
		context: DemoBlogContext;
		/** The post the blog leads with, on the feed's first page. */
		featured: DemoBlogPost | null;
	}
}

/**
 * The detail pane beside "All": who writes the blog, the post it leads with, what was
 * published lately and the monthly letter, so the shell never shows an empty pane.
 */
function Welcome(handle: Handle<Welcome.Props>) {
	return () => {
		let { context } = handle.props;
		let { author, name } = context.site;
		let featured = handle.props.featured ?? context.posts.find((post) => post.featured) ?? null;
		let first = context.posts.at(-1)?.date.slice(0, 4);
		return (
			<Sheet>
				<div data-slot="overtone-welcome" mix={[vstack({ gap: 8, align: "stretch" })]}>
					<div mix={[vstack({ gap: 4, align: "stretch" })]}>
						<Waveform />
						<PageHeading
							eyebrow="Welcome"
							title={name}
							lead={`${author.name} writes about sound in the browser: Web Audio, AudioWorklet, latency and the maths under them. ${context.posts.length} posts since ${first}, in five sections.`}
						/>
					</div>

					{featured ? <Featured context={context} post={featured} /> : null}

					<section aria-labelledby="overtone-recent" mix={[vstack({ gap: 3, align: "stretch" })]}>
						<h2 id="overtone-recent" mix={[sectionHeading()]}>
							Recently
						</h2>
						<Timeline>
							{context.posts.slice(0, RECENT_COUNT).map((post) => (
								<Timeline.Event
									key={post.path}
									tone={post.kind === "articles" ? "brand" : "neutral"}
								>
									<Timeline.Icon>
										<KindIcon kind={post.kind} />
									</Timeline.Icon>
									<Timeline.Line>
										<Timeline.Actor>{author.name.split(" ")[0]}</Timeline.Actor>
										<Timeline.Description>
											{verbFor(context, post)}{" "}
											<a href={context.href(post.path)} mix={[quietLink()]}>
												{post.title}
											</a>
										</Timeline.Description>
										<Timeline.Time>
											<PostDate date={post.date} style="day" />
										</Timeline.Time>
									</Timeline.Line>
								</Timeline.Event>
							))}
						</Timeline>
					</section>

					<AuthorAbout context={context} links variant="tinted" />
				</div>
			</Sheet>
		);
	};
}

/** What publishing a post of its kind is called in the activity: "wrote an essay". */
function verbFor(context: DemoBlogContext, post: DemoBlogPost): string {
	let layout = layoutOf(context, post);
	if (layout === "bookmark") return "saved";
	if (layout === "term") return "defined";
	if (layout === "note") return "noted";
	return post.kind === "tutorials" ? "published a guide," : "wrote";
}

namespace Featured {
	export interface Props {
		context: DemoBlogContext;
		post: DemoBlogPost;
	}
}

/** The post the blog leads with, on the brand's tinted surface. */
function Featured(handle: Handle<Featured.Props>) {
	return () => {
		let { context, post } = handle.props;
		return (
			<HeadingScope level={2}>
				<PostEntry
					featured
					data-slot="overtone-featured"
					mix={[
						raw({
							"--ui-post-entry-featured-edge-width": "1px",
							"--ui-post-entry-featured-edge-color": "var(--ui-brand-border)",
							"--ui-post-entry-kind-letter-spacing": "0.04em",
						}),
					]}
				>
					<PostEntry.Kind>Featured {kindLabel(context, post).toLowerCase()}</PostEntry.Kind>
					<PostEntry.Title>
						<PostEntry.TitleLink href={context.href(post.path)}>{post.title}</PostEntry.TitleLink>
					</PostEntry.Title>
					<PostEntry.Lead>{post.description}</PostEntry.Lead>
					<PostEntry.Meta>
						<PostEntry.Date date={post.date} format={{ dateStyle: "long" }} />
						<span>{post.minutes} min read</span>
						{post.tags.length > 0 ? <PostTags context={context} tags={post.tags} /> : null}
					</PostEntry.Meta>
				</PostEntry>
			</HeadingScope>
		);
	};
}

namespace SectionOverview {
	export interface Props {
		context: DemoBlogContext;
		kind: string;
	}
}

/**
 * The detail pane beside one section's list: what the section collects, its newest post, its
 * series in order and its topics, with a pointer to the list for the rest.
 */
function SectionOverview(handle: Handle<SectionOverview.Props>) {
	return () => {
		let { context, kind } = handle.props;
		let entry = context.site.kinds[kind];
		let posts = postsOfKind(context, kind);
		let latest = posts[0];
		let series = [...new Set(posts.flatMap((post) => (post.series ? [post.series] : [])))];
		let tags = [...new Set(posts.flatMap((post) => post.tags))].sort();
		return (
			<Sheet>
				<div data-slot="overtone-section" mix={[vstack({ gap: 8, align: "stretch" })]}>
					<PageHeading
						eyebrow={
							<>
								<KindIcon kind={kind} size={14} /> Section
							</>
						}
						title={entry?.label ?? kind}
						lead={entry?.description}
					>
						<p mix={[m(0), text("sm"), fg("neutral.muted")]}>
							{posts.length} {posts.length === 1 ? "post" : "posts"}
							{latest ? (
								<>
									, the latest on <PostDate date={latest.date} style="long" />
								</>
							) : null}
						</p>
					</PageHeading>

					{latest ? (
						<section aria-labelledby="overtone-latest" mix={[vstack({ gap: 3, align: "stretch" })]}>
							<h2 id="overtone-latest" mix={[sectionHeading()]}>
								Latest
							</h2>
							<HeadingScope level={3}>
								<PostEntry
									layout="stack"
									mix={[
										raw({
											padding: "1rem 1.25rem",
											borderRadius: "var(--ui-radius-lg)",
											border: "1px solid var(--ui-neutral-border)",
										}),
									]}
								>
									<PostEntry.Title>
										<PostEntry.TitleLink href={context.href(latest.path)}>
											{latest.title}
										</PostEntry.TitleLink>
									</PostEntry.Title>
									<PostEntry.Lead>{latest.description}</PostEntry.Lead>
									<PostEntry.Meta>
										<PostEntry.Date date={latest.date} />
										{latest.url ? <span>{linkHost(latest.url)}</span> : null}
									</PostEntry.Meta>
								</PostEntry>
							</HeadingScope>
						</section>
					) : null}

					{series.map((name) => {
						let parts = listSeries(context.posts, name);
						return (
							<SeriesNav key={name} total={parts.length}>
								<SeriesNav.Header>
									<SeriesNav.Label>Series</SeriesNav.Label>
									<SeriesNav.Title href={context.href(parts[0]?.path)}>{name}</SeriesNav.Title>
								</SeriesNav.Header>
								<SeriesParts context={context} series={name} parts={parts} />
							</SeriesNav>
						);
					})}

					{tags.length > 0 ? (
						<section aria-labelledby="overtone-topics" mix={[vstack({ gap: 3, align: "stretch" })]}>
							<h2 id="overtone-topics" mix={[sectionHeading()]}>
								Topics in {entry?.label ?? kind}
							</h2>
							<PostTags context={context} tags={tags} />
						</section>
					) : null}

					<p
						mix={[
							m(0),
							text("sm"),
							fg("neutral.muted"),
							raw({
								paddingBlockStart: "1rem",
								borderBlockStart: "1px solid var(--ui-neutral-border)",
							}),
						]}
					>
						Pick a post from the list to open it here. With a keyboard,{" "}
						<kbd mix={[kbdStyle()]}>j</kbd> and <kbd mix={[kbdStyle()]}>k</kbd> step through the
						list.
					</p>
				</div>
			</Sheet>
		);
	};
}

/** A key cap inside running text, for the list's keyboard hint. */
function kbdStyle() {
	return raw({
		display: "inline-block",
		minInlineSize: "1.4em",
		padding: "0 0.3em",
		borderRadius: "0.25rem",
		border: "1px solid var(--ui-neutral-border)",
		borderBlockEndWidth: "2px",
		fontFamily: "var(--ui-font-mono)",
		fontSize: "0.8em",
		textAlign: "center",
	});
}

namespace SeriesParts {
	export interface Props {
		context: DemoBlogContext;
		series: string;
		/** Every part in order. */
		parts: DemoBlogPost[];
		/** The path of the part being read, marked and unlinked. */
		current?: string;
	}
}

/** A series' parts in order, each named without the series' own title in front. */
function SeriesParts(handle: Handle<SeriesParts.Props>) {
	return () => {
		let { context, current, parts, series } = handle.props;
		return (
			<SeriesNav.Parts>
				{parts.map((part) => (
					<SeriesNav.Part
						key={part.path}
						href={context.href(part.path)}
						current={part.path === current}
					>
						{part.title.replace(`${series}: `, "")}
					</SeriesNav.Part>
				))}
			</SeriesNav.Parts>
		);
	};
}

namespace AuthorAbout {
	export interface Props {
		context: DemoBlogContext;
		/** Lists the author's profiles elsewhere under the bio. */
		links?: boolean;
		/** @default "plain" */
		variant?: "plain" | "tinted";
	}
}

/** The author's card with the monthly letter's sign-up across its foot. */
function AuthorAbout(handle: Handle<AuthorAbout.Props>) {
	return () => {
		let { context, links = false, variant } = handle.props;
		let { author } = context.site;
		return (
			<AuthorCard variant={variant}>
				<AuthorCard.Portrait>
					<Portrait initials={author.initials} size={3} />
				</AuthorCard.Portrait>
				<AuthorCard.Details>
					<AuthorCard.Name href={context.href("about")}>{author.name}</AuthorCard.Name>
					<AuthorCard.Subtitle>{author.role}</AuthorCard.Subtitle>
					<AuthorCard.Bio>{author.bio}</AuthorCard.Bio>
					{links ? (
						<AuthorCard.Links>
							{author.links.map((link) => (
								<AuthorCard.Link key={link.href} href={link.href}>
									{link.label}
								</AuthorCard.Link>
							))}
						</AuthorCard.Links>
					) : null}
				</AuthorCard.Details>
				<AuthorCard.Footer>
					<Newsletter action={context.href(SUBSCRIBE_PAGE)} label="Get the monthly letter" />
				</AuthorCard.Footer>
			</AuthorCard>
		);
	};
}

namespace PostDetail {
	export interface Props {
		view: DemoBlogPostView;
		context: DemoBlogContext;
	}
}

/**
 * One post in the detail pane. An essay or a guide gets the reading layout with its outline,
 * which folds into a sticky bar under the title bar in a pane narrower than its rail needs.
 */
function PostDetail(handle: Handle<PostDetail.Props>) {
	return () => {
		let { context, view } = handle.props;
		let layout = layoutOf(context, view.article.post);
		return (
			<div mix={[raw({ padding: "1.5rem 1.5rem 4rem" })]}>
				<ArticleLayout
					data-layout={layout}
					measure={ARTICLE_MEASURE}
					stickyTop={BAR_HEIGHT}
					outline={layout === "article" ? view.article.toc : undefined}
				>
					<ArticleLayout.Header>
						<PostHeader view={view} context={context} />
					</ArticleLayout.Header>
					<ArticleLayout.Bar>Contents</ArticleLayout.Bar>
					<ArticleLayout.Body>
						<PostBody document={view.article.document} size="1.0625rem" />
					</ArticleLayout.Body>
					<ArticleLayout.Footer>
						<PostFooter view={view} context={context} />
					</ArticleLayout.Footer>
					<ArticleLayout.Rail>
						<ArticleLayout.Outline>On this page</ArticleLayout.Outline>
					</ArticleLayout.Rail>
				</ArticleLayout>
			</div>
		);
	};
}

/**
 * The post's title block, shaped by its kind: the kind and date, the title, a lead for all but
 * a note, the way out for a bookmark, the byline, and the series it belongs to.
 */
function PostHeader(handle: Handle<PostDetail.Props>) {
	return () => {
		let { context, view } = handle.props;
		let { post } = view.article;
		let layout = layoutOf(context, post);
		let author = context.site.author;
		return (
			<div mix={[vstack({ gap: 5, align: "stretch" })]}>
				<div mix={[vstack({ gap: 3, align: "stretch" })]}>
					<p mix={[eyebrowStyle()]}>
						<KindIcon kind={post.kind} size={14} />
						{kindLabel(context, post)}
					</p>
					<h1
						mix={[
							m(0),
							raw({
								fontSize:
									layout === "note" || layout === "term"
										? "clamp(1.5rem, 1.25rem + 0.9vw, 1.75rem)"
										: "clamp(1.75rem, 1.35rem + 1.5vw, 2.25rem)",
								letterSpacing: "-0.02em",
								textWrap: "balance",
							}),
							leading("tight"),
							fg("neutral.emphasis"),
						]}
					>
						{post.title}
					</h1>
					{layout === "note" ? null : (
						<p
							mix={[
								m(0),
								raw({ fontSize: layout === "term" ? "1.125rem" : "1.0625rem" }),
								leading("relaxed"),
								layout === "term" ? fg("neutral.emphasis") : fg("neutral"),
							]}
						>
							{post.description}
						</p>
					)}
					{layout === "bookmark" && post.url ? (
						<div mix={[hstack({ gap: 3, align: "center" }), raw({ flexWrap: "wrap" })]}>
							<LinkButton href={post.url} rel="noreferrer" color="brand" size="sm">
								Open the page
								<ArrowUpRightIcon size={16} aria-hidden="true" />
							</LinkButton>
							<LinkHost href={post.url} variant="chip" />
						</div>
					) : null}
					<PostByline dateStyle="long">
						<PostByline.Portrait>
							<Portrait initials={author.initials} size={2} />
						</PostByline.Portrait>
						<PostByline.Author href={context.href("about")}>{author.name}</PostByline.Author>
						<PostByline.Facts>
							<PostByline.Date date={post.date} />
							{post.updated === undefined ? null : <PostByline.Updated date={post.updated} />}
							{layout === "article" ? <PostByline.Minutes minutes={post.minutes} /> : null}
						</PostByline.Facts>
					</PostByline>
				</div>
				{view.series.length > 0 && post.series !== undefined ? (
					<SeriesNav current={post.part} total={view.series.length}>
						<p mix={[m(0), text("sm"), fg("neutral.muted")]}>
							Part {post.part} of {view.series.length} in{" "}
							<span mix={[fg("neutral.emphasis"), weight("semibold")]}>{post.series}</span>
						</p>
						<SeriesParts
							context={context}
							series={post.series}
							parts={view.series}
							current={post.path}
						/>
					</SeriesNav>
				) : null}
			</div>
		);
	};
}

/**
 * What closes a post: its topics, the author and the letter after an essay, the posts on
 * either side of it across every section, and related posts.
 */
function PostFooter(handle: Handle<PostDetail.Props>) {
	return () => {
		let { context, view } = handle.props;
		let { post } = view.article;
		return (
			<div mix={[vstack({ gap: 6, align: "stretch" })]}>
				{post.tags.length > 0 ? (
					<div
						mix={[
							hstack({ gap: 2, align: "baseline" }),
							raw({ flexWrap: "wrap" }),
							text("sm"),
							fg("neutral.muted"),
						]}
					>
						Filed under <PostTags context={context} tags={post.tags} />
					</div>
				) : null}
				{post.kind === "articles" ? <AuthorAbout context={context} /> : null}
				<Pager aria-label="More posts" mix={[raw({ "--ui-pager-link-inline-size": "100%" })]}>
					{view.older ? (
						<Pager.Previous href={context.href(view.older.path)}>
							<Pager.Caption>{`Older · ${kindLabel(context, view.older)}`}</Pager.Caption>
							<Pager.Label>{view.older.title}</Pager.Label>
						</Pager.Previous>
					) : null}
					{view.newer ? (
						<Pager.Next href={context.href(view.newer.path)}>
							<Pager.Caption>{`Newer · ${kindLabel(context, view.newer)}`}</Pager.Caption>
							<Pager.Label>{view.newer.title}</Pager.Label>
						</Pager.Next>
					) : null}
				</Pager>
				{view.related.length > 0 ? (
					<section
						aria-labelledby="overtone-related"
						data-slot="overtone-related"
						mix={[vstack({ gap: 2, align: "stretch" })]}
					>
						<h2 id="overtone-related" mix={[sectionHeading()]}>
							Related
						</h2>
						<PostRows posts={view.related} context={context} mixed stepped={false} />
					</section>
				) : null}
			</div>
		);
	};
}

namespace TagOverview {
	export interface Props {
		tag: string;
		posts: DemoBlogPost[];
		context: DemoBlogContext;
	}
}

/** The detail pane beside a topic's list: what the topic covers, its count per section, the rest. */
function TagOverview(handle: Handle<TagOverview.Props>) {
	return () => {
		let { context, posts, tag } = handle.props;
		let counts = countKinds(context.site, posts);
		let others = countTags(context.posts).filter((entry) => entry.tag !== tag);
		return (
			<Sheet>
				<div mix={[vstack({ gap: 8, align: "stretch" })]}>
					<PageHeading eyebrow="Topic" title={`#${tag}`} lead={context.site.tags[tag]}>
						<ul
							data-slot="overtone-tag-counts"
							mix={[
								m(0),
								p(0),
								listStyle("none"),
								hstack({ gap: 4, align: "center" }),
								raw({ flexWrap: "wrap" }),
								text("sm"),
								fg("neutral.muted"),
							]}
						>
							{counts.map((entry) => (
								<li key={entry.kind} mix={[hstack({ gap: 1.5, align: "center" })]}>
									<KindIcon kind={entry.kind} size={14} />
									{countLabel(entry.count, context.site.kinds[entry.kind]?.singular ?? entry.kind)}
								</li>
							))}
						</ul>
					</PageHeading>
					<section
						aria-labelledby="overtone-other-topics"
						mix={[vstack({ gap: 3, align: "stretch" })]}
					>
						<h2 id="overtone-other-topics" mix={[sectionHeading()]}>
							Other topics
						</h2>
						<TopicCloud context={context} label="Other topics" tags={others} />
					</section>
				</div>
			</Sheet>
		);
	};
}

/** A count and the noun it counts, as in "1 guide" or "2 essays". */
function countLabel(count: number, singular: string): string {
	return `${count} ${singular.toLowerCase()}${count === 1 ? "" : "s"}`;
}

namespace ArchivePage {
	export interface Props {
		posts: DemoBlogPost[];
		type: string | null;
		context: DemoBlogContext;
	}
}

/** Every post by year, one dense line each, narrowed by section like the sidebar narrows a list. */
function ArchivePage(handle: Handle<ArchivePage.Props>) {
	return () => {
		let { context, posts, type } = handle.props;
		let groups = groupByYear(posts);
		return (
			<Sheet measure="48rem">
				<PageHeading title="Archive" lead={`${posts.length} posts, newest first, one line each.`}>
					<SectionFilter
						context={context}
						type={type}
						href={(kind) =>
							kind === null
								? context.href(ARCHIVE_PAGE)
								: `${context.href(ARCHIVE_PAGE)}?type=${kind}`
						}
					/>
				</PageHeading>
				<ArchiveList
					mix={[
						raw({
							"--ui-archive-list-kind-fg": "var(--ui-brand-fg)",
							"--ui-archive-list-kind-font-size": "0.6875rem",
							"--ui-archive-list-kind-letter-spacing": "0.04em",
							"--ui-archive-list-title-font-size": "0.9375rem",
							"--ui-archive-list-scroll-margin": BAR_HEIGHT,
						}),
					]}
				>
					{groups.length > 1 ? (
						<ArchiveList.Jump aria-label="Years">
							{groups.map((group) => (
								<ArchiveList.JumpLink key={group.year} href={`#year-${group.year}`}>
									{group.year}
								</ArchiveList.JumpLink>
							))}
						</ArchiveList.Jump>
					) : null}
					{groups.map((group) => (
						<ArchiveList.Group key={group.year} id={`year-${group.year}`}>
							<ArchiveList.Heading>
								{group.year}{" "}
								<ArchiveList.Count>
									{group.posts.length === 1 ? "1 post" : `${group.posts.length} posts`}
								</ArchiveList.Count>
							</ArchiveList.Heading>
							<ArchiveList.Entries>
								{group.posts.map((post) => (
									<ArchiveList.Entry key={post.path}>
										<ArchiveList.Day date={post.date} />
										<ArchiveList.Kind>{kindLabel(context, post)}</ArchiveList.Kind>
										<ArchiveList.Main>
											<ArchiveList.Title href={context.href(post.path)}>
												{post.title}
											</ArchiveList.Title>
										</ArchiveList.Main>
									</ArchiveList.Entry>
								))}
							</ArchiveList.Entries>
						</ArchiveList.Group>
					))}
				</ArchiveList>
			</Sheet>
		);
	};
}

namespace TagsPage {
	export interface Props {
		tags: Array<{ tag: string; count: number }>;
		context: DemoBlogContext;
	}
}

/** Every topic weighted by how much is written about it, then each with what it covers. */
function TagsPage(handle: Handle<TagsPage.Props>) {
	return () => {
		let { context, tags } = handle.props;
		return (
			<Sheet>
				<PageHeading title="Topics" lead="What Overtone keeps coming back to." />
				<div mix={[vstack({ gap: 8, align: "stretch" })]}>
					<TopicCloud
						context={context}
						label="Topics"
						scale={1.15}
						tags={[...tags].sort((a, b) => a.tag.localeCompare(b.tag))}
					/>
					<ul data-slot="overtone-topic-list" mix={[m(0), p(0), listStyle("none")]}>
						{tags.map(({ count, tag }) => (
							<li
								key={tag}
								mix={[
									vstack({ gap: 1, align: "stretch" }),
									raw({
										paddingBlock: "0.875rem",
										borderBlockEnd: "1px solid var(--ui-neutral-border)",
									}),
								]}
							>
								<p mix={[m(0), hstack({ gap: 3, align: "baseline" })]}>
									<a
										href={context.href(`${TAGS_PAGE}/${tag}`)}
										mix={[quietLink(), weight("semibold"), raw({ textDecoration: "none" })]}
									>
										#{tag}
									</a>
									<span mix={[text("sm"), fg("neutral.muted")]}>
										{count} {count === 1 ? "post" : "posts"}
									</span>
								</p>
								{context.site.tags[tag] ? (
									<p mix={[m(0), text("sm"), fg("neutral")]}>{context.site.tags[tag]}</p>
								) : null}
							</li>
						))}
					</ul>
				</div>
			</Sheet>
		);
	};
}

namespace SearchPage {
	export interface Props {
		view: Extract<DemoBlogView, { view: "search" }>;
		context: DemoBlogContext;
	}
}

/** Search over every post, its results as the list's own rows and narrowed by section. */
function SearchPage(handle: Handle<SearchPage.Props>) {
	return () => {
		let { context, view } = handle.props;
		let query = view.query.trim();
		let searchHref = (kind: string | null) => {
			let params = new URLSearchParams({ q: view.query });
			if (kind !== null) params.set("type", kind);
			return `${context.href(SEARCH_PAGE)}?${params}`;
		};
		return (
			<Sheet>
				<PageHeading title="Search">
					<SearchForm context={context} query={view.query} type={view.type} />
				</PageHeading>
				{query === "" ? (
					<div mix={[vstack({ gap: 3, align: "stretch" })]}>
						<p mix={[m(0), fg("neutral")]}>
							Search every essay, guide, note, bookmark and glossary term by any word in it, or
							start from a topic.
						</p>
						<TopicCloud context={context} label="Topics" tags={countTags(context.posts)} />
					</div>
				) : (
					<div data-slot="overtone-results" mix={[vstack({ gap: 4, align: "stretch" })]}>
						<SectionFilter
							context={context}
							type={view.type}
							posts={view.matches}
							href={searchHref}
						/>
						<p role="status" mix={[m(0), text("sm"), fg("neutral.muted")]}>
							{view.results.length === 0
								? `Nothing matches “${query}”. Try a shorter word, or browse the topics.`
								: `${view.results.length} ${view.results.length === 1 ? "post matches" : "posts match"} “${query}”.`}
						</p>
						<PostRows posts={view.results} context={context} mixed stepped={false} />
					</div>
				)}
			</Sheet>
		);
	};
}

/** Who writes the blog, in their own words, with where else to find them. */
function AboutPage(handle: Handle<ContextProps.Props>) {
	return () => {
		let { context } = handle.props;
		let { author } = context.site;
		return (
			<Sheet measure="38rem">
				<header mix={[vstack({ gap: 3, align: "start" }), raw({ paddingBlockEnd: "1.5rem" })]}>
					<Portrait initials={author.initials} size={4.5} />
					<h1
						mix={[
							m(0),
							raw({ fontSize: "2rem", letterSpacing: "-0.02em" }),
							fg("neutral.emphasis"),
						]}
					>
						Hi, I'm {author.name.split(" ")[0]}
					</h1>
					<p mix={[m(0), fg("neutral.muted")]}>{author.role}</p>
				</header>
				<Typeset preset="reading" size="1.0625rem" mix={[m(0)]}>
					{context.site.about()}
				</Typeset>
				<ul
					mix={[
						m(0),
						p(0),
						listStyle("none"),
						hstack({ gap: 4, align: "center" }),
						raw({ flexWrap: "wrap", paddingBlockStart: "2rem" }),
						text("sm"),
					]}
				>
					{author.links.map((link) => (
						<li key={link.href}>
							<a href={link.href} rel="me noreferrer" mix={[quietLink()]}>
								{link.label} ↗
							</a>
						</li>
					))}
					<li>
						<a href={context.href(FEED_PAGE)} mix={[quietLink()]}>
							RSS feed
						</a>
					</li>
				</ul>
			</Sheet>
		);
	};
}

namespace SubscribePage {
	export interface Props {
		sent: boolean;
		context: DemoBlogContext;
	}
}

/** The newsletter's page: what a reader gets, the form, and the confirmation it lands on. */
function SubscribePage(handle: Handle<SubscribePage.Props>) {
	return () => {
		let { context, sent } = handle.props;
		return (
			<Sheet measure="36rem">
				<PageHeading
					eyebrow="Newsletter"
					title="Overtone, monthly"
					lead="One email at the start of each month with everything published in the last, each post with a line on why it matters. No tracking pixels, and one click to leave."
				/>
				{sent ? (
					<Callout kind="tip" data-slot="subscribe-confirmation">
						<Callout.Title>Almost there</Callout.Title>
						Check your inbox for a confirmation link. Nothing was sent, since Overtone is a demo,
						but this is where a real sign-up lands.
					</Callout>
				) : (
					<Newsletter action={context.href(SUBSCRIBE_PAGE)} />
				)}
				<p mix={[m(0), raw({ paddingBlockStart: "1.5rem" }), text("sm"), fg("neutral")]}>
					Prefer a feed reader?{" "}
					<a href={context.href(FEED_PAGE)} mix={[quietLink()]}>
						Subscribe to the RSS feed
					</a>
					.
				</p>
			</Sheet>
		);
	};
}

namespace NotFoundPage {
	export interface Props {
		path: string;
		context: DemoBlogContext;
	}
}

/**
 * A missing address: what was asked for, a search box filled with the words in it, and the
 * posts those words match, or the latest posts when nothing does.
 */
function NotFoundPage(handle: Handle<NotFoundPage.Props>) {
	return () => {
		let { context, path } = handle.props;
		let guess = (path.split("/").filter(Boolean).at(-1) ?? "").replace(/[-_]+/g, " ");
		let matches = searchPosts(context.posts, guess).slice(0, 4);
		return (
			<Sheet>
				<PageHeading
					eyebrow="404"
					title="Nothing plays at this address"
					lead="There is no post here. It may have moved, or the link has a typo."
				>
					<p
						mix={[
							m(0),
							text("sm"),
							fg("neutral.muted"),
							raw({ fontFamily: "var(--ui-font-mono)", overflowWrap: "anywhere" }),
						]}
					>
						{path}
					</p>
					<SearchForm context={context} query={matches.length > 0 ? guess : undefined} />
				</PageHeading>
				<section
					aria-labelledby="overtone-suggestions"
					mix={[vstack({ gap: 3, align: "stretch" })]}
				>
					<h2 id="overtone-suggestions" mix={[sectionHeading()]}>
						{matches.length > 0 ? "Maybe you meant" : "The latest instead"}
					</h2>
					<PostRows
						posts={matches.length > 0 ? matches : context.posts.slice(0, 4)}
						context={context}
						mixed
						stepped={false}
					/>
				</section>
				<p mix={[m(0), raw({ paddingBlockStart: "1.5rem" }), text("sm")]}>
					<a href={context.href()} mix={[quietLink()]}>
						Back to all posts
					</a>
				</p>
			</Sheet>
		);
	};
}
