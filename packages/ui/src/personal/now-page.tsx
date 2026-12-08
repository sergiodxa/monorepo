/**
 * What someone is doing these days, as a now page of a few labelled rows and the day it was
 * last rewritten, set as a ruled list or as a note pinned to a door. Each row can point into
 * the collection the line comes from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";
import { container } from "@sdxc/u/layout";

/** The container rows lay themselves out against. */
const CONTAINER_NAME = "ui-now-page";

/** List width from which a row's label takes a column beside its text. */
const LABEL_WIDTH = "36rem";

/** List width from which a row's aside takes a third column. */
const ASIDE_WIDTH = "52rem";

/** How {@link NowPage.Updated} writes its day when the caller passes no `format`. */
const DEFAULT_DATE_FORMAT: Intl.DateTimeFormatOptions = { dateStyle: "long" };

/** The rule between rows of a `list`. */
const RULE = "1px solid var(--ui-now-page-rule-color, var(--ui-neutral-border))";

/**
 * Prop types for {@link NowPage} and its compound parts.
 */
export namespace NowPage {
	/** What the page shares with its rows. */
	export interface Context {
		variant: Variant;
	}

	/** `list` rules its rows with the label in a margin column; `note` sets them on a pinned note. */
	export type Variant = "list" | "note";

	/**
	 * The custom properties the page reads, set on it through `mix` or `style`; each falls back
	 * to the default look.
	 */
	export interface CustomProperties {
		/** The rule between `list` rows and above the first. */
		"--ui-now-page-rule-color"?: string;
		/** The width of the label's column in a wide `list`. */
		"--ui-now-page-label-width"?: string;
		/** The width of the aside's column in a wide `list`. */
		"--ui-now-page-aside-width"?: string;
		/** The label's colour. */
		"--ui-now-page-label-fg"?: string;
		/** The label's typeface. */
		"--ui-now-page-label-font-family"?: string;
		/** The label's size. */
		"--ui-now-page-label-font-size"?: string;
		/** The label's weight. */
		"--ui-now-page-label-font-weight"?: string;
		/** The label's letter spacing. */
		"--ui-now-page-label-letter-spacing"?: string;
		/** The label's text transform; `uppercase` by default. */
		"--ui-now-page-label-text-transform"?: string;
		/** The text's typeface. */
		"--ui-now-page-text-font-family"?: string;
		/** The text's size. */
		"--ui-now-page-text-font-size"?: string;
		/** A `note`'s paper; a warm tint of the page in either scheme. */
		"--ui-now-page-note-bg"?: string;
		/** The colour of a `note`'s ruled lines. */
		"--ui-now-page-note-line-color"?: string;
		/** The colour of the pin a `note` hangs from. */
		"--ui-now-page-pin-color"?: string;
		/** How far a `note` leans; `-0.4deg` by default. */
		"--ui-now-page-note-tilt"?: string;
	}

	/** Every native `<dl>` attribute, plus how the rows are set. */
	export interface Props extends TagProps<"dl"> {
		/** @default "list" */
		variant?: Variant;
	}

	/** Every native `<div>` attribute; holds a label, its text and an optional aside. */
	export interface RowProps extends TagProps<"div"> {}

	/** Every native `<dt>` attribute. */
	export interface LabelProps extends TagProps<"dt"> {}

	/** Every native `<dd>` attribute. */
	export interface TextProps extends TagProps<"dd"> {}

	/** Every native `<dd>` attribute. */
	export interface AsideProps extends TagProps<"dd"> {}

	/** Every native `<div>` attribute, plus the day the page was rewritten. */
	export interface UpdatedProps extends TagProps<"div"> {
		/** The day, `YYYY-MM-DD`, read as a calendar date in UTC. */
		date: string;
		/** @default "en-US" */
		locale?: string;
		/** @default { dateStyle: "long" } */
		format?: Intl.DateTimeFormatOptions;
		/** The words before the date, such as "Rewritten"; the `<dt>` of the pair. */
		children: RemixNode;
	}
}

/**
 * Renders the page as a `<dl>` and a size container. A `list` rules its
 * {@link NowPage.Row}s and moves each label into a column from 36rem and each aside into a
 * third from 52rem; a `note` sets the rows on ruled paper hung from a pin, a little askew.
 *
 * @param handle Runtime handle carrying the host `<dl>`'s props.
 * @returns The render function producing the page.
 * @example
 * <NowPage>
 * 	<NowPage.Updated date="2026-11-24">Rewritten</NowPage.Updated>
 * 	<NowPage.Row>
 * 		<NowPage.Label>Writing</NowPage.Label>
 * 		<NowPage.Text>Chapter Seven, due on 11 December.</NowPage.Text>
 * 		<NowPage.Aside><a href="/library/weir">The Weir →</a></NowPage.Aside>
 * 	</NowPage.Row>
 * </NowPage>
 * @example <NowPage variant="note">…</NowPage>
 */
export function NowPage(handle: Handle<NowPage.Props, NowPage.Context>) {
	return () => {
		let { mix, variant = "list", ...rest } = handle.props;
		handle.context.set({ variant });
		return (
			<dl
				data-slot="now-page"
				{...rest}
				data-variant={variant}
				mix={mergeMix(
					[
						container(CONTAINER_NAME),
						raw({ boxSizing: "border-box", inlineSize: "100%" }),
						raw({
							margin: 0,
							display: "grid",
							"&[data-variant='list']": { borderBlockStart: RULE },
							"&[data-variant='note']": {
								position: "relative",
								gap: "1.5rem",
								padding: "clamp(2rem, 6%, 3rem) clamp(1.25rem, 6%, 3rem)",
								backgroundColor:
									"var(--ui-now-page-note-bg, color-mix(in oklch, var(--ui-color-warning-400, oklch(0.75 0.12 80)) 14%, var(--ui-bg, Canvas)))",
								backgroundImage:
									"repeating-linear-gradient(to bottom, transparent 0 1.95rem, var(--ui-now-page-note-line-color, color-mix(in oklch, var(--ui-color-brand-500, oklch(0.64 0.15 275)) 18%, transparent)) 1.95rem calc(1.95rem + 1px))",
								backgroundPosition: "0 2.6rem",
								rotate: "var(--ui-now-page-note-tilt, -0.4deg)",
								boxShadow: "0 18px 30px -20px color-mix(in oklch, black 60%, transparent)",
							},
							"&[data-variant='note']::before": {
								content: '""',
								position: "absolute",
								insetBlockStart: "-0.6rem",
								insetInlineStart: "50%",
								inlineSize: "1.1rem",
								blockSize: "1.1rem",
								marginInlineStart: "-0.55rem",
								borderRadius: "50%",
								backgroundColor:
									"var(--ui-now-page-pin-color, var(--ui-color-danger-500, oklch(0.64 0.19 27)))",
								boxShadow: "0 2px 3px color-mix(in oklch, black 40%, transparent)",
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
 * One thing the page owner is doing: a {@link NowPage.Label}, its {@link NowPage.Text} and an
 * optional {@link NowPage.Aside}. In a wide `list` they sit in columns on one baseline; in a
 * `note`, or a narrow list, the label sits over the text.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the row.
 * @example
 * <NowPage.Row>
 * 	<NowPage.Label>Reading</NowPage.Label>
 * 	<NowPage.Text>The Weather in the House, a chapter at bedtime.</NowPage.Text>
 * </NowPage.Row>
 */
NowPage.Row = function NowPageRow(handle: Handle<NowPage.RowProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let page = handle.context.get(NowPage) as NowPage.Context | undefined;
		return (
			<div
				data-slot="now-page-row"
				{...rest}
				data-variant={page?.variant ?? "list"}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gap: "0.375rem 2rem",
							alignItems: "baseline",
							"&[data-variant='list']": { paddingBlock: "1.375rem", borderBlockEnd: RULE },
							[`@container ${CONTAINER_NAME} (min-width: ${LABEL_WIDTH})`]: {
								"&[data-variant='list']": {
									gridTemplateColumns: "var(--ui-now-page-label-width, 9rem) minmax(0, 1fr)",
								},
							},
							[`@container ${CONTAINER_NAME} (min-width: ${ASIDE_WIDTH})`]: {
								"&[data-variant='list']:has(> [data-slot='now-page-aside'])": {
									gridTemplateColumns:
										"var(--ui-now-page-label-width, 9rem) minmax(0, 1fr) var(--ui-now-page-aside-width, 11rem)",
								},
							},
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * What the row is about, such as "Writing", as a `<dt>` in small capitals.
 *
 * @param handle Runtime handle carrying the host `<dt>`'s props.
 * @returns The render function producing the label.
 * @example <NowPage.Label>Writing</NowPage.Label>
 */
NowPage.Label = function NowPageLabel(handle: Handle<NowPage.LabelProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<dt
				data-slot="now-page-label"
				{...rest}
				mix={mergeMix(
					[
						raw({
							fontFamily: "var(--ui-now-page-label-font-family, inherit)",
							fontSize: "var(--ui-now-page-label-font-size, 0.8125rem)",
							fontWeight: "var(--ui-now-page-label-font-weight, 600)",
							letterSpacing: "var(--ui-now-page-label-letter-spacing, 0.08em)",
							textTransform: "var(--ui-now-page-label-text-transform, uppercase)",
							lineHeight: 1.3,
							color: "var(--ui-now-page-label-fg, var(--ui-brand-fg))",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The line itself as a `<dd>`, set larger for reading; it can hold a sentence or a short list.
 *
 * @param handle Runtime handle carrying the host `<dd>`'s props.
 * @returns The render function producing the text.
 * @example <NowPage.Text>Plain Bob Major on the tower's eight bells.</NowPage.Text>
 */
NowPage.Text = function NowPageText(handle: Handle<NowPage.TextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<dd
				data-slot="now-page-text"
				{...rest}
				mix={mergeMix(
					[
						raw({
							margin: 0,
							minInlineSize: 0,
							fontFamily: "var(--ui-now-page-text-font-family, inherit)",
							fontSize: "var(--ui-now-page-text-font-size, 1.125rem)",
							lineHeight: 1.6,
							textWrap: "pretty",
							"& > :is(ul, ol)": { margin: 0, paddingInlineStart: "1.1rem" },
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Where the line leads, such as a link into the collection it comes from, as a `<dd>` in
 * small muted text; a wide `list` gives it a column of its own at the row's end.
 *
 * @param handle Runtime handle carrying the host `<dd>`'s props.
 * @returns The render function producing the aside.
 * @example <NowPage.Aside><a href="/records/miradouro">No. 0412 →</a></NowPage.Aside>
 */
NowPage.Aside = function NowPageAside(handle: Handle<NowPage.AsideProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<dd
				data-slot="now-page-aside"
				{...rest}
				mix={mergeMix(
					[
						raw({
							margin: 0,
							fontSize: "0.8125rem",
							color: "var(--ui-neutral-fg-muted)",
							"& a": {
								color: "inherit",
								textDecorationLine: "underline",
								textUnderlineOffset: "0.2em",
							},
							"& a:hover": { color: "var(--ui-brand-fg)" },
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The day the page was last rewritten, as a pair of its own: the children as the `<dt>` and the
 * day as a `<time>` in the `<dd>`, on one muted line. Write it first or last.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the line.
 * @example <NowPage.Updated date="2026-11-24">Rewritten</NowPage.Updated>
 */
NowPage.Updated = function NowPageUpdated(handle: Handle<NowPage.UpdatedProps>) {
	return () => {
		let {
			children,
			date,
			format = DEFAULT_DATE_FORMAT,
			locale = "en-US",
			mix,
			...rest
		} = handle.props;
		let page = handle.context.get(NowPage) as NowPage.Context | undefined;
		return (
			<div
				data-slot="now-page-updated"
				{...rest}
				data-variant={page?.variant ?? "list"}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							flexWrap: "wrap",
							gap: "0.35em",
							paddingBlock: "0.75rem",
							fontSize: "0.875rem",
							color: "var(--ui-neutral-fg-muted)",
							"& > dd": { margin: 0 },
							"&[data-variant='note']": { paddingBlock: "0", fontStyle: "italic" },
						}),
					],
					mix,
				)}
			>
				<dt>{children}</dt>
				<dd>
					<time datetime={date}>
						{new Intl.DateTimeFormat(locale, { ...format, timeZone: "UTC" }).format(
							new Date(`${date}T00:00:00Z`),
						)}
					</time>
				</dd>
			</div>
		);
	};
};
