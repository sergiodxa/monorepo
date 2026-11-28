/**
 * Tags in a wrapping row, each set larger the more posts carry it, in five steps between the
 * least and most used, with its count beside it. A screen reader hears the count as words
 * ("12 posts"), so the size difference is never the only way to tell tags apart.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "remix/component";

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
 * Prop types for {@link TagCloud}.
 */
export namespace TagCloud {
	/** One tag and how many posts carry it. */
	export interface Tag {
		label: string;
		href: string;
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

	/** Every native `<ul>` attribute, plus the tags and their copy. */
	export interface Props extends Omit<TagProps<"ul">, "children"> {
		/** The tags in the order shown, usually alphabetical. */
		tags: Tag[];
		/**
		 * Multiplies every step, for a page where the cloud is the content.
		 *
		 * @default 1
		 */
		scale?: number;
		/** @default "Tags" */
		label?: string;
		/**
		 * `hidden` keeps each count for screen readers only, leaving the names on screen.
		 *
		 * @default "visible"
		 */
		counts?: "visible" | "hidden";
		/**
		 * How many sizes lie between the least- and most-used tag; a larger number approaches a
		 * continuous scale.
		 *
		 * @default 5
		 */
		steps?: number;
		/**
		 * Sizes each tag by how many posts carry it; `false` sets every tag on the middle step.
		 *
		 * @default true
		 */
		weighted?: boolean;
		/**
		 * What a screen reader hears after each tag's name.
		 *
		 * @default (count) => count === 1 ? "1 post" : `${count} posts`
		 */
		countLabel?: (count: number) => string;
	}
}

/**
 * Renders the cloud as a `<ul>` of links, each carrying its weight step (1 to `steps`) in
 * `data-weight` and a font size to match; when every tag has the same count, or `weighted` is
 * false, they all sit on the middle step. Recolour or turn the tags into chips through
 * {@link TagCloud.CustomProperties}.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the cloud.
 * @example
 * <TagCloud tags={[{ label: "caching", href: "/tags/caching", count: 12 }]} />
 */
export function TagCloud(handle: Handle<TagCloud.Props>) {
	return () => {
		let {
			tags,
			scale = 1,
			label = "Tags",
			countLabel = defaultCountLabel,
			counts: countDisplay = "visible",
			weighted = true,
			steps: stepCount = SIZE_CURVE.length,
			mix,
			...rest
		} = handle.props;
		let counts = tags.map((tag) => tag.count);
		let least = weighted ? Math.min(...counts) : 0;
		let most = weighted ? Math.max(...counts) : 0;
		let total = Math.max(1, Math.round(stepCount));

		return (
			<ul
				data-slot="tag-cloud"
				aria-label={label}
				{...rest}
				mix={mergeMix(
					[
						m(0),
						p(0),
						listStyle(),
						hstack({ gap: 3, align: "baseline" }),
						raw({ flexWrap: "wrap", rowGap: "0.375rem", lineHeight: 1.3 }),
					],
					mix,
				)}
			>
				{tags.map((tag) => {
					let step = weightStep(tag.count, least, most, total);
					let share = total === 1 ? 0.5 : (step - 1) / (total - 1);
					return (
						<li key={tag.href}>
							<a
								href={tag.href}
								data-weight={step}
								style={{ fontSize: `${(sizeAt(share) * scale).toFixed(4)}em` }}
								mix={[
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
								]}
							>
								{tag.label}
								{countDisplay === "hidden" ? null : (
									<span
										aria-hidden="true"
										data-slot="tag-cloud-count"
										mix={[
											raw({ color: "var(--ui-tag-cloud-count-fg, var(--ui-neutral-fg-muted))" }),
											tabularNums(),
											weight("normal"),
											raw({ fontSize: "0.75rem" }),
										]}
									>
										{tag.count}
									</span>
								)}
								<span mix={[visuallyHidden()]}> ({countLabel(tag.count)})</span>
							</a>
						</li>
					);
				})}
			</ul>
		);
	};
}

/**
 * Places a count on the 1–`total` scale between the cloud's least and most used tags, linearly.
 *
 * @example weightStep(12, 1, 12, 5) // 5
 * @example weightStep(3, 3, 3, 5) // 3, every tag equal
 */
function weightStep(count: number, least: number, most: number, total: number): number {
	if (most <= least) return Math.ceil(total / 2);
	let share = (count - least) / (most - least);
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

/** Counts posts in English, singular for one. */
function defaultCountLabel(count: number): string {
	return count === 1 ? "1 post" : `${count} posts`;
}
