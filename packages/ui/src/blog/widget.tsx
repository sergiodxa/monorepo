/**
 * One section of a blog's sidebar: a {@link Widget.Heading} under a brand rule, then its
 * content (recent posts, categories, a tag cloud, a sign-up). Each widget is a section named
 * by its heading, so the sidebar reads as a list of landmarks a reader can skip between.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";

import type { HeadingLevel } from "../components/heading-scope.js";

import { readAmbientLevel, TAG_BY_LEVEL } from "../components/heading-scope.js";

/** Heading level where no `HeadingScope` sets one: a section beside the page's h1. */
const DEFAULT_LEVEL: HeadingLevel = 2;

/**
 * Prop types for {@link Widget}.
 */
export namespace Widget {
	/**
	 * The custom properties the heading reads, set on the widget (or the sidebar holding
	 * several) through `mix` or `style`; each falls back to the default look.
	 */
	export interface CustomProperties {
		/** The heading's typeface. */
		"--ui-widget-heading-font-family"?: string;
		/** The heading's size. */
		"--ui-widget-heading-font-size"?: string;
		/** The heading's weight. */
		"--ui-widget-heading-font-weight"?: string;
		/** The heading's letter spacing. */
		"--ui-widget-heading-letter-spacing"?: string;
		/** The heading's text transform; `uppercase` by default. */
		"--ui-widget-heading-text-transform"?: string;
		/** The heading's text colour. */
		"--ui-widget-heading-fg"?: string;
		/** The colour of the rule above the heading. */
		"--ui-widget-rule-color"?: string;
		/** The width of the rule above the heading; `0` drops it. */
		"--ui-widget-rule-width"?: string;
	}

	/** Every native `<section>` attribute. */
	export interface Props extends TagProps<"section"> {}

	/** What a widget shares with its heading. */
	export interface Context {
		/** The heading's `id`, which names the widget's section. */
		headingId: string;
	}

	/** Every native heading attribute, plus its level. */
	export interface HeadingProps extends TagProps<"h2"> {
		/** Heading level; defaults to the ambient `HeadingScope`, or 2 without one. */
		level?: HeadingLevel;
		children?: RemixNode;
	}
}

/**
 * Renders a `<section>` named by its {@link Widget.Heading}, stacking the heading and the
 * rest of its children. Restyle the heading and its rule through
 * {@link Widget.CustomProperties} on the widget.
 *
 * @param handle Runtime handle carrying the section's props.
 * @returns The render function producing the widget.
 * @example
 * <Widget>
 * 	<Widget.Heading>Recent posts</Widget.Heading>
 * 	<ul>…</ul>
 * </Widget>
 */
export function Widget(handle: Handle<Widget.Props, Widget.Context>) {
	let headingId = `${handle.id}-heading`;
	return () => {
		let { mix, ...rest } = handle.props;
		handle.context.set({ headingId });
		return (
			<section
				data-slot="widget"
				aria-labelledby={headingId}
				{...rest}
				mix={mergeMix([vstack({ gap: 3, align: "stretch" }), raw({ minInlineSize: 0 })], mix)}
			/>
		);
	};
}

/**
 * The widget's title, ruled above in the brand colour and set small in upper case. Inside a
 * {@link Widget} its `id` is the one the widget is named by.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the heading.
 * @example <Widget.Heading>Categories</Widget.Heading>
 * @example <Widget.Heading level={3}>Categories</Widget.Heading>
 */
Widget.Heading = function WidgetHeading(handle: Handle<Widget.HeadingProps>) {
	return () => {
		let { id, level, mix, ...rest } = handle.props;
		let context = handle.context.get(Widget) as Widget.Context | undefined;
		let Tag = TAG_BY_LEVEL[level ?? readAmbientLevel(handle) ?? DEFAULT_LEVEL];
		return (
			<Tag
				data-slot="widget-heading"
				{...rest}
				id={context?.headingId ?? id}
				data-widget-part="heading"
				mix={mergeMix(
					[
						m(0),
						text("xs"),
						raw({
							fontFamily: "var(--ui-widget-heading-font-family, inherit)",
							fontSize: "var(--ui-widget-heading-font-size, var(--ui-text-xs, 0.75rem))",
							fontWeight: "var(--ui-widget-heading-font-weight, 700)",
							letterSpacing: "var(--ui-widget-heading-letter-spacing, 0.08em)",
							textTransform: "var(--ui-widget-heading-text-transform, uppercase)",
							color: "var(--ui-widget-heading-fg, var(--ui-neutral-fg-emphasis))",
							paddingBlockStart: "0.625rem",
							borderBlockStartWidth: "var(--ui-widget-rule-width, 3px)",
							borderBlockStartStyle: "solid",
							borderBlockStartColor: "var(--ui-widget-rule-color, var(--ui-brand-bg-solid))",
						}),
					],
					mix,
				)}
			/>
		);
	};
};
