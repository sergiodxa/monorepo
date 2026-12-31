/**
 * Tags in a wrapping row, each set larger the more posts carry it, in steps between the least
 * and most used, built from parts: the caller writes each tag and chooses whether its count
 * shows. Screen-reader words for the count keep size from being the only way to tell tags apart.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as ElementProps } from "@remix-run/component";

import { visuallyHidden } from "@sdxc/u/a11y";
import { listStyle, mergeMix, raw } from "@sdxc/u/general";
import { hstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { focusVisible, hover } from "@sdxc/u/state";
import { tabularNums, weight } from "@sdxc/u/typography";

/**
 * Font sizes in `em` along the cloud's range, lightest first and evenly spaced; any number of
 * steps reads its sizes off this curve, and the default five land on these exact values.
 */
const SIZE_CURVE = [0.8125, 0.9375, 1.0625, 1.25, 1.5] as const;

/** Share of the range from which a tag sets in semibold: the top two of five steps. */
const BOLD_FROM = 0.75;

/**
 * Prop types for {@link TagCloud} and its compound parts.
 */
export namespace TagCloud {
	/** The least and most posts any tag in the cloud carries. */
	export interface Range {
		least: number;
		most: number;
	}

	/** What the cloud shares with its tags: how to weigh a count. */
	export interface Context {
		range?: Range;
		steps: number;
		scale: number;
	}

	/** What a tag shares with its count. */
	export interface TagContext {
		count: number;
	}

	/**
	 * The custom properties the cloud reads, set on the cloud through `mix` or `style`; each
	 * falls back to the default look.
	 */
	export interface CustomProperties {
		/** A tag's text colour. */
		"--ui-tag-cloud-link-fg"?: string;
		/** A tag's text colour under the pointer. */
		"--ui-tag-cloud-link-hover-fg"?: string;
		/** A tag's typeface. */
		"--ui-tag-cloud-link-font-family"?: string;
		/** A tag's chip border as a shorthand, such as `1px solid currentColor`; none by default. */
		"--ui-tag-cloud-link-border"?: string;
		/** A tag's corner radius; square by default. */
		"--ui-tag-cloud-link-radius"?: string;
		/** A tag's padding, which turns it into a chip; 0 by default. */
		"--ui-tag-cloud-link-padding"?: string;
		/** A tag's background. */
		"--ui-tag-cloud-link-bg"?: string;
		/** The count's text colour. */
		"--ui-tag-cloud-count-fg"?: string;
	}

	/**
	 * Every native `<ul>` attribute, plus how counts turn into sizes; `aria-label` names the
	 * list, "Tags" by default.
	 */
	export interface Props extends ElementProps<"ul"> {
		/** The least and most used tags' counts; without it every tag sits on the middle step. */
		range?: Range;
		/**
		 * How many sizes lie between the least- and most-used tag; a larger number approaches a
		 * continuous scale.
		 *
		 * @default 5
		 */
		steps?: number;
		/**
		 * Multiplies every size, for a page where the cloud is the content.
		 *
		 * @default 1
		 */
		scale?: number;
	}

	/** Every native `<a>` attribute, plus how many posts carry the tag. */
	export type TagProps = ElementProps<"a"> & { href: string; count: number };

	/** Every native `<span>` attribute. */
	export interface CountProps extends Omit<ElementProps<"span">, "children"> {}

	/** Every native `<span>` attribute. */
	export interface CountLabelProps extends ElementProps<"span"> {}
}

/**
 * Renders the cloud as a wrapping `<ul>` of its tags, sharing `range`, `steps` and `scale` so
 * each {@link TagCloud.Tag} sizes itself. Recolour or turn the tags into chips through
 * {@link TagCloud.CustomProperties}.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the cloud.
 * @example
 * <TagCloud range={{ least: 1, most: 12 }}>
 * 	<TagCloud.Tag href="/tags/caching" count={12}>
 * 		caching <TagCloud.Count /> <TagCloud.CountLabel>(12 posts)</TagCloud.CountLabel>
 * 	</TagCloud.Tag>
 * </TagCloud>
 */
export function TagCloud(handle: Handle<TagCloud.Props, TagCloud.Context>) {
	return () => {
		let { range, steps = SIZE_CURVE.length, scale = 1, mix, ...rest } = handle.props;
		handle.context.set({ range, steps, scale });
		return (
			<ul
				data-slot="tag-cloud"
				aria-label="Tags"
				{...rest}
				mix={mergeMix(
					[
						m(0),
						p(0),
						listStyle(),
						hstack({ align: "baseline" }),
						raw({
							flexWrap: "wrap",
							columnGap: "0.75rem",
							rowGap: "0.375rem",
							lineHeight: 1.3,
						}),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * One tag as a list item and link, carrying its weight step (1 to `steps`) in `data-weight`
 * and a font size to match, semibold in the top steps; on the middle step when the cloud has
 * no range or every count is equal.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the tag.
 * @example <TagCloud.Tag href="/tags/css" count={4}>css <TagCloud.Count /></TagCloud.Tag>
 */
TagCloud.Tag = function TagCloudTag(handle: Handle<TagCloud.TagProps, TagCloud.TagContext>) {
	return () => {
		let { count, mix, style, ...rest } = handle.props;
		let cloud = handle.context.get(TagCloud) as TagCloud.Context | undefined;
		let total = Math.max(1, Math.round(cloud?.steps ?? SIZE_CURVE.length));
		let step = weightStep(count, cloud?.range, total);
		let share = total === 1 ? 0.5 : (step - 1) / (total - 1);
		handle.context.set({ count });
		return (
			<li>
				<a
					data-slot="tag-cloud-tag"
					{...rest}
					data-weight={step}
					style={Object.assign(
						{ fontSize: `${(sizeAt(share) * (cloud?.scale ?? 1)).toFixed(4)}em` },
						typeof style === "object" ? style : undefined,
					)}
					mix={mergeMix(
						[
							hstack({ gap: 1, align: "baseline" }),
							raw({
								color: "var(--ui-tag-cloud-link-fg, var(--ui-neutral-fg-emphasis))",
								fontFamily: "var(--ui-tag-cloud-link-font-family, inherit)",
								border: "var(--ui-tag-cloud-link-border, none)",
								borderRadius: "var(--ui-tag-cloud-link-radius, 0)",
								padding: "var(--ui-tag-cloud-link-padding, 0)",
								backgroundColor: "var(--ui-tag-cloud-link-bg, transparent)",
							}),
							share >= BOLD_FROM ? weight("semibold") : null,
							raw({ textDecoration: "none", textUnderlineOffset: "0.2em" }),
							hover(
								raw({
									color: "var(--ui-tag-cloud-link-hover-fg, var(--ui-brand-fg))",
									textDecoration: "underline",
								}),
							),
							focusVisible(
								raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "2px" }),
							),
						],
						mix,
					)}
				/>
			</li>
		);
	};
};

/**
 * The tag's count as a small number beside its name, hidden from screen readers, which hear
 * the words in {@link TagCloud.CountLabel} instead.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the count.
 * @example <TagCloud.Count />
 */
TagCloud.Count = function TagCloudCount(handle: Handle<TagCloud.CountProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let tag = handle.context.get(TagCloud.Tag) as TagCloud.TagContext | undefined;
		return (
			<span
				aria-hidden="true"
				data-slot="tag-cloud-count"
				{...rest}
				mix={mergeMix(
					[
						raw({ color: "var(--ui-tag-cloud-count-fg, var(--ui-neutral-fg-muted))" }),
						tabularNums(),
						weight("normal"),
						raw({ fontSize: "0.75rem" }),
					],
					mix,
				)}
			>
				{tag?.count}
			</span>
		);
	};
};

/**
 * The count in words for screen readers only, such as "(12 posts)", so the size difference
 * is never the only way to tell tags apart.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the hidden words.
 * @example <TagCloud.CountLabel>(12 posts)</TagCloud.CountLabel>
 */
TagCloud.CountLabel = function TagCloudCountLabel(handle: Handle<TagCloud.CountLabelProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span data-slot="tag-cloud-count-label" {...rest} mix={mergeMix([visuallyHidden()], mix)} />
		);
	};
};

/**
 * Places a count on the 1–`total` scale between the cloud's least and most used tags, linearly,
 * clamped to the range; the middle step without a range or with every tag equal.
 *
 * @example weightStep(12, { least: 1, most: 12 }, 5) // 5
 * @example weightStep(3, { least: 3, most: 3 }, 5) // 3, every tag equal
 */
function weightStep(count: number, range: TagCloud.Range | undefined, total: number): number {
	if (range === undefined || range.most <= range.least) return Math.ceil(total / 2);
	let share = Math.min(1, Math.max(0, (count - range.least) / (range.most - range.least)));
	return 1 + Math.round(share * (total - 1));
}

/**
 * The font size in `em` a share of the range (0 lightest, 1 heaviest) reads off
 * {@link SIZE_CURVE}, interpolating linearly between its points.
 *
 * @example sizeAt(0.5) // 1.0625
 */
function sizeAt(share: number): number {
	let position = share * (SIZE_CURVE.length - 1);
	let index = Math.min(Math.floor(position), SIZE_CURVE.length - 2);
	let from = SIZE_CURVE[index] ?? SIZE_CURVE[0];
	let to = SIZE_CURVE[index + 1] ?? from;
	return from + (to - from) * (position - index);
}
