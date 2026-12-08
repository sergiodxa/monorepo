/**
 * A blog's masthead as composable parts: a mark beside the title and tagline, and an art band
 * such as a drawn header image. The title is a paragraph linking home, so each page keeps its
 * own title as the one `h1`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { mergeMix, raw } from "@sdxc/u/general";
import { grid } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { focusVisible, hover, when } from "@sdxc/u/state";
import { leading, tracking, weight } from "@sdxc/u/typography";

/**
 * Selects the mark, which takes the first column beside the title and tagline. Parts are
 * selected by a marker the kit owns, so a caller's own `data-slot` leaves the layout intact.
 */
const MARK = "[data-blog-masthead-part='mark']";

/** Selects the tagline, which the mark spans together with the title. */
const TAGLINE = "[data-blog-masthead-part='tagline']";

/** Selects the art band, which runs across every column. */
const ART = "[data-blog-masthead-part='art']";

/**
 * Prop types for {@link BlogMasthead} and its compound parts.
 */
export namespace BlogMasthead {
	/** Every native `<header>` attribute; its children are the masthead's parts. */
	export interface Props extends TagProps<"header"> {}

	/** Every native `<span>` attribute; holds a logo or glyph. */
	export interface MarkProps extends TagProps<"span"> {}

	/** Every native `<p>` attribute; holds the blog's name or a {@link BlogMasthead.TitleLink}. */
	export interface TitleProps extends TagProps<"p"> {}

	/** Every native `<a>` attribute; `href` is the blog's home. */
	export type TitleLinkProps = TagProps<"a">;

	/** Every native `<p>` attribute; holds one line saying what the blog is about. */
	export interface TaglineProps extends TagProps<"p"> {}

	/** Every native `<div>` attribute; holds the band drawn under the title. */
	export interface ArtProps extends TagProps<"div"> {}
}

/**
 * Renders the masthead as a `<header>` laying out the parts it is given: a
 * {@link BlogMasthead.Mark} in a column of its own beside the title and tagline, which stack
 * in the order written, and a {@link BlogMasthead.Art} band across the full width wherever it
 * is written. A part left out leaves no gap.
 *
 * @param handle Runtime handle carrying the header's props.
 * @returns The render function producing the masthead.
 * @example
 * <BlogMasthead>
 * 	<BlogMasthead.Title>
 * 		<BlogMasthead.TitleLink href="/">Field Notes</BlogMasthead.TitleLink>
 * 	</BlogMasthead.Title>
 * 	<BlogMasthead.Tagline>Small fixes, written down.</BlogMasthead.Tagline>
 * </BlogMasthead>
 */
export function BlogMasthead(handle: Handle<BlogMasthead.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<header
				data-slot="blog-masthead"
				{...rest}
				mix={mergeMix(
					[
						grid(),
						raw({
							gridTemplateColumns: "minmax(0, 1fr)",
							columnGap: "0.75rem",
							rowGap: "0.25rem",
							alignItems: "center",
							[`&:has(> ${MARK})`]: { gridTemplateColumns: "auto minmax(0, 1fr)" },
							[`&:has(> ${MARK}) > :not(${MARK}, ${ART})`]: { gridColumn: "2" },
							[`& > ${MARK}`]: { gridColumn: "1" },
							[`&:has(> ${TAGLINE}) > ${MARK}`]: { gridRow: "span 2" },
							[`& > ${ART}`]: { gridColumn: "1 / -1" },
							[`& > ${ART}:not(:first-child)`]: { marginBlockStart: "1rem" },
							[`& > ${ART}:not(:last-child)`]: { marginBlockEnd: "1rem" },
						}),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * The blog's logo or glyph, in the brand colour; an SVG inside is drawn 2.75rem square.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the mark.
 * @example
 * <BlogMasthead.Mark>
 * 	<FeatherIcon aria-hidden="true" />
 * </BlogMasthead.Mark>
 */
BlogMasthead.Mark = function BlogMastheadMark(handle: Handle<BlogMasthead.MarkProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="blog-masthead-mark"
				{...rest}
				data-blog-masthead-part="mark"
				mix={mergeMix(
					[
						raw({ display: "inline-flex", flexShrink: 0, color: "var(--ui-brand-fg)" }),
						when("& > svg", raw({ inlineSize: "2.75rem", blockSize: "2.75rem" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The blog's name as a large paragraph, so each page keeps its own title as the one `h1`.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the title.
 * @example
 * <BlogMasthead.Title>
 * 	<BlogMasthead.TitleLink href="/">Field Notes</BlogMasthead.TitleLink>
 * </BlogMasthead.Title>
 */
BlogMasthead.Title = function BlogMastheadTitle(handle: Handle<BlogMasthead.TitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="blog-masthead-title"
				{...rest}
				data-blog-masthead-part="title"
				mix={mergeMix(
					[
						m(0),
						weight("extrabold"),
						leading("tight"),
						tracking("-0.03em"),
						raw({ fontSize: "clamp(2rem, 1.5rem + 2vw, 2.875rem)", overflowWrap: "anywhere" }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The title's link home, in the emphasis colour and the brand colour under the pointer.
 *
 * @param handle Runtime handle carrying the host `<a>`'s props.
 * @returns The render function producing the link.
 * @example <BlogMasthead.TitleLink href="/" aria-current="page">Field Notes</BlogMasthead.TitleLink>
 */
BlogMasthead.TitleLink = function BlogMastheadTitleLink(
	handle: Handle<BlogMasthead.TitleLinkProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<a
				data-slot="blog-masthead-title-link"
				{...rest}
				mix={mergeMix(
					[
						fg("neutral.emphasis"),
						raw({ textDecoration: "none" }),
						hover(fg("brand")),
						focusVisible(raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "3px" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One line under the title saying what the blog is about, in the muted colour.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the tagline.
 * @example <BlogMasthead.Tagline>Small fixes, written down.</BlogMasthead.Tagline>
 */
BlogMasthead.Tagline = function BlogMastheadTagline(handle: Handle<BlogMasthead.TaglineProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="blog-masthead-tagline"
				{...rest}
				data-blog-masthead-part="tagline"
				mix={mergeMix([m(0), fg("neutral.muted"), raw({ fontSize: "1.0625rem" })], mix)}
			/>
		);
	};
};

/**
 * A band across the masthead's full width, such as a drawn header image, clipped to rounded
 * corners and spaced 1.25rem from the title block.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the band.
 * @example
 * <BlogMasthead.Art aria-hidden="true">
 * 	<img src="/header.svg" alt="" />
 * </BlogMasthead.Art>
 */
BlogMasthead.Art = function BlogMastheadArt(handle: Handle<BlogMasthead.ArtProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="blog-masthead-art"
				{...rest}
				data-blog-masthead-part="art"
				mix={mergeMix([rounded("lg"), raw({ overflow: "hidden", position: "relative" })], mix)}
			/>
		);
	};
};
