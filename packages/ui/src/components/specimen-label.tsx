/**
 * A museum label for one object in a collection: a catalogue number led by a colour key, the
 * object's name, a line of facts and a note in the keeper's voice, each a part, so a cabinet,
 * a record shelf or a photo credit labels every object alike.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";

/** Colour {@link SpecimenLabel} keys its number with when `tone` is omitted. */
const DEFAULT_TONE: SpecimenLabel.Tone = "brand";

/**
 * Prop types for {@link SpecimenLabel} and its compound parts.
 */
export namespace SpecimenLabel {
	/** The semantic colour the number's key square takes; `--ui-specimen-label-key` overrides it. */
	export type Tone = "brand" | "neutral" | "success" | "warning" | "danger";

	/**
	 * The custom properties the label's parts read, set on the label through `mix` or `style`.
	 * Each one falls back to the default look, so a caller sets only what it changes.
	 */
	export interface CustomProperties {
		/** The key square's colour, such as one colour per collection; the tone's by default. */
		"--ui-specimen-label-key"?: string;
		/** The card's surface. */
		"--ui-specimen-label-bg"?: string;
		/** The card's text colour. */
		"--ui-specimen-label-fg"?: string;
		/** The card's border colour. */
		"--ui-specimen-label-border-color"?: string;
		/** The card's shadow; `none` lays it flat. */
		"--ui-specimen-label-shadow"?: string;
		/** The card's padding. */
		"--ui-specimen-label-padding"?: string;
		/** Space between the parts. */
		"--ui-specimen-label-gap"?: string;
		/** The number's and meta line's typeface, a monospace by default. */
		"--ui-specimen-label-mono-font-family"?: string;
		/** The title's typeface. */
		"--ui-specimen-label-title-font-family"?: string;
		/** The title's size. */
		"--ui-specimen-label-title-font-size"?: string;
		/** The title's weight. */
		"--ui-specimen-label-title-font-weight"?: string;
		/** The meta line's text colour. */
		"--ui-specimen-label-meta-fg"?: string;
		/** The note's typeface, an italic serif by default. */
		"--ui-specimen-label-note-font-family"?: string;
		/** The note's size. */
		"--ui-specimen-label-note-font-size"?: string;
	}

	/** Every native `<div>` attribute, plus the colour of the number's key. */
	export interface Props extends TagProps<"div"> {
		/** @default "brand" */
		tone?: Tone;
	}

	/** Every native `<span>` attribute; holds the catalogue number, such as `KY·004`. */
	export interface NumberProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; holds the object's name. */
	export interface TitleProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; holds a line of facts such as maker, place and year. */
	export interface MetaProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; holds the keeper's aside about the object. */
	export interface NoteProps extends TagProps<"span"> {}
}

/**
 * Renders the label as a small card stacking its parts in the order written. Its parts are
 * `<span>`s set as blocks, so a whole label can sit inside a link to its object. Restyle it
 * through {@link SpecimenLabel.CustomProperties}.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the label.
 * @example
 * <SpecimenLabel tone="success">
 * 	<SpecimenLabel.Number>KY·004</SpecimenLabel.Number>
 * 	<SpecimenLabel.Title>The diary key</SpecimenLabel.Title>
 * 	<SpecimenLabel.Meta>Brass · c. 1960 · 38 mm</SpecimenLabel.Meta>
 * 	<SpecimenLabel.Note>Found in a sewing tin. The diary is still missing.</SpecimenLabel.Note>
 * </SpecimenLabel>
 */
export function SpecimenLabel(handle: Handle<SpecimenLabel.Props>) {
	return () => {
		let { mix, tone, ...rest } = handle.props;
		let resolvedTone = tone ?? DEFAULT_TONE;
		return (
			<div
				data-slot="specimen-label"
				{...rest}
				data-tone={resolvedTone}
				mix={mergeMix(
					[
						raw({
							"--ui-specimen-label-tone": `var(--ui-${resolvedTone}-bg-solid)`,
							display: "flex",
							flexDirection: "column",
							alignItems: "stretch",
							gap: "var(--ui-specimen-label-gap, 0.375rem)",
							minInlineSize: "0",
							padding: "var(--ui-specimen-label-padding, 0.75rem 0.875rem 0.875rem)",
							backgroundColor:
								"var(--ui-specimen-label-bg, var(--ui-surface-raised, var(--ui-bg)))",
							color: "var(--ui-specimen-label-fg, var(--ui-neutral-fg-emphasis))",
							border: "1px solid var(--ui-specimen-label-border-color, var(--ui-neutral-border))",
							boxShadow:
								"var(--ui-specimen-label-shadow, 0 1px 0 var(--ui-neutral-border), 0 10px 24px -18px rgb(0 0 0 / 0.5))",
						}),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * The catalogue number in small monospace capitals, led by a square of the label's key
 * colour, so labels from one collection read as a set at a glance.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the number.
 * @example <SpecimenLabel.Number>RC·004</SpecimenLabel.Number>
 */
SpecimenLabel.Number = function SpecimenLabelNumber(handle: Handle<SpecimenLabel.NumberProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<span
				data-slot="specimen-label-number"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							alignItems: "center",
							gap: "0.375rem",
							fontFamily:
								"var(--ui-specimen-label-mono-font-family, var(--ui-font-mono, monospace))",
							fontSize: "0.75rem",
							fontWeight: "600",
							letterSpacing: "0.06em",
							textTransform: "uppercase",
							lineHeight: "1.4",
							fontVariantNumeric: "tabular-nums",
						}),
					],
					mix,
				)}
			>
				<span
					aria-hidden="true"
					data-slot="specimen-label-key"
					mix={[
						raw({
							flex: "none",
							inlineSize: "0.7rem",
							blockSize: "0.7rem",
							backgroundColor: "var(--ui-specimen-label-key, var(--ui-specimen-label-tone))",
						}),
					]}
				/>
				{children}
			</span>
		);
	};
};

/**
 * The object's name, set large and tight so it carries the label.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the title.
 * @example <SpecimenLabel.Title>The diary key</SpecimenLabel.Title>
 */
SpecimenLabel.Title = function SpecimenLabelTitle(handle: Handle<SpecimenLabel.TitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="specimen-label-title"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "block",
							fontFamily: "var(--ui-specimen-label-title-font-family, inherit)",
							fontSize: "var(--ui-specimen-label-title-font-size, 1.125rem)",
							fontWeight: "var(--ui-specimen-label-title-font-weight, 700)",
							lineHeight: "1.1",
							letterSpacing: "-0.02em",
							textWrap: "balance",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A line of facts in small muted monospace capitals: maker, place, date, material.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the line.
 * @example <SpecimenLabel.Meta>Brass · c. 1960 · 38 mm</SpecimenLabel.Meta>
 */
SpecimenLabel.Meta = function SpecimenLabelMeta(handle: Handle<SpecimenLabel.MetaProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="specimen-label-meta"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "block",
							fontFamily:
								"var(--ui-specimen-label-mono-font-family, var(--ui-font-mono, monospace))",
							fontSize: "0.6875rem",
							letterSpacing: "0.06em",
							textTransform: "uppercase",
							lineHeight: "1.4",
							color: "var(--ui-specimen-label-meta-fg, var(--ui-neutral-fg-muted))",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The keeper's aside about the object, set in an italic serif so it reads as a hand-written
 * note beside the catalogue's facts.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the note.
 * @example <SpecimenLabel.Note>Found in a sewing tin.</SpecimenLabel.Note>
 */
SpecimenLabel.Note = function SpecimenLabelNote(handle: Handle<SpecimenLabel.NoteProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="specimen-label-note"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "block",
							fontFamily:
								"var(--ui-specimen-label-note-font-family, var(--ui-font-serif, Georgia, serif))",
							fontStyle: "italic",
							fontSize: "var(--ui-specimen-label-note-font-size, 0.9375rem)",
							lineHeight: "1.4",
							textWrap: "pretty",
						}),
					],
					mix,
				)}
			/>
		);
	};
};
