/**
 * The body of a docs 404, drawn inside the docs shell so the sidebar stays: the address
 * that matched nothing, the app's search pre-filled from that address, and a few places to
 * start. A reader who mistyped a slug searches for it instead of starting over.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { ArrowRightIcon } from "@sdxc/icons";
import { bg, fg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { listStyle, mergeMix, raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { hover, when } from "@sdxc/u/state";
import { balance, font, pretty, text, textTransform, tracking, weight } from "@sdxc/u/typography";

import type { HeadingLevel } from "../components/heading-scope.js";

import { resolveHeadingLevel, TAG_BY_LEVEL } from "../components/heading-scope.js";
import { mirrorInRtl } from "../styles/mirror-in-rtl.js";

/**
 * Prop types for {@link DocsNotFound} and its parts.
 */
export namespace DocsNotFound {
	/** Native `<div>` attributes, with `.Header`, `.Search` and `.Links` as children. */
	export interface Props extends TagProps<"div"> {}

	/** Native `<div>` attributes, with the eyebrow, title, body and path as children. */
	export interface HeaderProps extends TagProps<"div"> {}

	/** Native `<p>` attributes, with the small line above the title ("404"). */
	export interface EyebrowProps extends TagProps<"p"> {}

	/** Native heading attributes, with the page title ("Page not found"). */
	export interface TitleProps extends TagProps<"h1"> {}

	/** Native `<p>` attributes, with one sentence under the title. */
	export interface BodyProps extends TagProps<"p"> {}

	/** Native `<code>` attributes, with the address that matched nothing as children. */
	export interface PathProps extends TagProps<"code"> {}

	/** Native `<div>` attributes, with the app's search field, pre-filled from the path. */
	export interface SearchProps extends TagProps<"div"> {}

	/** Native `<section>` attributes, with a `.LinksTitle` and a `.List` as children. */
	export interface LinksProps extends TagProps<"section"> {}

	/** Native heading attributes, with the heading over the start links. */
	export interface LinksTitleProps extends TagProps<"h2"> {}

	/** Native `<ul>` attributes, with `.Link` children. */
	export interface ListProps extends TagProps<"ul"> {}

	/** Native `<a>` attributes, with a `.LinkTitle` and an optional `.LinkDescription`. */
	export type LinkProps = TagProps<"a">;

	/** Native `<span>` attributes, with the page's title as children. */
	export interface LinkTitleProps extends TagProps<"span"> {}

	/** Native `<span>` attributes, with one line on what the page gets the reader. */
	export interface LinkDescriptionProps extends TagProps<"span"> {}
}

/** File extensions a docs address may carry that name no words of the page. */
const PAGE_EXTENSION = /\.(md|mdx|html?|txt)$/i;

/**
 * The search a docs 404 pre-fills: the address's last segment, decoded, without a page
 * extension, with `-`, `_` and `+` read as spaces. A query, a hash and trailing slashes
 * are ignored, and an address with no segment gives an empty query.
 *
 * @param path The address that matched nothing, with or without an origin.
 * @returns The words to search for, or `""` when the address names none.
 * @example searchQueryFromPath("/docs/guides/web-hooks"); // "web hooks"
 * @example searchQueryFromPath("/docs/api/rate_limits.md?ref=x"); // "rate limits"
 */
export function searchQueryFromPath(path: string): string {
	let pathname = path.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]*/i, "").split(/[?#]/)[0] ?? "";
	let segment = pathname.split("/").filter(Boolean).at(-1) ?? "";
	let decoded = segment;
	try {
		decoded = decodeURIComponent(segment.replace(/\+/g, " "));
	} catch {
		decoded = segment;
	}
	return decoded
		.replace(PAGE_EXTENSION, "")
		.replace(/[-_+]+/g, " ")
		.replace(/\s+/g, " ")
		.trim();
}

/**
 * Renders the 404 body, stacking its parts 2rem apart: the `.Header` (eyebrow, title at the
 * ambient heading level, a sentence, the missing address), the `.Search`, then the start
 * `.Links` under a heading one level deeper.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the 404's markup.
 * @example
 * <DocsNotFound>
 * 	<DocsNotFound.Header>
 * 		<DocsNotFound.Title>Page not found</DocsNotFound.Title>
 * 		<DocsNotFound.Path>{url.pathname}</DocsNotFound.Path>
 * 	</DocsNotFound.Header>
 * 	<DocsNotFound.Search><SearchField defaultValue={searchQueryFromPath(url.pathname)} /></DocsNotFound.Search>
 * </DocsNotFound>
 */
export function DocsNotFound(handle: Handle<DocsNotFound.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				{...rest}
				data-slot="docs-not-found"
				mix={mergeMix([vstack({ gap: 8, align: "stretch" }), raw({ minInlineSize: "0" })], mix)}
			/>
		);
	};
}

/**
 * The 404's words, stacked 0.75rem apart.
 *
 * @param handle Runtime handle carrying the block's props.
 * @returns The render function producing the block.
 */
DocsNotFound.Header = function DocsNotFoundHeader(handle: Handle<DocsNotFound.HeaderProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				{...rest}
				data-slot="docs-not-found-header"
				mix={mergeMix([vstack({ gap: 3, align: "stretch" })], mix)}
			/>
		);
	};
};

/**
 * The small uppercase line above the title, in the brand colour.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the eyebrow.
 */
DocsNotFound.Eyebrow = function DocsNotFoundEyebrow(handle: Handle<DocsNotFound.EyebrowProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				{...rest}
				data-slot="docs-not-found-eyebrow"
				mix={mergeMix(
					[
						m(0),
						font("mono"),
						text("xs"),
						weight("medium"),
						textTransform("uppercase"),
						tracking("widest"),
						fg("brand"),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The page title, a heading at the ambient `HeadingScope` level.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the title.
 */
DocsNotFound.Title = function DocsNotFoundTitle(handle: Handle<DocsNotFound.TitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let Tag = TAG_BY_LEVEL[resolveHeadingLevel(handle)];
		return (
			<Tag
				{...rest}
				data-slot="docs-not-found-title"
				mix={mergeMix(
					[
						m(0),
						text("3xl"),
						balance(),
						fg("neutral.emphasis"),
						raw({ fontWeight: 650, letterSpacing: "-0.02em", lineHeight: 1.15 }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The sentence under the title, at a reading measure.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the sentence.
 */
DocsNotFound.Body = function DocsNotFoundBody(handle: Handle<DocsNotFound.BodyProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				{...rest}
				data-slot="docs-not-found-body"
				mix={mergeMix(
					[m(0), text("base"), pretty(), fg("neutral"), raw({ maxInlineSize: "65ch" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * The address that matched nothing as code on its own line, wrapping anywhere on a phone so
 * the reader spots the typo.
 *
 * @param handle Runtime handle carrying the code element's props.
 * @returns The render function producing the paragraph and its code.
 */
DocsNotFound.Path = function DocsNotFoundPath(handle: Handle<DocsNotFound.PathProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p mix={[m(0)]}>
				<code
					{...rest}
					data-slot="docs-not-found-path"
					mix={mergeMix(
						[
							raw({
								display: "inline-block",
								maxInlineSize: "100%",
								overflowWrap: "anywhere",
								paddingInline: "0.5rem",
								paddingBlock: "0.25rem",
							}),
							rounded("md"),
							bg("neutral.bg-tint-hover"),
							font("mono"),
							text("sm"),
							fg("neutral.emphasis"),
						],
						mix,
					)}
				/>
			</p>
		);
	};
};

/**
 * The app's search field, at most 36rem wide; pre-fill it with {@link searchQueryFromPath}.
 *
 * @param handle Runtime handle carrying the box's props.
 * @returns The render function producing the box.
 */
DocsNotFound.Search = function DocsNotFoundSearch(handle: Handle<DocsNotFound.SearchProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				{...rest}
				data-slot="docs-not-found-search"
				mix={mergeMix([raw({ maxInlineSize: "36rem" })], mix)}
			/>
		);
	};
};

/**
 * The start links' section, its heading over its list.
 *
 * @param handle Runtime handle carrying the section's props.
 * @returns The render function producing the section.
 */
DocsNotFound.Links = function DocsNotFoundLinks(handle: Handle<DocsNotFound.LinksProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<section
				{...rest}
				data-slot="docs-not-found-links"
				mix={mergeMix([vstack({ gap: 3, align: "stretch" })], mix)}
			/>
		);
	};
};

/**
 * The heading over the start links, one level deeper than the title.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the heading.
 */
DocsNotFound.LinksTitle = function DocsNotFoundLinksTitle(
	handle: Handle<DocsNotFound.LinksTitleProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		let Tag = TAG_BY_LEVEL[Math.min(resolveHeadingLevel(handle) + 1, 6) as HeadingLevel];
		return (
			<Tag
				{...rest}
				data-slot="docs-not-found-links-title"
				mix={mergeMix(
					[m(0), text("base"), weight("semibold"), balance(), fg("neutral.emphasis")],
					mix,
				)}
			/>
		);
	};
};

/**
 * The start links as an unmarked list.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list.
 */
DocsNotFound.List = function DocsNotFoundList(handle: Handle<DocsNotFound.ListProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ul
				{...rest}
				data-slot="docs-not-found-list"
				mix={mergeMix([vstack({ gap: 1, align: "stretch" }), m(0), p(0), listStyle("none")], mix)}
			/>
		);
	};
};

/**
 * One page to start from as a whole-row link that prefetches on intent, its words then an
 * arrow at the row's end.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the list item and its link.
 */
DocsNotFound.Link = function DocsNotFoundLink(handle: Handle<DocsNotFound.LinkProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<li>
				<a
					data-rmx-prefetch="intent"
					{...rest}
					data-slot="docs-not-found-link"
					mix={mergeMix(
						[
							hstack({ gap: 3, align: "center", justify: "between" }),
							raw({
								minBlockSize: "2.75rem",
								paddingInline: "0.75rem",
								paddingBlock: "0.5rem",
								textDecoration: "none",
							}),
							rounded("md"),
							hover(bg("neutral.bg-tint")),
							when("&:focus-visible", outline({ color: "brand.ring", offset: 2 })),
						],
						mix,
					)}
				>
					<span mix={[vstack({ gap: 0.5, align: "start" }), raw({ minInlineSize: "0" })]}>
						{children}
					</span>
					<span mix={[hstack(), raw({ flexShrink: "0" }), fg("neutral.muted")]}>
						<ArrowRightIcon size={14} aria-hidden="true" mix={[mirrorInRtl()]} />
					</span>
				</a>
			</li>
		);
	};
};

/**
 * The start page's title, in the brand colour.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the title.
 */
DocsNotFound.LinkTitle = function DocsNotFoundLinkTitle(
	handle: Handle<DocsNotFound.LinkTitleProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				{...rest}
				data-slot="docs-not-found-link-title"
				mix={mergeMix([text("sm"), weight("medium"), fg("brand")], mix)}
			/>
		);
	};
};

/**
 * The line under a start page's title saying what it gets the reader.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the line.
 */
DocsNotFound.LinkDescription = function DocsNotFoundLinkDescription(
	handle: Handle<DocsNotFound.LinkDescriptionProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				{...rest}
				data-slot="docs-not-found-link-description"
				mix={mergeMix([text("sm"), pretty(), fg("neutral")], mix)}
			/>
		);
	};
};
