/**
 * A post's tags as a wrapping row of links to each tag's page, every one led by a prefix such
 * as `#`. It is a labelled list, so a screen reader announces how many tags there are and
 * hears each name without the decorative prefix.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "remix/component";

import { outline } from "@sdxc/u/color";
import { listStyle, mergeMix, raw } from "@sdxc/u/general";
import { flex, items } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { focusVisible, hover, when } from "@sdxc/u/state";
import { nowrap, text, textDecoration } from "@sdxc/u/typography";

/**
 * Prop types for {@link TagList}.
 */
export namespace TagList {
	/** One tag and the page listing its posts. */
	export interface Tag {
		label: string;
		href: string;
	}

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

	/** Every native `<ul>` attribute, plus the tags it lists. */
	export interface Props extends Omit<TagProps<"ul">, "children"> {
		tags: Tag[];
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
		label?: string;
	}
}

/**
 * Renders the tags as a `<ul>` of links that wraps onto as many lines as it needs, each link
 * kept whole on its line; an empty `tags` renders nothing. Turn the links into chips or join
 * them with a separator through {@link TagList.CustomProperties}.
 *
 * @param handle Runtime handle carrying the host `<ul>`'s props.
 * @returns The render function producing the list.
 * @example <TagList tags={[{ label: "caching", href: "/tags/caching" }]} />
 * @example <TagList tags={tags} prefix="" label="Topics" />
 * @example <TagList tags={tags} style={{ "--ui-tag-list-separator": '","' }} />
 */
export function TagList(handle: Handle<TagList.Props>) {
	return () => {
		let { label = "Tags", mix, prefix = "#", tags, ...rest } = handle.props;
		if (tags.length === 0) return null;
		return (
			<ul
				aria-label={label}
				data-slot="tag-list"
				{...rest}
				mix={mergeMix(
					[
						m(0),
						p(0),
						listStyle("none"),
						flex(),
						items("baseline"),
						raw({
							flexWrap: "wrap",
							columnGap: "var(--ui-tag-list-gap, 0.75em)",
							rowGap: "0.25em",
						}),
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
				{tags.map((tag) => (
					<li key={tag.href}>
						<a
							href={tag.href}
							data-slot="tag-list-link"
							mix={[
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
							]}
						>
							{prefix === "" ? null : <span aria-hidden="true">{prefix}</span>}
							{tag.label}
						</a>
					</li>
				))}
			</ul>
		);
	};
}
