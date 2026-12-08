/**
 * A book's jacket at 2:3, as wide as its container: the art you pass fills it, a shade along
 * the spine edge and a soft shadow make it read as a bound book, and its accessible name says
 * which book it is, or it stays silent beside the book's own title.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";

/**
 * Prop types for {@link BookCover}.
 */
export namespace BookCover {
	/**
	 * The custom properties the cover reads, set on it through `mix` or `style`; each falls
	 * back to the default look.
	 */
	export interface CustomProperties {
		/** The ground behind the art, seen while an image loads. */
		"--ui-book-cover-bg"?: string;
		/** The cover's shadow, as a `box-shadow`. */
		"--ui-book-cover-shadow"?: string;
		/** The corner radius on the fore edge; the spine edge stays near square. */
		"--ui-book-cover-radius"?: string;
		/** The spine shade's width; 3% of the cover by default. */
		"--ui-book-cover-spine-width"?: string;
		/** The spine shade's colour. */
		"--ui-book-cover-spine-color"?: string;
		/** The width ratio of the jacket; `2 / 3` by default. */
		"--ui-book-cover-aspect-ratio"?: string;
	}

	/**
	 * Every native `<div>` attribute; `aria-label` (or `aria-labelledby`) names the book, such
	 * as "Cover of The Weir at Hollin", and without one the cover is hidden as decoration.
	 */
	export interface Props extends TagProps<"div"> {}
}

/**
 * Renders the jacket around its art: an `<svg>` or `<img>` child fills it edge to edge. With
 * an accessible name it is one image to assistive tech; without, it is decoration.
 *
 * @param handle Runtime handle carrying the cover's props.
 * @returns The render function producing the cover.
 * @example
 * <BookCover aria-label="Cover of The Weir at Hollin">
 * 	<svg viewBox="0 0 200 300">…</svg>
 * </BookCover>
 * @example <BookCover><img src="/covers/weir.jpg" alt="" /></BookCover>
 */
export function BookCover(handle: Handle<BookCover.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let named = rest["aria-label"] !== undefined || rest["aria-labelledby"] !== undefined;
		return (
			<div
				role={named ? "img" : undefined}
				aria-hidden={named ? undefined : "true"}
				data-slot="book-cover"
				{...rest}
				mix={mergeMix(
					[
						raw({
							position: "relative",
							display: "block",
							inlineSize: "100%",
							aspectRatio: "var(--ui-book-cover-aspect-ratio, 2 / 3)",
							overflow: "hidden",
							backgroundColor: "var(--ui-book-cover-bg, var(--ui-neutral-bg-tint))",
							borderStartStartRadius: "1px",
							borderEndStartRadius: "1px",
							borderStartEndRadius: "var(--ui-book-cover-radius, 3px)",
							borderEndEndRadius: "var(--ui-book-cover-radius, 3px)",
							boxShadow:
								"var(--ui-book-cover-shadow, 0 1px 1px oklch(0.2 0.02 60 / 0.18), 0 10px 24px -12px oklch(0.2 0.02 60 / 0.45))",
							"& > :where(svg, img, picture)": {
								display: "block",
								inlineSize: "100%",
								blockSize: "100%",
								objectFit: "cover",
							},
							"&::after": {
								content: "''",
								position: "absolute",
								insetBlock: "0",
								insetInlineStart: "0",
								inlineSize: "var(--ui-book-cover-spine-width, 3%)",
								backgroundImage:
									"linear-gradient(to right, var(--ui-book-cover-spine-color, oklch(0 0 0 / 0.16)), oklch(1 0 0 / 0.06) 70%, transparent)",
								pointerEvents: "none",
							},
							"&:dir(rtl)::after": {
								backgroundImage:
									"linear-gradient(to left, var(--ui-book-cover-spine-color, oklch(0 0 0 / 0.16)), oklch(1 0 0 / 0.06) 70%, transparent)",
							},
						}),
					],
					mix,
				)}
			/>
		);
	};
}
