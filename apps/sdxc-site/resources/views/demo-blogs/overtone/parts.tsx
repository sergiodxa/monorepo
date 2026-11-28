/**
 * Overtone's list and page parts: the dense row every post is listed as, with the selected
 * row drawn as a solid brand pill, and the headings, portrait and search box the detail pane's
 * pages share.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { LayersIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { listStyle, raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { m, p } from "@sdxc/u/size";
import { focusVisible, hover, when } from "@sdxc/u/state";
import { balance, leading, tracking, weight } from "@sdxc/u/typography";
import { HeadingScope, SearchField } from "@sdxc/ui";
import { SPLIT_VIEW_ITEM_ATTRIBUTE } from "@sdxc/ui/app/split-view";
import { linkHost } from "@sdxc/ui/blog/link-host";
import { NewsletterForm } from "@sdxc/ui/blog/newsletter-form";
import { PostEntry } from "@sdxc/ui/blog/post-entry";
import { TagCloud } from "@sdxc/ui/blog/tag-cloud";
import { TagList } from "@sdxc/ui/blog/tag-list";

import type { DemoBlogPost } from "~/app/services/demo-blogs";
import type { DemoBlogContext, DemoBlogLayout } from "~/resources/views/demo-blogs";

import { SEARCH_PAGE, TAGS_PAGE } from "~/resources/views/demo-blogs";
import { KIND_ICONS } from "~/resources/views/demo-blogs/overtone/frame";

/** The colour text takes on the selected row's solid pill. */
const ON_PILL = "var(--ui-brand-fg-on-solid)";

/** The selected row's quieter text, the pill's colour let through a little. */
const ON_PILL_MUTED =
	"color-mix(in oklch, var(--ui-brand-fg-on-solid) 78%, var(--ui-brand-bg-solid))";

/** The date a row's meta line shows, as in "Nov 18". */
const ROW_DATE_FORMAT: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };

/** A post's kind as one entry of it reads ("Essay"). */
export function kindLabel(context: DemoBlogContext, post: DemoBlogPost): string {
	return context.site.kinds[post.kind]?.singular ?? post.kind;
}

/** The shape a post's kind gives its row and its page, `article` when the kind names none. */
export function layoutOf(context: DemoBlogContext, post: DemoBlogPost): DemoBlogLayout {
	return context.site.kinds[post.kind]?.layout ?? "article";
}

namespace PostTags {
	export interface Props {
		context: DemoBlogContext;
		tags: string[];
	}
}

/** A post's tags as `#tag` links to each tag's page. */
export function PostTags(handle: Handle<PostTags.Props>) {
	return () => {
		let { context, tags } = handle.props;
		return (
			<TagList aria-label="Tags">
				{tags.map((tag) => (
					<TagList.Tag key={tag} href={context.href(`${TAGS_PAGE}/${tag}`)}>
						{tag}
					</TagList.Tag>
				))}
			</TagList>
		);
	};
}

namespace TopicCloud {
	export interface Props {
		context: DemoBlogContext;
		tags: Array<{ tag: string; count: number }>;
		/** The cloud's accessible name. */
		label: string;
		/** Multiplies every size step, for a page where the cloud is the content. @default 1 */
		scale?: number;
	}
}

/** Topics sized by how many posts carry each, the count shown beside the name. */
export function TopicCloud(handle: Handle<TopicCloud.Props>) {
	return () => {
		let { context, label, scale, tags } = handle.props;
		let counts = tags.map((entry) => entry.count);
		return (
			<TagCloud
				aria-label={label}
				scale={scale}
				range={
					counts.length === 0
						? undefined
						: { least: Math.min(...counts), most: Math.max(...counts) }
				}
			>
				{tags.map((entry) => (
					<TagCloud.Tag
						key={entry.tag}
						href={context.href(`${TAGS_PAGE}/${entry.tag}`)}
						count={entry.count}
					>
						{entry.tag} <TagCloud.Count />
					</TagCloud.Tag>
				))}
			</TagCloud>
		);
	};
}

namespace Newsletter {
	export interface Props {
		/** The page the sign-up posts to. */
		action: string;
		/** The field's visible label. @default "Email address" */
		label?: string;
	}
}

/** The monthly letter's sign-up: one email field and its button. */
export function Newsletter(handle: Handle<Newsletter.Props>) {
	return () => (
		<NewsletterForm action={handle.props.action}>
			<NewsletterForm.Field>
				<NewsletterForm.Label>{handle.props.label ?? "Email address"}</NewsletterForm.Label>
				<NewsletterForm.Input placeholder="you@example.com" />
			</NewsletterForm.Field>
			<NewsletterForm.Submit>Subscribe</NewsletterForm.Submit>
		</NewsletterForm>
	);
}

namespace KindIcon {
	export interface Props {
		kind: string;
		/** @default 16 */
		size?: number;
	}
}

/** The 16px glyph a kind is listed with in the sidebar, drawn wherever the kind is named. */
export function KindIcon(handle: Handle<KindIcon.Props>) {
	return () => {
		let Icon = KIND_ICONS[handle.props.kind] ?? LayersIcon;
		return <Icon size={handle.props.size ?? 16} aria-hidden="true" />;
	};
}

namespace PostRows {
	export interface Props {
		posts: DemoBlogPost[];
		context: DemoBlogContext;
		/** The open post's path, whose row is drawn as the selected pill. */
		selected?: string;
		/** Names each row's kind above its title, for a list that mixes kinds. */
		mixed?: boolean;
		/**
		 * Marks each row as an item the split view's j/k steps through; off for rows drawn in
		 * the detail pane, such as search results.
		 * @default true
		 */
		stepped?: boolean;
	}
}

/** A dense list of posts, one row each, the open one selected. */
export function PostRows(handle: Handle<PostRows.Props>) {
	return () => {
		let { context, mixed = false, posts, selected, stepped = true } = handle.props;
		return (
			<HeadingScope level={3}>
				<ul
					data-slot="overtone-rows"
					mix={[m(0), p(0), listStyle("none"), vstack({ gap: 0.5, align: "stretch" })]}
				>
					{posts.map((post) => (
						<li key={post.path}>
							<PostRow
								post={post}
								context={context}
								selected={post.path === selected}
								mixed={mixed}
								stepped={stepped}
							/>
						</li>
					))}
				</ul>
			</HeadingScope>
		);
	};
}

namespace PostRow {
	export interface Props {
		post: DemoBlogPost;
		context: DemoBlogContext;
		selected: boolean;
		mixed: boolean;
		stepped: boolean;
	}
}

/**
 * One post as a row: its kind, title link, a two-line lead and a meta line. A row whose link
 * is `aria-current` is a solid brand pill that re-points the colours its parts read, so the
 * selection follows the attribute when the detail frame moves it in the browser.
 */
function PostRow(handle: Handle<PostRow.Props>) {
	return () => {
		let { context, mixed, post, selected, stepped } = handle.props;
		let layout = layoutOf(context, post);
		return (
			<PostEntry
				layout="stack"
				data-slot="overtone-row"
				data-kind={post.kind}
				style={{ "--ui-post-entry-title-size": "0.9375rem" }}
				mix={[
					raw({
						padding: "0.625rem 0.75rem",
						borderRadius: "var(--ui-radius-lg, 0.5rem)",
						cursor: "pointer",
						"--ui-post-entry-gap": "0.25rem",
						"--ui-post-entry-title-font-weight": "600",
						"--ui-post-entry-title-hover-fg": "currentColor",
						"--ui-post-entry-lead-fg": "var(--ui-neutral-fg-muted)",
						"--ui-post-entry-kind-font-size": "0.6875rem",
						"--ui-post-entry-kind-letter-spacing": "0.04em",
						"--ui-post-entry-meta-font-size": "0.75rem",
						"--ui-post-entry-date-font-size": "0.75rem",
						'&:has(a[aria-current="page"])': {
							backgroundColor: "var(--ui-brand-bg-solid)",
							"--ui-post-entry-title-fg": ON_PILL,
							"--ui-post-entry-title-hover-decoration-color": ON_PILL_MUTED,
							"--ui-post-entry-lead-fg": ON_PILL_MUTED,
							"--ui-post-entry-kind-fg": ON_PILL_MUTED,
							"--ui-post-entry-meta-fg": ON_PILL_MUTED,
							"--ui-post-entry-date-fg": ON_PILL_MUTED,
						},
					}),
					media(
						"(hover: hover)",
						when(
							'&:hover:not(:has(a[aria-current="page"]))',
							raw({ backgroundColor: "var(--ui-neutral-bg-tint-hover)" }),
						),
					),
				]}
			>
				{mixed ? (
					<PostEntry.Kind>
						<span mix={[hstack({ gap: 1, align: "center" })]}>
							<KindIcon kind={post.kind} size={12} />
							{kindLabel(context, post)}
						</span>
					</PostEntry.Kind>
				) : null}
				<PostEntry.Title>
					<PostEntry.TitleLink
						href={context.href(post.path)}
						aria-current={selected ? "page" : undefined}
						{...(stepped ? { [SPLIT_VIEW_ITEM_ATTRIBUTE]: "" } : {})}
					>
						{post.title}
					</PostEntry.TitleLink>
				</PostEntry.Title>
				<PostEntry.Lead
					style={{ lineHeight: "1.45" }}
					mix={[
						raw({
							fontSize: "0.8125rem",
							display: "-webkit-box",
							WebkitLineClamp: "2",
							WebkitBoxOrient: "vertical",
							overflow: "hidden",
						}),
					]}
				>
					{post.description}
				</PostEntry.Lead>
				<PostEntry.Meta>
					<PostEntry.Date date={post.date} format={ROW_DATE_FORMAT} />
					{layout === "article" ? <span>{post.minutes} min</span> : null}
					{post.part === undefined ? null : <span>Part {post.part}</span>}
					{layout === "bookmark" && post.url !== undefined ? (
						<span>{linkHost(post.url)}</span>
					) : null}
				</PostEntry.Meta>
			</PostEntry>
		);
	};
}

namespace PageHeading {
	export interface Props {
		/** A small line above the title naming what the page is. */
		eyebrow?: RemixNode;
		title: RemixNode;
		lead?: RemixNode;
		children?: RemixNode;
	}
}

/** A detail page's heading block: an eyebrow, the large title the bar's title replaces, a lead. */
export function PageHeading(handle: Handle<PageHeading.Props>) {
	return () => {
		let { children, eyebrow, lead, title } = handle.props;
		return (
			<header
				data-slot="overtone-page-heading"
				mix={[vstack({ gap: 2, align: "stretch" }), raw({ paddingBlockEnd: "1.5rem" })]}
			>
				{eyebrow ? <p mix={[eyebrowStyle()]}>{eyebrow}</p> : null}
				<h1
					mix={[
						m(0),
						raw({ fontSize: "clamp(1.75rem, 1.4rem + 1.2vw, 2.125rem)" }),
						leading("tight"),
						tracking("tight"),
						balance(),
						fg("neutral.emphasis"),
					]}
				>
					{title}
				</h1>
				{lead ? (
					<p
						mix={[
							m(0),
							raw({ fontSize: "1.0625rem", maxInlineSize: "38rem" }),
							leading("relaxed"),
							fg("neutral"),
						]}
					>
						{lead}
					</p>
				) : null}
				{children}
			</header>
		);
	};
}

/** The small label above a page's title, in the chrome's size and the brand. */
export function eyebrowStyle() {
	return [
		m(0),
		hstack({ gap: 1.5, align: "center" }),
		raw({ fontSize: "0.75rem", letterSpacing: "0.02em" }),
		fg("brand"),
		weight("semibold"),
	];
}

/** A section heading inside a detail page, in the chrome's own small, quiet style. */
export function sectionHeading() {
	return [
		m(0),
		raw({ fontSize: "0.8125rem", letterSpacing: "0.01em" }),
		fg("neutral.muted"),
		weight("semibold"),
	];
}

/** A link inside running copy: the brand colour, underlined thinly. */
export function quietLink() {
	return [
		fg("brand"),
		raw({ textDecorationThickness: "1px", textUnderlineOffset: "0.2em" }),
		media("(hover: hover)", hover(fg("neutral.emphasis"))),
		focusVisible(raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "2px" })),
	];
}

namespace Sheet {
	export interface Props {
		children: RemixNode;
		/** The page's widest; a reading column's when omitted. */
		measure?: string;
	}
}

/** The padded column a detail page sits in, centred in the pane. */
export function Sheet(handle: Handle<Sheet.Props>) {
	return () => (
		<div
			mix={[
				vstack({ gap: 0, align: "stretch" }),
				raw({
					inlineSize: "100%",
					maxInlineSize: `calc(${handle.props.measure ?? "44rem"} + 3rem)`,
					marginInline: "auto",
					padding: "1.5rem 1.5rem 4rem",
				}),
			]}
		>
			{handle.props.children}
		</div>
	);
}

namespace Portrait {
	export interface Props {
		initials: string;
		/** The circle's side, in rem. @default 2.5 */
		size?: number;
	}
}

/** The author's initials on the brand, standing in for a photo the demo does not have. */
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
						background:
							"linear-gradient(135deg, var(--ui-color-brand-400), var(--ui-color-brand-700))",
						color: "white",
						fontSize: `${size * 0.36}rem`,
						letterSpacing: "0.02em",
					}),
					weight("semibold"),
				]}
			>
				{handle.props.initials}
			</span>
		);
	};
}

namespace SearchForm {
	export interface Props {
		context: DemoBlogContext;
		query?: string;
		/** The kind the results are narrowed to, kept across a new search. */
		type?: string | null;
	}
}

/** The search box, a plain GET form so a result page is an address a reader can share. */
export function SearchForm(handle: Handle<SearchForm.Props>) {
	return () => {
		let { context, query, type } = handle.props;
		return (
			<form
				method="get"
				action={context.href(SEARCH_PAGE)}
				role="search"
				data-slot="overtone-search"
			>
				<SearchField>
					<SearchField.Input
						name="q"
						defaultValue={query}
						placeholder={`Search ${context.site.name}`}
						aria-label={`Search ${context.site.name}`}
					/>
				</SearchField>
				{type ? <input type="hidden" name="type" value={type} /> : null}
			</form>
		);
	};
}

namespace Waveform {
	export interface Props {
		/** How many bars the strip holds. @default 64 */
		bars?: number;
	}
}

/**
 * A decorative strip of level bars, the blog's signature on its welcome page. The heights are
 * a sum of three sines, so every render draws the same shape.
 */
export function Waveform(handle: Handle<Waveform.Props>) {
	return () => {
		let bars = handle.props.bars ?? 64;
		let heights = Array.from({ length: bars }, (_, index) => {
			let t = index / bars;
			let value =
				0.55 * Math.abs(Math.sin(t * Math.PI * 3)) +
				0.3 * Math.abs(Math.sin(t * Math.PI * 11 + 0.6)) +
				0.15 * Math.abs(Math.sin(t * Math.PI * 29 + 1.3));
			return Math.max(0.08, Math.min(1, value));
		});
		return (
			<svg
				viewBox={`0 0 ${bars * 4} 40`}
				preserveAspectRatio="none"
				aria-hidden="true"
				data-slot="overtone-waveform"
				mix={[raw({ display: "block", inlineSize: "100%", blockSize: "2.5rem" })]}
			>
				{heights.map((height, index) => (
					<rect
						key={index}
						x={index * 4 + 0.75}
						y={20 - height * 18}
						width="2.5"
						height={height * 36}
						rx="1.25"
						fill={index % 8 === 0 ? "var(--ui-color-brand-500)" : "var(--ui-color-brand-300)"}
					/>
				))}
			</svg>
		);
	};
}
