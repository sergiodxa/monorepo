/**
 * A library catalogue card, typed on ruled stock with a red margin line and a punched hole: a
 * call line, the heading, the facts and a note in the owner's hand. It files a book, a record
 * or any object a personal collection catalogues.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";

import { resolveHeadingLevel, TAG_BY_LEVEL } from "../components/heading-scope.js";

/** The height of one ruled line, which every part's spacing is a multiple of. */
const LINE = "var(--ui-catalogue-card-line, 1.6rem)";

/** The typewriter face the card is typed in. */
const TYPED =
	"var(--ui-catalogue-card-font-family, var(--ui-font-mono, ui-monospace, 'SF Mono', Menlo, monospace))";

/**
 * Prop types for {@link CatalogueCard} and its compound parts.
 */
export namespace CatalogueCard {
	/**
	 * The custom properties the card reads, set on it through `mix` or `style`; each falls back
	 * to the default look.
	 */
	export interface CustomProperties {
		/** The card stock, cream in either scheme. */
		"--ui-catalogue-card-bg"?: string;
		/** The typed text's colour. */
		"--ui-catalogue-card-fg"?: string;
		/** The height of one ruled line; every part sits on the ruling. */
		"--ui-catalogue-card-line"?: string;
		/** The colour of the ruled lines. */
		"--ui-catalogue-card-rule-color"?: string;
		/** The colour of the margin line and of the handwritten note. */
		"--ui-catalogue-card-accent"?: string;
		/** The typed text's typeface. */
		"--ui-catalogue-card-font-family"?: string;
		/** The note's typeface. */
		"--ui-catalogue-card-note-font-family"?: string;
		/** What shows through the punched hole, usually the page behind the card. */
		"--ui-catalogue-card-hole-bg"?: string;
	}

	/** Every native `<div>` attribute. */
	export interface Props extends TagProps<"div"> {}

	/** Every native `<p>` attribute; each child element is one end of the line. */
	export interface CallProps extends TagProps<"p"> {}

	/** Every native heading attribute. */
	export interface HeadingProps extends TagProps<"h1"> {}

	/** Every native `<p>` attribute. */
	export interface BodyProps extends TagProps<"p"> {}

	/** Every native `<p>` attribute. */
	export interface NoteProps extends TagProps<"p"> {}
}

/**
 * Renders the card: cream stock ruled every `--ui-catalogue-card-line`, a margin line past
 * the typed indent and a hole punched at the foot, typed in a monospaced face at one line
 * per row so every part sits on the ruling.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the card.
 * @example
 * <CatalogueCard>
 * 	<CatalogueCard.Call><span>FEN 26·312</span><span>Winter shelf</span></CatalogueCard.Call>
 * 	<CatalogueCard.Heading>FENWICK, Ada.</CatalogueCard.Heading>
 * 	<CatalogueCard.Body>The Weather in the House. 2026. 312 pp.</CatalogueCard.Body>
 * 	<CatalogueCard.Note>Read it a chapter a night, the way it asks.</CatalogueCard.Note>
 * </CatalogueCard>
 */
export function CatalogueCard(handle: Handle<CatalogueCard.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let rule =
			"var(--ui-catalogue-card-rule-color, color-mix(in oklch, var(--ui-color-brand-500, oklch(0.64 0.15 275)) 22%, transparent))";
		let accent = "var(--ui-catalogue-card-accent, var(--ui-color-danger-600, oklch(0.55 0.19 27)))";
		return (
			<div
				data-slot="catalogue-card"
				{...rest}
				mix={mergeMix(
					[
						raw({
							position: "relative",
							boxSizing: "border-box",
							maxInlineSize: "34rem",
							padding: `calc(${LINE} * 0.75) 1.5rem calc(${LINE} * 1.25) 3.5rem`,
							backgroundColor:
								"var(--ui-catalogue-card-bg, var(--ui-color-warning-50, oklch(0.97 0.042 80)))",
							backgroundImage: `linear-gradient(to right, transparent 2.75rem, color-mix(in oklch, ${accent} 55%, transparent) 2.75rem 2.82rem, transparent 2.82rem), repeating-linear-gradient(to bottom, transparent 0 calc(${LINE} - 1px), ${rule} calc(${LINE} - 1px) ${LINE})`,
							backgroundPosition: `0 0, 0 calc(${LINE} * 0.75)`,
							borderRadius: "3px",
							boxShadow:
								"0 1px 2px color-mix(in oklch, black 15%, transparent), 0 8px 20px -14px color-mix(in oklch, black 50%, transparent)",
							color: "var(--ui-catalogue-card-fg, var(--ui-color-neutral-900, oklch(0.28 0 0)))",
							fontFamily: TYPED,
							fontSize: "0.875rem",
							lineHeight: LINE,
							overflowWrap: "anywhere",
							"&::after": {
								content: '""',
								position: "absolute",
								insetBlockEnd: "0.5rem",
								insetInlineStart: "50%",
								inlineSize: "1rem",
								blockSize: "1rem",
								marginInlineStart: "-0.5rem",
								borderRadius: "50%",
								backgroundColor: "var(--ui-catalogue-card-hole-bg, var(--ui-bg, Canvas))",
								boxShadow: "inset 0 1px 2px color-mix(in oklch, black 25%, transparent)",
							},
						}),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * The card's top line, its children spread to either end, such as the call number at the start
 * and the shelf at the end; it wraps to a second line when both will not fit.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the line.
 * @example <CatalogueCard.Call><span>FEN 26·312</span><span>Winter shelf</span></CatalogueCard.Call>
 */
CatalogueCard.Call = function CatalogueCardCall(handle: Handle<CatalogueCard.CallProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="catalogue-card-call"
				{...rest}
				mix={mergeMix(
					[
						raw({
							margin: 0,
							display: "flex",
							flexWrap: "wrap",
							justifyContent: "space-between",
							columnGap: "1rem",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The entry it is filed under, such as `SURNAME, Given.`, in the heading element matching the
 * nearest ambient heading level and typed like the rest of the card.
 *
 * @param handle Runtime handle carrying the host heading element's props.
 * @returns The render function producing the heading.
 * @example <CatalogueCard.Heading>FENWICK, Ada.</CatalogueCard.Heading>
 */
CatalogueCard.Heading = function CatalogueCardHeading(handle: Handle<CatalogueCard.HeadingProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let level = resolveHeadingLevel(handle);
		let Tag = TAG_BY_LEVEL[level];
		return (
			<Tag
				data-slot="catalogue-card-heading"
				{...rest}
				data-heading-level={level}
				mix={mergeMix(
					[raw({ margin: 0, font: "inherit", lineHeight: LINE, letterSpacing: "0.02em" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * The facts under the heading (title, date, extent), indented two characters as a typed card
 * continues an entry.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the facts.
 * @example <CatalogueCard.Body>The Weather in the House. 2026. 312 pp.</CatalogueCard.Body>
 */
CatalogueCard.Body = function CatalogueCardBody(handle: Handle<CatalogueCard.BodyProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="catalogue-card-body"
				{...rest}
				mix={mergeMix([raw({ margin: 0, paddingInlineStart: "2ch" })], mix)}
			/>
		);
	};
};

/**
 * A note in the owner's hand, a line below the typing, in the margin line's colour.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the note.
 * @example <CatalogueCard.Note>Read it a chapter a night.</CatalogueCard.Note>
 */
CatalogueCard.Note = function CatalogueCardNote(handle: Handle<CatalogueCard.NoteProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="catalogue-card-note"
				{...rest}
				mix={mergeMix(
					[
						raw({
							margin: `${LINE} 0 0`,
							fontFamily:
								"var(--ui-catalogue-card-note-font-family, var(--ui-font-sans, sans-serif))",
							fontStyle: "italic",
							fontSize: "1.0625rem",
							lineHeight: LINE,
							color:
								"var(--ui-catalogue-card-accent, var(--ui-color-danger-600, oklch(0.55 0.19 27)))",
						}),
					],
					mix,
				)}
			/>
		);
	};
};
