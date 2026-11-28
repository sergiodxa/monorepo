/**
 * Saltbox's sidebar widgets: search, the author, recent posts, categories with counts, a
 * tag cloud sized by use, archives by month and the ways to subscribe. Each is a titled
 * section, so the sidebar reads as a list of landmarks a reader can skip between.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { MailIcon, RssIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { listStyle, raw } from "@sdxc/u/general";
import { gap, hstack, vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { hover } from "@sdxc/u/state";
import { leading, text, weight } from "@sdxc/u/typography";
import { LinkButton } from "@sdxc/ui";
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
import { PostDate } from "~/resources/views/demo-blogs/parts";
import { SearchForm, textLink } from "~/resources/views/demo-blogs/saltbox/parts";

/** How many posts the Recent posts widget lists. */
const RECENT_COUNT = 5;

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
				<RecentWidget context={context} />
				<CategoriesWidget context={context} />
				<TagCloudWidget context={context} />
				<ArchivesWidget context={context} />
				<SubscribeWidget context={context} />
			</>
		);
	};
}

/** The search box. */
export function SearchWidget(handle: Handle<ContextProps.Props>) {
	return () => (
		<Widget heading="Search" data-slot="search-widget">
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
			<Widget heading="About the author" data-slot="about-widget">
				<AuthorCard
					name={site.author.name}
					subtitle={site.author.role}
					initials={site.author.initials}
					label={site.author.name}
					mix={[raw({ paddingBlockStart: 0, "--ui-author-card-rule-width": "0" }), gap(3)]}
				>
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
				</AuthorCard>
			</Widget>
		);
	};
}

/** The newest posts by title and date. */
export function RecentWidget(handle: Handle<ContextProps.Props>) {
	return () => {
		let { href, posts } = handle.props.context;
		return (
			<Widget heading="Recent posts" data-slot="recent-widget">
				<ul mix={[m(0), p(0), listStyle(), vstack({ gap: 3, align: "stretch" })]}>
					{posts.slice(0, RECENT_COUNT).map((post) => (
						<li key={post.path} mix={[vstack({ gap: 0, align: "stretch" })]}>
							<a href={href(post.path)} mix={[textLink(), leading("snug"), weight("medium")]}>
								{post.title}
							</a>
							<span mix={[text("xs"), fg("neutral.muted")]}>
								<PostDate date={post.date} style="long" />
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
			<Widget heading="Categories" data-slot="categories-widget">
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
			<Widget heading="Tags" data-slot="tag-cloud">
				<TagCloud
					tags={cloudTags(context, countTags(context.posts))}
					counts="hidden"
					steps={24}
					mix={[cloudLook()]}
				/>
				<p mix={[m(0), text("sm")]}>
					<a href={context.href(TAGS_PAGE)} mix={[textLink()]}>
						All topics <span aria-hidden="true">→</span>
					</a>
				</p>
			</Widget>
		);
	};
}

/** Saltbox's tag cloud: every tag in the brand red, like the rest of its text links. */
export function cloudLook() {
	return raw({
		"--ui-tag-cloud-link-fg": "var(--ui-brand-fg)",
		"--ui-tag-cloud-link-hover-fg": "var(--ui-brand-fg)",
	});
}

/**
 * Tag counts as a cloud's entries, alphabetical and each linking to the tag's page.
 *
 * @param counts How many posts carry each tag, in any order.
 */
export function cloudTags(
	context: DemoBlogContext,
	counts: Array<{ tag: string; count: number }>,
): TagCloud.Tag[] {
	return [...counts]
		.sort((a, b) => a.tag.localeCompare(b.tag))
		.map((entry) => ({
			label: entry.tag,
			href: context.href(`${TAGS_PAGE}/${encodeURIComponent(entry.tag)}`),
			count: entry.count,
		}));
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
			<Widget heading="Archives" data-slot="archives-widget">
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

/** The newsletter and the RSS feed, the two ways to hear about new posts. */
export function SubscribeWidget(handle: Handle<ContextProps.Props>) {
	return () => {
		let { href } = handle.props.context;
		return (
			<Widget heading="Subscribe" data-slot="subscribe-widget">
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
