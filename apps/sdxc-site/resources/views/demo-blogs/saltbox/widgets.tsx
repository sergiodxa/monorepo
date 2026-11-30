/**
 * Saltbox's sidebar widgets: search, the author, the most read posts, recent comments,
 * categories with counts, a tag cloud sized by use, archives by month, a blogroll and the
 * ways to subscribe. Each is a titled section, so the sidebar reads as landmarks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { MailIcon, MessageSquareIcon, RssIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { fg } from "@sdxc/u/color";
import { listStyle, raw } from "@sdxc/u/general";
import { gap, hstack, vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { hover } from "@sdxc/u/state";
import { leading, text, weight } from "@sdxc/u/typography";
import { LinkButton, RankedList } from "@sdxc/ui";
import { AuthorCard, TagCloud, Widget } from "@sdxc/ui/blog";

import type { DemoBlogContext } from "~/resources/views/demo-blogs";

import { countKinds, countTags } from "~/app/services/demo-blogs";
import {
	ABOUT_PAGE,
	ARCHIVE_PAGE,
	FEED_PAGE,
	SUBSCRIBE_PAGE,
	TAGS_PAGE,
} from "~/resources/views/demo-blogs";
import {
	BLOGROLL,
	mostRead,
	readsOf,
	recentComments,
} from "~/resources/views/demo-blogs/saltbox/community";
import { SearchForm, textLink } from "~/resources/views/demo-blogs/saltbox/parts";

/** How many entries the Most read and Recent comments widgets list. */
const LIST_COUNT = 5;

namespace ContextProps {
	export interface Props {
		context: DemoBlogContext;
	}
}

/** The sidebar most pages show, every widget in the order a classic blog stacks them. */
export function StandardSidebar(handle: Handle<ContextProps.Props>) {
	return () => {
		let { context } = handle.props;
		return (
			<>
				<SearchWidget context={context} />
				<AboutWidget context={context} />
				<PopularWidget context={context} />
				<RecentCommentsWidget context={context} />
				<CategoriesWidget context={context} />
				<TagCloudWidget context={context} />
				<ArchivesWidget context={context} />
				<BlogrollWidget />
				<SubscribeWidget context={context} />
			</>
		);
	};
}

/** The search box. */
export function SearchWidget(handle: Handle<ContextProps.Props>) {
	return () => (
		<Widget data-slot="search-widget">
			<Widget.Heading>Search</Widget.Heading>
			<SearchForm context={handle.props.context} id="sidebar-search" />
		</Widget>
	);
}

/**
 * The author's portrait, name and role, then the bio across the widget's width and a link
 * on to the about page.
 */
export function AboutWidget(handle: Handle<ContextProps.Props>) {
	return () => {
		let { href, site } = handle.props.context;
		return (
			<Widget data-slot="about-widget">
				<Widget.Heading>About the author</Widget.Heading>
				<AuthorCard
					aria-label={site.author.name}
					mix={[raw({ paddingBlockStart: 0, "--ui-author-card-rule-width": "0" }), gap(3)]}
				>
					<AuthorCard.Portrait initials={site.author.initials} />
					<AuthorCard.Details>
						<AuthorCard.Name>{site.author.name}</AuthorCard.Name>
						<AuthorCard.Subtitle>{site.author.role}</AuthorCard.Subtitle>
					</AuthorCard.Details>
					<AuthorCard.Footer mix={[vstack({ gap: 3, align: "stretch" })]}>
						<p
							mix={[
								m(0),
								fg("neutral"),
								raw({
									fontFamily: "var(--demo-blog-reading-font)",
									fontSize: "0.96875rem",
									lineHeight: 1.6,
								}),
							]}
						>
							{site.author.bio}
						</p>
						<p mix={[m(0), text("sm")]}>
							<a href={href(ABOUT_PAGE)} mix={[textLink(), weight("semibold")]}>
								More about me <span aria-hidden="true">→</span>
							</a>
						</p>
					</AuthorCard.Footer>
				</AuthorCard>
			</Widget>
		);
	};
}

/** The posts read most, ranked, each with its read count. */
export function PopularWidget(handle: Handle<ContextProps.Props>) {
	return () => {
		let { href, posts } = handle.props.context;
		return (
			<Widget data-slot="popular-widget">
				<Widget.Heading>Most read</Widget.Heading>
				<RankedList
					mix={[
						raw({
							"--ui-ranked-list-number-fg": "var(--ui-brand-fg)",
						}),
					]}
				>
					{mostRead(posts, LIST_COUNT).map((post) => (
						<RankedList.Item key={post.path}>
							<RankedList.Label href={href(post.path)} mix={[textLink(), weight("medium")]}>
								{post.title}
							</RankedList.Label>
							<RankedList.Value>
								{readsOf(post).toLocaleString("en-US")}
								<span mix={[visuallyHidden()]}> reads</span>
							</RankedList.Value>
						</RankedList.Item>
					))}
				</RankedList>
			</Widget>
		);
	};
}

/**
 * The newest comments across the blog as "Name on Post", each linking straight to the
 * comment, so a reader can follow a conversation from any page.
 */
export function RecentCommentsWidget(handle: Handle<ContextProps.Props>) {
	return () => {
		let { href, posts } = handle.props.context;
		return (
			<Widget data-slot="recent-comments-widget">
				<Widget.Heading>Recent comments</Widget.Heading>
				<ul mix={[m(0), p(0), listStyle(), vstack({ gap: 3, align: "stretch" })]}>
					{recentComments(posts, LIST_COUNT).map(({ comment, post }) => (
						<li key={comment.id} mix={[hstack({ gap: 2, align: "start" })]}>
							<MessageSquareIcon
								size={16}
								aria-hidden="true"
								mix={[fg("neutral.muted"), raw({ flexShrink: 0, marginBlockStart: "0.2rem" })]}
							/>
							<span mix={[text("sm"), fg("neutral"), leading("snug")]}>
								<span mix={[weight("semibold"), fg("neutral.emphasis")]}>{comment.author}</span> on{" "}
								<a href={`${href(post.path)}#${comment.id}`} mix={[textLink()]}>
									{post.title}
								</a>
							</span>
						</li>
					))}
				</ul>
			</Widget>
		);
	};
}

/** Every kind with its post count, each narrowing the home feed with `?type=`. */
export function CategoriesWidget(handle: Handle<ContextProps.Props>) {
	return () => {
		let { context } = handle.props;
		return (
			<Widget data-slot="categories-widget">
				<Widget.Heading>Categories</Widget.Heading>
				<ul mix={[m(0), p(0), listStyle(), vstack({ gap: 0, align: "stretch" })]}>
					{countKinds(context.site, context.posts).map((entry) => (
						<li
							key={entry.kind}
							mix={[raw({ borderBlockEnd: "1px dotted var(--ui-neutral-border-hover)" })]}
						>
							<a
								href={`${context.href()}?type=${entry.kind}`}
								mix={[
									hstack({ gap: 2, align: "baseline", justify: "between" }),
									raw({ paddingBlock: "0.45rem", textDecoration: "none" }),
									fg("neutral.emphasis"),
									hover(fg("brand")),
								]}
							>
								<span>{context.site.kinds[entry.kind]?.label ?? entry.kind}</span>
								<span
									mix={[
										text("sm"),
										fg("neutral.muted"),
										raw({ fontVariantNumeric: "tabular-nums" }),
									]}
								>
									{entry.count}
								</span>
							</a>
						</li>
					))}
				</ul>
			</Widget>
		);
	};
}

/** Every tag, larger the more posts carry it, with its count beside it. */
export function TagCloudWidget(handle: Handle<ContextProps.Props>) {
	return () => {
		let { context } = handle.props;
		return (
			<Widget data-slot="tag-cloud">
				<Widget.Heading>Tags</Widget.Heading>
				<SaltboxTagCloud context={context} counts={countTags(context.posts)} />
				<p mix={[m(0), text("sm")]}>
					<a href={context.href(TAGS_PAGE)} mix={[textLink()]}>
						All topics <span aria-hidden="true">→</span>
					</a>
				</p>
			</Widget>
		);
	};
}

namespace SaltboxTagCloud {
	export interface Props extends ContextProps.Props {
		/** How many posts carry each tag, in any order. */
		counts: Array<{ tag: string; count: number }>;
		/** Scales every size up, for a page where the cloud is the content. @default 1 */
		scale?: number;
	}
}

/**
 * Every tag alphabetically in the brand red, sized nearly continuously by how many posts
 * carry it, with the count read out to screen readers only.
 */
export function SaltboxTagCloud(handle: Handle<SaltboxTagCloud.Props>) {
	return () => {
		let { context, counts, scale } = handle.props;
		let values = counts.map((entry) => entry.count);
		let range =
			values.length === 0 ? undefined : { least: Math.min(...values), most: Math.max(...values) };
		return (
			<TagCloud
				range={range}
				steps={24}
				scale={scale}
				mix={[
					raw({
						"--ui-tag-cloud-link-fg": "var(--ui-brand-fg)",
						"--ui-tag-cloud-link-hover-fg": "var(--ui-brand-fg)",
					}),
				]}
			>
				{[...counts]
					.sort((a, b) => a.tag.localeCompare(b.tag))
					.map((entry) => (
						<TagCloud.Tag
							key={entry.tag}
							href={context.href(`${TAGS_PAGE}/${encodeURIComponent(entry.tag)}`)}
							count={entry.count}
						>
							{entry.tag}
							<TagCloud.CountLabel>
								{" "}
								({entry.count} {entry.count === 1 ? "post" : "posts"})
							</TagCloud.CountLabel>
						</TagCloud.Tag>
					))}
			</TagCloud>
		);
	};
}

/**
 * Every month with posts, newest first, with its count. Each links to that month's heading
 * on the archive page, which names it with the same `YYYY-MM` fragment.
 */
export function ArchivesWidget(handle: Handle<ContextProps.Props>) {
	return () => {
		let { href, posts } = handle.props.context;
		let months = new Map<string, number>();
		for (let post of posts) {
			let month = post.date.slice(0, 7);
			months.set(month, (months.get(month) ?? 0) + 1);
		}
		return (
			<Widget data-slot="archives-widget">
				<Widget.Heading>Archives</Widget.Heading>
				<ul mix={[m(0), p(0), listStyle(), vstack({ gap: 1, align: "stretch" })]}>
					{[...months].map(([month, count]) => (
						<li key={month}>
							<a href={`${href(ARCHIVE_PAGE)}#${month}`} mix={[textLink()]}>
								{monthName(month)}
							</a>{" "}
							<span mix={[text("sm"), fg("neutral.muted")]}>({count})</span>
						</li>
					))}
				</ul>
			</Widget>
		);
	};
}

/**
 * Names a `YYYY-MM` month as a reader says it, read in UTC so no time zone moves it.
 *
 * @example monthName("2026-11") // "November 2026"
 */
export function monthName(month: string): string {
	return new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", {
		month: "long",
		year: "numeric",
		timeZone: "UTC",
	});
}

/** The blogs the author reads, each with a few words on what it covers. */
export function BlogrollWidget() {
	return () => (
		<Widget data-slot="blogroll-widget">
			<Widget.Heading>Blogroll</Widget.Heading>
			<ul mix={[m(0), p(0), listStyle(), vstack({ gap: 3, align: "stretch" })]}>
				{BLOGROLL.map((entry) => (
					<li key={entry.href} mix={[vstack({ gap: 0, align: "stretch" })]}>
						<a href={entry.href} rel="noreferrer" mix={[textLink(), weight("medium")]}>
							{entry.name}
						</a>
						<span mix={[text("xs"), fg("neutral.muted")]}>{entry.about}</span>
					</li>
				))}
			</ul>
		</Widget>
	);
}

/** The newsletter and the RSS feed, the two ways to hear about new posts. */
export function SubscribeWidget(handle: Handle<ContextProps.Props>) {
	return () => {
		let { href } = handle.props.context;
		return (
			<Widget data-slot="subscribe-widget">
				<Widget.Heading>Subscribe</Widget.Heading>
				<p mix={[m(0), fg("neutral"), text("sm"), leading("relaxed")]}>
					One email a month with everything new, or every post as it goes out in your feed reader.
				</p>
				<div mix={[hstack({ gap: 2, align: "center" }), raw({ flexWrap: "wrap" })]}>
					<LinkButton href={href(SUBSCRIBE_PAGE)} color="brand" size="sm">
						<MailIcon size={16} aria-hidden="true" />
						By email
					</LinkButton>
					<LinkButton href={href(FEED_PAGE)} variant="outline" size="sm">
						<RssIcon size={16} aria-hidden="true" />
						RSS feed
					</LinkButton>
				</div>
			</Widget>
		);
	};
}
