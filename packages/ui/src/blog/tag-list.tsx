/**
 * A post's tags as a wrapping row of links to each tag's page, every one led by a prefix such
 * as `#`. It is a labelled list of {@link TagList.Tag} parts, so a screen reader announces how
 * many tags there are and hears each name without the decorative prefix.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagPropsOf, RemixNode } from "@remix-run/component";

import { outline } from "@sdxc/u/color";
import { listStyle, mergeMix, raw } from "@sdxc/u/general";
import { flex, items } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { focusVisible, hover, when } from "@sdxc/u/state";
import { nowrap, text, textDecoration } from "@sdxc/u/typography";

import { innerGap } from "./styles/inner-gap.js";

/** The prefix a tag shows where its list sets none. */
const DEFAULT_PREFIX = "#";

/**
 * Prop types for {@link TagList}.
 */
export namespace TagList {
	/**
	 * The custom properties the list reads, set on the list through `mix` or `style`; each
	 * falls back to the default look, plain muted links with no chip.
	 */
	export interface CustomProperties {
		/** Space between tags, and around a separator. */
		"--ui-tag-list-gap"?: string;
		/** A tag's text colour. */
		"--ui-tag-list-link-fg"?: string;
		/** A tag's text colour under the pointer. */
		"--ui-tag-list-link-hover-fg"?: string;
		/** A tag's typeface. */
		"--ui-tag-list-link-font-family"?: string;
		/** A tag's size; the list's by default. */
		"--ui-tag-list-link-font-size"?: string;
		/** A tag's weight. */
		"--ui-tag-list-link-font-weight"?: string;
		/** A tag's text transform. */
		"--ui-tag-list-link-text-transform"?: string;
		/** A tag's chip border as a shorthand, such as `1px solid currentColor`; none by default. */
		"--ui-tag-list-link-border"?: string;
		/** A tag's corner radius. */
		"--ui-tag-list-link-radius"?: string;
		/** A tag's padding, which turns it into a chip; 0 by default. */
		"--ui-tag-list-link-padding"?: string;
		/** A tag's background. */
		"--ui-tag-list-link-bg"?: string;
		/**
		 * A string set after every tag but the last, quoted as CSS `content`, such as `","`, so a
		 * wrap leaves it ending the line before; none by default.
		 */
		"--ui-tag-list-separator"?: string;
		/** The separator's colour. */
		"--ui-tag-list-separator-fg"?: string;
	}

	/** Every native `<ul>` attribute, plus the prefix its tags share. */
	export interface Props extends TagPropsOf<"ul"> {
		/**
		 * Set before every tag's label and hidden from assistive technology; an empty string
		 * shows the bare names.
		 *
		 * @default "#"
		 */
		prefix?: string;
		/**
		 * The list's accessible name.
		 *
		 * @default "Tags"
		 */
		"aria-label"?: string;
		/** The list's {@link TagList.Tag} parts. */
		children?: RemixNode;
	}

	/** What a list shares with its tags. */
	export interface Context {
		prefix: string;
	}

	/** Every native `<a>` attribute; `href` is the page listing the tag's posts. */
	export type TagProps = TagPropsOf<"a">;
}

/**
 * Renders the tags as a `<ul>` that wraps onto as many lines as it needs, each tag kept whole
 * on its line; a list with no tags renders nothing. Turn the links into chips or join them
 * with a separator through {@link TagList.CustomProperties}.
 *
 * @param handle Runtime handle carrying the host `<ul>`'s props.
 * @returns The render function producing the list.
 * @example
 * <TagList>
 * 	{tags.map((tag) => <TagList.Tag href={tag.href}>{tag.label}</TagList.Tag>)}
 * </TagList>
 * @example <TagList prefix="" aria-label="Topics">…</TagList>
 * @example <TagList style={{ "--ui-tag-list-separator": '","' }}>…</TagList>
 */
export function TagList(handle: Handle<TagList.Props, TagList.Context>) {
	return () => {
		let { children, mix, prefix = DEFAULT_PREFIX, ...rest } = handle.props;
		handle.context.set({ prefix });
		if (isEmpty(children)) return null;
		return (
			<ul
				aria-label="Tags"
				data-slot="tag-list"
				{...rest}
				mix={mergeMix(
					[
						m(0),
						p(0),
						listStyle("none"),
						flex(),
						items("baseline"),
						raw({ flexWrap: "wrap", rowGap: "0.25em" }),
						innerGap("var(--ui-tag-list-gap, 0.75em)"),
						text("sm"),
						when(
							"& > li:not(:last-child)::after",
							raw({
								content: "var(--ui-tag-list-separator, none)",
								marginInlineStart: "var(--ui-tag-list-gap, 0.75em)",
								color: "var(--ui-tag-list-separator-fg, var(--ui-neutral-fg-muted))",
							}),
						),
					],
					mix,
				)}
			>
				{children}
			</ul>
		);
	};
}

/** Whether `children` holds no tag: nothing, or an empty list such as a map over no tags. */
function isEmpty(children: RemixNode): boolean {
	if (children === undefined || children === null || children === false) return true;
	return Array.isArray(children) && children.every(isEmpty);
}

/**
 * One tag as a list item holding its link, the list's prefix set before the label and hidden
 * from assistive technology. Native attributes and `mix` land on the `<a>`, so a caller marks
 * the current tag with `aria-current` or styles one link directly.
 *
 * @param handle Runtime handle carrying the host `<a>`'s props.
 * @returns The render function producing the item.
 * @example <TagList.Tag href="/tags/caching">caching</TagList.Tag>
 */
TagList.Tag = function TagListTag(handle: Handle<TagList.TagProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let context = handle.context.get(TagList) as TagList.Context | undefined;
		let prefix = context?.prefix ?? DEFAULT_PREFIX;
		return (
			<li data-tag-list-part="tag">
				<a
					data-slot="tag-list-link"
					{...rest}
					mix={mergeMix(
						[
							raw({
								display: "inline-block",
								color: "var(--ui-tag-list-link-fg, var(--ui-neutral-fg-muted))",
								fontFamily: "var(--ui-tag-list-link-font-family, inherit)",
								fontSize: "var(--ui-tag-list-link-font-size, inherit)",
								fontWeight: "var(--ui-tag-list-link-font-weight, inherit)",
								textTransform: "var(--ui-tag-list-link-text-transform, inherit)",
								border: "var(--ui-tag-list-link-border, none)",
								borderRadius: "var(--ui-tag-list-link-radius, var(--ui-radius-sm, 0.25rem))",
								padding: "var(--ui-tag-list-link-padding, 0)",
								backgroundColor: "var(--ui-tag-list-link-bg, transparent)",
							}),
							textDecoration("none"),
							nowrap(),
							hover([
								raw({ color: "var(--ui-tag-list-link-hover-fg, var(--ui-brand-fg))" }),
								textDecoration("underline"),
							]),
							focusVisible(outline({ color: "brand.ring", offset: 2 })),
						],
						mix,
					)}
				>
					{prefix === "" ? null : <span aria-hidden="true">{prefix}</span>}
					{children}
				</a>
			</li>
		);
	};
};
