/**
 * A blog's masthead: an optional mark beside the title and tagline, and an optional art band
 * under them, such as a drawn header image. The title is a paragraph linking home, so each
 * page keeps its own title as the one `h1`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "remix/component";

import { fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { mergeMix, raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { focusVisible, hover, when } from "@sdxc/u/state";
import { leading, tracking, weight } from "@sdxc/u/typography";

/**
 * Prop types for {@link BlogMasthead}.
 */
export namespace BlogMasthead {
	/** Every native `<header>` attribute, plus the blog's identity. */
	export interface Props extends Omit<TagProps<"header">, "children" | "title"> {
		/** The blog's name. */
		title: string;
		/** The blog's home, which the title links to. */
		href: string;
		/** One line under the title saying what the blog is about. */
		tagline?: RemixNode;
		/** A logo or glyph beside the title, drawn at 2.75rem square when it is an SVG. */
		mark?: RemixNode;
		/** A band under the title, clipped to the masthead's rounded corners. */
		art?: RemixNode;
	}
}

/**
 * Renders the masthead as a `<header>`: the mark and title with the tagline under it, then
 * the art band across the full width.
 *
 * @param handle Runtime handle carrying the header's props.
 * @returns The render function producing the masthead.
 * @example
 * <BlogMasthead title="Field Notes" href="/" tagline="Small fixes, written down." />
 */
export function BlogMasthead(handle: Handle<BlogMasthead.Props>) {
	return () => {
		let { title, href, tagline, mark, art, mix, ...rest } = handle.props;

		return (
			<header
				data-slot="blog-masthead"
				{...rest}
				mix={mergeMix([vstack({ gap: 5, align: "stretch" })], mix)}
			>
				<div mix={[hstack({ gap: 3, align: "center" }), raw({ minInlineSize: 0 })]}>
					{mark === undefined ? null : (
						<span
							data-slot="blog-masthead-mark"
							mix={[
								raw({ display: "inline-flex", flexShrink: 0, color: "var(--ui-brand-fg)" }),
								when("& > svg", raw({ inlineSize: "2.75rem", blockSize: "2.75rem" })),
							]}
						>
							{mark}
						</span>
					)}
					<div mix={[vstack({ gap: 1, align: "start" }), raw({ minInlineSize: 0 })]}>
						<p
							data-slot="blog-masthead-title"
							mix={[
								m(0),
								weight("extrabold"),
								leading("tight"),
								tracking("-0.03em"),
								raw({ fontSize: "clamp(2rem, 1.5rem + 2vw, 2.875rem)", overflowWrap: "anywhere" }),
							]}
						>
							<a
								href={href}
								mix={[
									fg("neutral.emphasis"),
									raw({ textDecoration: "none" }),
									hover(fg("brand")),
									focusVisible(
										raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "3px" }),
									),
								]}
							>
								{title}
							</a>
						</p>
						{tagline === undefined ? null : (
							<p
								data-slot="blog-masthead-tagline"
								mix={[m(0), fg("neutral.muted"), raw({ fontSize: "1.0625rem" })]}
							>
								{tagline}
							</p>
						)}
					</div>
				</div>
				{art === undefined ? null : (
					<div
						data-slot="blog-masthead-art"
						mix={[rounded("lg"), raw({ overflow: "hidden", position: "relative" })]}
					>
						{art}
					</div>
				)}
			</header>
		);
	};
}
