/**
 * An entry kept the way a hand-kept book keeps it, built from parts: a margin holding what
 * kind of entry it is and the day it was written, and the entry's body beside it. On a narrow
 * column the margin sits above the body, so a commonplace book reads well on a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";
import { container, vstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";

/** Container the entry names, so its margin moves beside the body by the entry's own width. */
const CONTAINER_NAME = "ui-margin-entry";

/** Entry width from which the margin takes a column of its own. */
const MARGIN_COLUMN_WIDTH = "36rem";

/** How {@link MarginEntry.Date} writes its day when no `format` is given. */
const DEFAULT_FORMAT: Intl.DateTimeFormatOptions = {
	day: "numeric",
	month: "short",
	year: "numeric",
	timeZone: "UTC",
};

/**
 * Prop types for {@link MarginEntry} and its compound parts.
 */
export namespace MarginEntry {
	/** What the entry shares with its parts. */
	export interface Context {
		locale: string;
	}

	/**
	 * The custom properties the entry reads, set on it through `mix` or `style`; each falls
	 * back to the default look.
	 */
	export interface CustomProperties {
		/** The margin's width beside the body; 8.5rem by default. */
		"--ui-margin-entry-margin-width"?: string;
		/** The space between the margin and the body; 2rem by default. */
		"--ui-margin-entry-gap"?: string;
		/** The rule under each entry; `transparent` hides it. */
		"--ui-margin-entry-rule-color"?: string;
		/** The label's colour. */
		"--ui-margin-entry-label-fg"?: string;
		/** The `font-variant-caps` the label is set in; `all-small-caps` by default. */
		"--ui-margin-entry-label-caps"?: string;
		/** The date's colour. */
		"--ui-margin-entry-date-fg"?: string;
	}

	/** Every native `<article>` attribute, plus the locale its dates are written in. */
	export interface Props extends TagProps<"article"> {
		/** @default "en-US" */
		locale?: string;
	}

	/** Every native `<div>` attribute. */
	export interface MarginProps extends TagProps<"div"> {}

	/** Every native `<span>` attribute. */
	export interface LabelProps extends TagProps<"span"> {}

	/** Every native `<time>` attribute, plus the day it states. */
	export interface DateProps extends Omit<TagProps<"time">, "datetime"> {
		/** The day it was written, as `YYYY-MM-DD`, read as a calendar date in UTC. */
		date: string;
		/** How the day is written, always in UTC; day, short month and year by default. */
		format?: Intl.DateTimeFormatOptions;
		/** Replaces the formatted day as the visible text; `datetime` still carries `date`. */
		children?: RemixNode;
	}

	/** Every native `<div>` attribute. */
	export interface BodyProps extends TagProps<"div"> {}
}

/**
 * Renders the entry as an `<article>` ruled underneath, its {@link MarginEntry.Margin} and
 * {@link MarginEntry.Body} side by side from a 36rem-wide entry and stacked below that.
 *
 * @param handle Runtime handle carrying the article's props.
 * @returns The render function producing the entry.
 * @example
 * <MarginEntry>
 * 	<MarginEntry.Margin>
 * 		<MarginEntry.Label>Overheard</MarginEntry.Label>
 * 		<MarginEntry.Date date="2026-11-02" />
 * 	</MarginEntry.Margin>
 * 	<MarginEntry.Body><p>“The ferry waits for nobody but the tide.”</p></MarginEntry.Body>
 * </MarginEntry>
 */
export function MarginEntry(handle: Handle<MarginEntry.Props, MarginEntry.Context>) {
	return () => {
		let { children, locale = "en-US", mix, ...rest } = handle.props;
		handle.context.set({ locale });
		return (
			<article
				data-slot="margin-entry"
				{...rest}
				mix={mergeMix(
					[
						container(CONTAINER_NAME, "inline-size"),
						raw({
							paddingBlock: "1.75rem",
							borderBlockEnd:
								"1px solid var(--ui-margin-entry-rule-color, var(--ui-neutral-border))",
						}),
					],
					mix,
				)}
			>
				<div
					mix={[
						raw({ display: "grid", gap: "0.5rem" }),
						at(
							MARGIN_COLUMN_WIDTH,
							CONTAINER_NAME,
							raw({
								gridTemplateColumns: "var(--ui-margin-entry-margin-width, 8.5rem) minmax(0, 1fr)",
								columnGap: "var(--ui-margin-entry-gap, 2rem)",
							}),
						),
					]}
				>
					{children}
				</div>
			</article>
		);
	};
}

/**
 * The margin: what it holds stacks in a narrow column, such as a label over a date.
 *
 * @param handle Runtime handle carrying the margin's props.
 * @returns The render function producing the margin.
 * @example <MarginEntry.Margin><MarginEntry.Date date="2026-11-02" /></MarginEntry.Margin>
 */
MarginEntry.Margin = function MarginEntryMargin(handle: Handle<MarginEntry.MarginProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="margin-entry-margin"
				{...rest}
				mix={mergeMix(
					[vstack({ gap: 0, align: "start" }), raw({ paddingBlockStart: "0.25rem" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * The entry's kind in small capitals, such as "Overheard" or "Copied out".
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the label.
 * @example <MarginEntry.Label>Thought</MarginEntry.Label>
 */
MarginEntry.Label = function MarginEntryLabel(handle: Handle<MarginEntry.LabelProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="margin-entry-label"
				{...rest}
				mix={mergeMix(
					[
						raw({
							fontVariantCaps: "var(--ui-margin-entry-label-caps, all-small-caps)",
							letterSpacing: "0.06em",
							color: "var(--ui-margin-entry-label-fg, var(--ui-brand-fg))",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The day it was written as a `<time>`, in the entry's locale and old-style figures, read in UTC.
 * Wrap it in a link to make the date the entry's permalink.
 *
 * @param handle Runtime handle carrying the `<time>`'s props.
 * @returns The render function producing the date.
 * @example <MarginEntry.Date date="2026-11-02" />
 */
MarginEntry.Date = function MarginEntryDate(handle: Handle<MarginEntry.DateProps>) {
	return () => {
		let { children, date, format, mix, ...rest } = handle.props;
		let entry = handle.context.get(MarginEntry) as MarginEntry.Context | undefined;
		return (
			<time
				data-slot="margin-entry-date"
				{...rest}
				datetime={date}
				mix={mergeMix(
					[
						raw({
							fontSize: "0.9375rem",
							fontVariantNumeric: "oldstyle-nums",
							color: "var(--ui-margin-entry-date-fg, var(--ui-neutral-fg-muted))",
						}),
					],
					mix,
				)}
			>
				{children ??
					new Intl.DateTimeFormat(entry?.locale ?? "en-US", {
						...(format ?? DEFAULT_FORMAT),
						timeZone: "UTC",
					}).format(new Date(`${date}T00:00:00Z`))}
			</time>
		);
	};
};

/**
 * The entry itself, its children stacked with a little space, in the body's column.
 *
 * @param handle Runtime handle carrying the body's props.
 * @returns The render function producing the body.
 * @example <MarginEntry.Body><p>…</p></MarginEntry.Body>
 */
MarginEntry.Body = function MarginEntryBody(handle: Handle<MarginEntry.BodyProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="margin-entry-body"
				{...rest}
				mix={mergeMix([vstack({ gap: 2, align: "stretch" }), raw({ minInlineSize: "0" })], mix)}
			/>
		);
	};
};
