/**
 * A photographer's contact sheet: every frame of a roll printed small on black paper, each
 * with its edge number, and the pick ringed in grease pencil. `FilmStrip` lays the same
 * frames along a sprocketed strip of film.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";

/** The film base both pieces are printed on, dark in either scheme. */
const FILM_BASE = "var(--ui-contact-sheet-bg, var(--ui-color-neutral-950, oklch(0.18 0.0 0)))";

/** The light text and sprocket holes against the film base. */
const ON_FILM = "var(--ui-contact-sheet-fg, var(--ui-color-neutral-100, oklch(0.94 0.0 0)))";

/**
 * Prop types for {@link ContactSheet}, its parts and {@link FilmStrip}.
 */
export namespace ContactSheet {
	/**
	 * The custom properties the sheet reads, set on it through `mix` or `style`; each falls back
	 * to the default look.
	 */
	export interface CustomProperties {
		/** The paper's colour; black by default in either scheme. */
		"--ui-contact-sheet-bg"?: string;
		/** The text colour on the paper. */
		"--ui-contact-sheet-fg"?: string;
		/** The narrowest a frame gets before the sheet drops a column. */
		"--ui-contact-sheet-frame-min"?: string;
		/** The space between frames. */
		"--ui-contact-sheet-gap"?: string;
		/** Every print's aspect ratio, such as `3 / 4` for half-frame. */
		"--ui-contact-sheet-ratio"?: string;
		/** The edge numbers' colour. */
		"--ui-contact-sheet-number-fg"?: string;
		/** The edge numbers' typeface. */
		"--ui-contact-sheet-number-font-family"?: string;
		/** The grease pencil's colour. */
		"--ui-contact-sheet-pick-color"?: string;
	}

	/** Every native `<ol>` attribute. */
	export interface Props extends TagProps<"ol"> {}

	/** Every native `<li>` attribute, plus the ring that marks the pick. */
	export interface FrameProps extends TagProps<"li"> {
		/**
		 * Rings the frame in grease pencil as the pick; the text names the ring for assistive
		 * technology, such as "Noor's pick".
		 */
		pick?: string;
	}

	/** Every native `<div>` attribute; holds the frame's image. */
	export interface PrintProps extends TagProps<"div"> {}

	/** Every native `<span>` attribute; holds the frame's edge number. */
	export interface NumberProps extends TagProps<"span"> {}
}

/**
 * Renders the sheet as an `<ol>` of frames on black paper, as many across as fit at
 * `--ui-contact-sheet-frame-min`, in reading order.
 *
 * @param handle Runtime handle carrying the host `<ol>`'s props.
 * @returns The render function producing the sheet.
 * @example
 * <ContactSheet aria-label="Roll 12">
 * 	<ContactSheet.Frame pick="My pick">
 * 		<ContactSheet.Print><img src="/12/07.jpg" alt="The tram at dusk" /></ContactSheet.Print>
 * 		<ContactSheet.Number>7 · 7A</ContactSheet.Number>
 * 	</ContactSheet.Frame>
 * </ContactSheet>
 */
export function ContactSheet(handle: Handle<ContactSheet.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ol
				data-slot="contact-sheet"
				{...rest}
				mix={mergeMix(
					[
						raw({
							listStyle: "none",
							margin: 0,
							padding: "clamp(0.75rem, 3%, 1.25rem)",
							display: "grid",
							gridTemplateColumns:
								"repeat(auto-fill, minmax(min(100%, var(--ui-contact-sheet-frame-min, 6.5rem)), 1fr))",
							gap: "var(--ui-contact-sheet-gap, 0.75rem)",
							backgroundColor: FILM_BASE,
							color: ON_FILM,
						}),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * One frame as an `<li>`, its print above its number. With `pick` it is ringed in a loose
 * grease-pencil loop drawn over the print, named for assistive technology by `pick`.
 *
 * @param handle Runtime handle carrying the host `<li>`'s props.
 * @returns The render function producing the frame.
 * @example <ContactSheet.Frame>…</ContactSheet.Frame>
 */
ContactSheet.Frame = function ContactSheetFrame(handle: Handle<ContactSheet.FrameProps>) {
	return () => {
		let { children, mix, pick, ...rest } = handle.props;
		return (
			<li
				data-slot="contact-sheet-frame"
				{...rest}
				data-pick={pick === undefined ? undefined : ""}
				mix={mergeMix(
					[
						raw({
							position: "relative",
							display: "flex",
							flexDirection: "column",
							gap: "0.3rem",
							minInlineSize: 0,
							"& a": { color: "inherit", textDecoration: "none" },
							"& a:focus-visible": { outline: "2px solid currentColor", outlineOffset: "2px" },
						}),
					],
					mix,
				)}
			>
				{children}
				{pick === undefined ? null : (
					<span
						data-slot="contact-sheet-pick"
						role="img"
						aria-label={pick}
						mix={[
							raw({
								position: "absolute",
								inset: "-6px -6px 0.9rem",
								border:
									"3px solid var(--ui-contact-sheet-pick-color, var(--ui-color-danger-500, oklch(0.64 0.19 27)))",
								borderRadius: "46% 54% 40% 60% / 55% 45% 55% 45%",
								rotate: "-4deg",
								pointerEvents: "none",
							}),
						]}
					/>
				)}
			</li>
		);
	};
};

/**
 * The frame's image, cropped to the sheet's `--ui-contact-sheet-ratio`; an `<img>`, `<svg>`
 * or `<picture>` inside fills it.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the print.
 * @example <ContactSheet.Print><img src="/12/07.jpg" alt="" /></ContactSheet.Print>
 */
ContactSheet.Print = function ContactSheetPrint(handle: Handle<ContactSheet.PrintProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="contact-sheet-print"
				{...rest}
				mix={mergeMix([printBox("var(--ui-contact-sheet-ratio, 3 / 4)")], mix)}
			/>
		);
	};
};

/**
 * The frame's edge number in the film's amber, as printed along the rebate, such as `7 · 7A`.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the number.
 * @example <ContactSheet.Number>7 · 7A</ContactSheet.Number>
 */
ContactSheet.Number = function ContactSheetNumber(handle: Handle<ContactSheet.NumberProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="contact-sheet-number"
				{...rest}
				mix={mergeMix(
					[
						raw({
							fontFamily:
								"var(--ui-contact-sheet-number-font-family, var(--ui-font-mono, ui-monospace, monospace))",
							fontSize: "0.625rem",
							letterSpacing: "0.04em",
							fontVariantNumeric: "tabular-nums",
							color:
								"var(--ui-contact-sheet-number-fg, var(--ui-color-warning-400, oklch(0.75 0.12 80)))",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A box cropped to `ratio`, its image filling it.
 *
 * @param ratio The CSS aspect ratio, usually a custom property.
 */
function printBox(ratio: string) {
	return raw({
		aspectRatio: ratio,
		overflow: "hidden",
		"& > :is(img, svg, picture, video)": {
			display: "block",
			inlineSize: "100%",
			blockSize: "100%",
			objectFit: "cover",
		},
	});
}

/**
 * Prop types for {@link FilmStrip}.
 */
export namespace FilmStrip {
	/**
	 * The custom properties the strip reads, set on it through `mix` or `style`; each falls back
	 * to the default look.
	 */
	export interface CustomProperties {
		/** The film's colour; black by default in either scheme. */
		"--ui-film-strip-bg"?: string;
		/** The sprocket holes' colour, which shows the surface behind the film. */
		"--ui-film-strip-hole-color"?: string;
		/** Every frame's aspect ratio. */
		"--ui-film-strip-ratio"?: string;
	}

	/** Every native `<ol>` attribute; pass `aria-hidden="true"` for a strip that only decorates. */
	export interface Props extends TagProps<"ol"> {}

	/** Every native `<li>` attribute; holds the frame's image. */
	export interface FrameProps extends TagProps<"li"> {}
}

/**
 * A strip of film as an `<ol>`: sprocket holes along both edges and every frame sharing the
 * strip's width, so a whole roll reads at a glance above an album or a page.
 *
 * @param handle Runtime handle carrying the host `<ol>`'s props.
 * @returns The render function producing the strip.
 * @example
 * <FilmStrip aria-hidden="true">
 * 	<FilmStrip.Frame><img src="/12/01.jpg" alt="" /></FilmStrip.Frame>
 * </FilmStrip>
 */
export function FilmStrip(handle: Handle<FilmStrip.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let hole =
			"radial-gradient(circle, var(--ui-film-strip-hole-color, var(--ui-color-neutral-100, oklch(0.94 0.0 0))) 0 2.2px, transparent 2.6px)";
		return (
			<ol
				data-slot="film-strip"
				{...rest}
				mix={mergeMix(
					[
						raw({
							listStyle: "none",
							margin: 0,
							padding: "14px 6px",
							display: "grid",
							gridAutoFlow: "column",
							gridAutoColumns: "minmax(0, 1fr)",
							gap: "4px",
							backgroundColor:
								"var(--ui-film-strip-bg, var(--ui-color-neutral-950, oklch(0.18 0.0 0)))",
							backgroundImage: `${hole}, ${hole}`,
							backgroundSize: "12px 12px",
							backgroundPosition: "0 1px, 0 calc(100% + 5px)",
							backgroundRepeat: "repeat-x",
							borderRadius: "2px",
						}),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * One frame on the strip as an `<li>`, cropped to `--ui-film-strip-ratio`.
 *
 * @param handle Runtime handle carrying the host `<li>`'s props.
 * @returns The render function producing the frame.
 * @example <FilmStrip.Frame><img src="/12/01.jpg" alt="" /></FilmStrip.Frame>
 */
FilmStrip.Frame = function FilmStripFrame(handle: Handle<FilmStrip.FrameProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<li
				data-slot="film-strip-frame"
				{...rest}
				mix={mergeMix([printBox("var(--ui-film-strip-ratio, 3 / 4)")], mix)}
			/>
		);
	};
};
