/**
 * A serial's contents as a printed book sets them, built from parts: entries grouped under
 * their parts in reading order, or one list in order of publication, with a switch between
 * the two. Entries can be set aside (an interlude), still to come, marked or current.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { listStyle, mergeMix, raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { focusVisible, hover } from "@sdxc/u/state";

import type { HeadingLevel } from "../components/heading-scope.js";

import { readAmbientLevel, TAG_BY_LEVEL } from "../components/heading-scope.js";

/** Heading level for a part's title where no `HeadingScope` sets one: under a "Contents" h2. */
const DEFAULT_LEVEL: HeadingLevel = 3;

/** The order the contents list in when none is given: the order the story is read in. */
const DEFAULT_ORDER: SerialContents.Order = "reading";

/** Selects an entry's label among its parts. */
const LABEL = "[data-serial-contents-part='label']";

/** Selects an entry's title among its parts. */
const TITLE = "[data-serial-contents-part='title']";

/** Selects an entry's meta among its parts. */
const META = "[data-serial-contents-part='meta']";

/** Selects an entry's note among its parts. */
const NOTE = "[data-serial-contents-part='note']";

/** Labels read as a book's small capitals, a little spaced, unless a property replaces them. */
const SMALL_CAPS = {
	fontVariantCaps: "var(--ui-serial-contents-caps, all-small-caps)",
	letterSpacing: "0.06em",
} as const;

/**
 * Prop types for {@link SerialContents} and its compound parts.
 */
export namespace SerialContents {
	/** The two honest orders of a serial: as it is read, and as its instalments came out. */
	export type Order = "reading" | "published";

	/** How an entry stands among the others. */
	export type Tone = "default" | "aside" | "forthcoming";

	/** What the contents share with their parts. */
	export interface Context {
		order: Order;
	}

	/** What a section shares with its part's heading. */
	export interface SectionContext {
		headingId: string;
	}

	/** What an entry shares with its title. */
	export interface EntryContext {
		current: boolean;
	}

	/** What the switch shares with its links. */
	export interface OrderSwitchContext {
		order: Order;
	}

	/**
	 * The custom properties the contents read, set on the root through `mix` or `style`; each
	 * falls back to the default look.
	 */
	export interface CustomProperties {
		/** The hairline over and between entries. */
		"--ui-serial-contents-rule-color"?: string;
		/** The `font-variant-caps` labels are set in; `all-small-caps` by default. */
		"--ui-serial-contents-caps"?: string;
		/** A part label's colour, such as "Part One". */
		"--ui-serial-contents-part-label-fg"?: string;
		/** A part title's typeface. */
		"--ui-serial-contents-part-title-font-family"?: string;
		/** A part title's size. */
		"--ui-serial-contents-part-title-font-size"?: string;
		/** An entry label's colour, such as "Chapter One". */
		"--ui-serial-contents-label-fg"?: string;
		/** An entry title's typeface. */
		"--ui-serial-contents-title-font-family"?: string;
		/** An entry title's size. */
		"--ui-serial-contents-title-font-size"?: string;
		/** The meta's colour, at the line's end. */
		"--ui-serial-contents-meta-fg"?: string;
		/** A note's colour, under the entry. */
		"--ui-serial-contents-note-fg"?: string;
		/** The bar beside a marked entry, such as the reader's bookmark. */
		"--ui-serial-contents-mark-color"?: string;
		/** How far an aside entry is set in; 1.25rem by default. */
		"--ui-serial-contents-aside-indent"?: string;
		/** A forthcoming entry's opacity; 0.72 by default. */
		"--ui-serial-contents-forthcoming-opacity"?: string;
	}

	/** Every native `<div>` attribute, plus the entries and how to draw and order them. */
	export interface Props<T, P = never> extends Omit<TagProps<"div">, "children"> {
		/** Every entry, in reading order. */
		items: readonly T[];
		/** Draws one entry from {@link SerialContents.Entry} and its parts. */
		children: (item: T, index: number) => RemixNode;
		/**
		 * `reading` keeps `items` as given, grouped into parts; `published` sorts them by
		 * `publishedOf` into one list, since publication crosses parts.
		 *
		 * @default "reading"
		 */
		order?: Order;
		/**
		 * When an entry came out, as a sortable string such as `YYYY-MM-DD`; an entry without one
		 * has not come out yet and lists last. Required for `order="published"` to sort.
		 */
		publishedOf?: (item: T) => string | undefined;
		/** The part an entry belongs to; consecutive entries of the same part share a section. */
		partOf?: (item: T) => P;
		/** Draws a part's heading from {@link SerialContents.Part}, once per section. */
		renderPart?: (part: P, index: number) => RemixNode;
	}

	/** Every native heading attribute, plus its level. */
	export interface PartProps extends TagProps<"h3"> {
		/** Defaults to the ambient `HeadingScope`, or 3 without one. */
		level?: HeadingLevel;
	}

	/** Every native `<span>` attribute. */
	export interface PartLabelProps extends TagProps<"span"> {}

	/** Every native `<li>` attribute, plus how the entry stands. */
	export interface EntryProps extends TagProps<"li"> {
		/**
		 * `aside` sets the entry in and its title in italic, as an interlude read out of
		 * order; `forthcoming` quiets it, as a chapter still to come.
		 *
		 * @default "default"
		 */
		tone?: Tone;
		/** Draws a bar beside the entry, such as the reader's kept place; say so in its meta too. */
		marked?: boolean;
		/** The entry being read now, which its title announces as the current page. */
		current?: boolean;
	}

	/** Every native `<span>` attribute. */
	export interface LabelProps extends TagProps<"span"> {}

	/** Every native `<a>` attribute; without `href` the title is plain text. */
	export type TitleProps = TagProps<"a">;

	/** Every native `<span>` attribute. */
	export interface MetaProps extends TagProps<"span"> {}

	/** Every native `<p>` attribute. */
	export interface NoteProps extends TagProps<"p"> {}

	/** Every native `<nav>` attribute, plus the order the contents show now. */
	export interface OrderSwitchProps extends TagProps<"nav"> {
		/** @default "reading" */
		order?: Order;
	}

	/** Every native `<a>` attribute, plus the order the link shows. */
	export type OrderLinkProps = TagProps<"a"> & {
		value: Order;
		href: string;
	};
}

/**
 * Renders a serial's entries in the chosen order. In reading order, consecutive entries of one
 * `partOf` value share a `<section>` headed by `renderPart`; in published order they form one
 * list sorted by `publishedOf`, keeping reading order among ties and listing unpublished last.
 *
 * @param handle Runtime handle carrying the contents' props.
 * @returns The render function producing the contents.
 * @example
 * <SerialContents items={chapters} order="reading" partOf={(c) => c.part}
 * 	renderPart={(part) => <SerialContents.Part>{part.title}</SerialContents.Part>}>
 * 	{(c) => <SerialContents.Entry key={c.slug}><SerialContents.Title href={c.href}>{c.title}</SerialContents.Title></SerialContents.Entry>}
 * </SerialContents>
 */
export function SerialContents<T, P = never>(
	handle: Handle<SerialContents.Props<T, P>, SerialContents.Context>,
) {
	return () => {
		let { children, items, mix, order, partOf, publishedOf, renderPart, ...rest } = handle.props;
		let resolved = order ?? DEFAULT_ORDER;
		handle.context.set({ order: resolved });
		let sections = resolved === "published" ? publishedSections(items, publishedOf) : [];
		if (resolved === "reading") sections = readingSections(items, partOf);
		let offset = 0;
		return (
			<div
				data-slot="serial-contents"
				data-order={resolved}
				{...rest}
				mix={mergeMix([vstack({ gap: 8, align: "stretch" })], mix)}
			>
				{sections.map((section, index) => {
					let start = offset;
					offset += section.items.length;
					let entries = (
						<SerialContentsEntries>
							{section.items.map((item, at) => children(item, start + at))}
						</SerialContentsEntries>
					);
					if (!section.grouped || renderPart === undefined) return entries;
					return (
						<SerialContentsSection>
							{renderPart(section.part as P, index)}
							{entries}
						</SerialContentsSection>
					);
				})}
			</div>
		);
	};
}

/** A run of entries listed together, under one part heading or none. */
interface Section<T, P> {
	items: T[];
	part: P | undefined;
	grouped: boolean;
}

/** Splits reading-order entries where their part changes, or keeps one run without `partOf`. */
function readingSections<T, P>(items: readonly T[], partOf?: (item: T) => P): Section<T, P>[] {
	if (partOf === undefined) return [{ items: [...items], part: undefined, grouped: false }];
	let sections: Section<T, P>[] = [];
	for (let item of items) {
		let part = partOf(item);
		let last = sections.at(-1);
		if (last !== undefined && last.part === part) last.items.push(item);
		else sections.push({ items: [item], part, grouped: true });
	}
	return sections;
}

/** One run sorted by publication, reading order breaking ties and unpublished entries last. */
function publishedSections<T, P>(
	items: readonly T[],
	publishedOf?: (item: T) => string | undefined,
): Section<T, P>[] {
	if (publishedOf === undefined) return [{ items: [...items], part: undefined, grouped: false }];
	let sorted = items
		.map((item, index) => ({ item, index, date: publishedOf(item) }))
		.sort((a, b) => compareDates(a.date, b.date) || a.index - b.index)
		.map(({ item }) => item);
	return [{ items: sorted, part: undefined, grouped: false }];
}

/** Orders two publication dates, an absent one after every present one. */
function compareDates(a: string | undefined, b: string | undefined): number {
	if (a === b) return 0;
	if (a === undefined) return 1;
	if (b === undefined) return -1;
	return a < b ? -1 : 1;
}

/** The section around one part's heading and entries, named by that heading. */
function SerialContentsSection(
	handle: Handle<{ children: RemixNode }, SerialContents.SectionContext>,
) {
	return () => {
		let headingId = `${handle.id}-heading`;
		handle.context.set({ headingId });
		return (
			<section
				data-slot="serial-contents-section"
				aria-labelledby={headingId}
				mix={[vstack({ gap: 3, align: "stretch" })]}
			>
				{handle.props.children}
			</section>
		);
	};
}

/** The ruled list holding a run of entries. */
function SerialContentsEntries(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<ol
			data-slot="serial-contents-entries"
			mix={[
				m(0),
				p(0),
				listStyle(),
				raw({
					borderBlockStart:
						"1px solid var(--ui-serial-contents-rule-color, var(--ui-neutral-border))",
				}),
			]}
		>
			{handle.props.children}
		</ol>
	);
}

/**
 * A part's heading, at the ambient level, naming its section: an optional
 * {@link SerialContents.PartLabel} over the part's title.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the heading.
 * @example
 * <SerialContents.Part>
 * 	<SerialContents.PartLabel>Part One</SerialContents.PartLabel>
 * 	The Low Water
 * </SerialContents.Part>
 */
SerialContents.Part = function SerialContentsPart(handle: Handle<SerialContents.PartProps>) {
	return () => {
		let { level, mix, ...rest } = handle.props;
		let section = handle.context.get(SerialContentsSection) as
			| SerialContents.SectionContext
			| undefined;
		let Tag = TAG_BY_LEVEL[level ?? readAmbientLevel(handle) ?? DEFAULT_LEVEL];
		return (
			<Tag
				id={section?.headingId}
				data-slot="serial-contents-part"
				{...rest}
				mix={mergeMix(
					[
						m(0),
						raw({
							fontFamily: "var(--ui-serial-contents-part-title-font-family, inherit)",
							fontSize: "var(--ui-serial-contents-part-title-font-size, 1.375rem)",
							fontWeight: "400",
							lineHeight: "1.2",
							color: "var(--ui-neutral-fg-emphasis)",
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
 * The part's label in small capitals on its own line above the title, such as "Part One".
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the label.
 * @example <SerialContents.PartLabel>Part One</SerialContents.PartLabel>
 */
SerialContents.PartLabel = function SerialContentsPartLabel(
	handle: Handle<SerialContents.PartLabelProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="serial-contents-part-label"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "block",
							fontSize: "0.6875em",
							...SMALL_CAPS,
							color: "var(--ui-serial-contents-part-label-fg, var(--ui-brand-fg))",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One entry, laid out like a contents page: label over title on the left, meta at the line's
 * end, a note across the foot. A part left out takes no room; `tone`, `marked` and `current`
 * land as `data-tone`, `data-marked` and `data-current` for a caller's own rules.
 *
 * @param handle Runtime handle carrying the list item's props.
 * @returns The render function producing the entry.
 * @example
 * <SerialContents.Entry tone="aside">
 * 	<SerialContents.Label>Interlude</SerialContents.Label>
 * 	<SerialContents.Title href="/weir/interlude">The Ferryman’s Count</SerialContents.Title>
 * 	<SerialContents.Meta>30 Oct</SerialContents.Meta>
 * </SerialContents.Entry>
 */
SerialContents.Entry = function SerialContentsEntry(
	handle: Handle<SerialContents.EntryProps, SerialContents.EntryContext>,
) {
	return () => {
		let { current = false, marked = false, mix, tone = "default", ...rest } = handle.props;
		handle.context.set({ current });
		return (
			<li
				data-slot="serial-contents-entry"
				data-tone={tone}
				data-marked={marked ? "true" : undefined}
				data-current={current ? "true" : undefined}
				{...rest}
				mix={mergeMix(
					[
						raw({
							position: "relative",
							display: "grid",
							gridTemplateColumns: "minmax(0, 1fr) auto",
							columnGap: "1rem",
							alignItems: "end",
							paddingBlock: "0.875rem",
							borderBlockEnd:
								"1px solid var(--ui-serial-contents-rule-color, var(--ui-neutral-border))",
							[`& > :is(${LABEL}, ${TITLE})`]: { gridColumn: "1" },
							[`& > ${META}`]: { gridColumn: "2", gridRow: "1 / span 2", alignSelf: "end" },
							[`&:not(:has(> ${LABEL})) > ${META}`]: { gridRow: "1" },
							[`& > ${NOTE}`]: { gridColumn: "1 / -1" },
							"&[data-tone='aside']": {
								paddingInlineStart: "var(--ui-serial-contents-aside-indent, 1.25rem)",
							},
							[`&:is([data-tone='aside'], [data-tone='forthcoming']) > ${TITLE}`]: {
								fontStyle: "italic",
							},
							"&[data-tone='forthcoming']": {
								opacity: "var(--ui-serial-contents-forthcoming-opacity, 0.72)",
							},
							"&[data-marked]::before": {
								content: "''",
								position: "absolute",
								insetInlineStart: "-0.875rem",
								insetBlock: "0.875rem",
								inlineSize: "3px",
								backgroundColor: "var(--ui-serial-contents-mark-color, var(--ui-brand-bg-solid))",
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
 * The entry's label in small capitals above its title, such as "Chapter One".
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the label.
 * @example <SerialContents.Label>Chapter One</SerialContents.Label>
 */
SerialContents.Label = function SerialContentsLabel(handle: Handle<SerialContents.LabelProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="serial-contents-label"
				{...rest}
				data-serial-contents-part="label"
				mix={mergeMix(
					[
						raw({
							fontSize: "0.875rem",
							...SMALL_CAPS,
							color: "var(--ui-serial-contents-label-fg, var(--ui-neutral-fg-muted))",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The entry's title: a link that reads as text until hovered, or plain text without `href`,
 * such as a chapter still to come. It carries `aria-current="page"` on a `current` entry.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the title.
 * @example <SerialContents.Title href="/weir/1">The Low Water</SerialContents.Title>
 */
SerialContents.Title = function SerialContentsTitle(handle: Handle<SerialContents.TitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let entry = handle.context.get(SerialContents.Entry) as SerialContents.EntryContext | undefined;
		let look = [
			raw({
				fontFamily: "var(--ui-serial-contents-title-font-family, inherit)",
				fontSize: "var(--ui-serial-contents-title-font-size, 1.1875rem)",
				lineHeight: "1.3",
				color: "var(--ui-neutral-fg-emphasis)",
				textWrap: "pretty",
				minInlineSize: "0",
			}),
		];
		if (rest.href === undefined) {
			return (
				<span
					data-slot="serial-contents-title"
					{...(rest as TagProps<"span">)}
					data-serial-contents-part="title"
					mix={mergeMix(look, mix as TagProps<"span">["mix"])}
				/>
			);
		}
		return (
			<a
				aria-current={entry?.current ? "page" : undefined}
				data-slot="serial-contents-title"
				{...rest}
				data-serial-contents-part="title"
				mix={mergeMix(
					[
						...look,
						raw({ textDecoration: "none", textUnderlineOffset: "0.2em" }),
						hover(raw({ textDecoration: "underline" })),
						focusVisible(raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "2px" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * What sits at the line's end, such as a date and a reading time, in old-style figures.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the meta.
 * @example <SerialContents.Meta>12 Oct · 9 min</SerialContents.Meta>
 */
SerialContents.Meta = function SerialContentsMeta(handle: Handle<SerialContents.MetaProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="serial-contents-meta"
				{...rest}
				data-serial-contents-part="meta"
				mix={mergeMix(
					[
						raw({
							fontSize: "0.9375rem",
							color: "var(--ui-serial-contents-meta-fg, var(--ui-neutral-fg-muted))",
							fontVariantNumeric: "oldstyle-nums tabular-nums",
							whiteSpace: "nowrap",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A sentence under the entry, such as why an interlude sits where it does.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the note.
 * @example <SerialContents.Note>Out of order on purpose: it reads between Two and Three.</SerialContents.Note>
 */
SerialContents.Note = function SerialContentsNote(handle: Handle<SerialContents.NoteProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="serial-contents-note"
				{...rest}
				data-serial-contents-part="note"
				mix={mergeMix(
					[
						raw({
							margin: "0.5rem 0 0",
							fontSize: "0.9375rem",
							fontStyle: "italic",
							color: "var(--ui-serial-contents-note-fg, var(--ui-neutral-fg-muted))",
							maxInlineSize: "40rem",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The switch between the two orders, a `<nav>` of {@link SerialContents.OrderLink}s, the one
 * for `order` marked as the current page. Name it with `aria-label`.
 *
 * @param handle Runtime handle carrying the navigation's props.
 * @returns The render function producing the switch.
 * @example
 * <SerialContents.OrderSwitch order="published" aria-label="Order of the contents">
 * 	<SerialContents.OrderLink value="reading" href="/weir">Reading order</SerialContents.OrderLink>
 * 	<SerialContents.OrderLink value="published" href="/weir?order=published">Order of publication</SerialContents.OrderLink>
 * </SerialContents.OrderSwitch>
 */
SerialContents.OrderSwitch = function SerialContentsOrderSwitch(
	handle: Handle<SerialContents.OrderSwitchProps, SerialContents.OrderSwitchContext>,
) {
	return () => {
		let { children, order, ...rest } = handle.props;
		handle.context.set({ order: order ?? DEFAULT_ORDER });
		return (
			<nav data-slot="serial-contents-order-switch" {...rest}>
				<ul
					mix={[
						m(0),
						p(0),
						listStyle(),
						raw({ display: "flex", flexWrap: "wrap", gap: "0.25rem 1.5rem" }),
					]}
				>
					{children}
				</ul>
			</nav>
		);
	};
};

/**
 * One order in the switch, underlined in the brand colour while it is the order shown.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the list item and its link.
 * @example <SerialContents.OrderLink value="reading" href="/weir">Reading order</SerialContents.OrderLink>
 */
SerialContents.OrderLink = function SerialContentsOrderLink(
	handle: Handle<SerialContents.OrderLinkProps>,
) {
	return () => {
		let { mix, value, ...rest } = handle.props;
		let host = handle.context.get(SerialContents.OrderSwitch) as
			| SerialContents.OrderSwitchContext
			| undefined;
		let current = (host?.order ?? DEFAULT_ORDER) === value;
		return (
			<li>
				<a
					aria-current={current ? "page" : undefined}
					data-slot="serial-contents-order-link"
					{...rest}
					mix={mergeMix(
						[
							raw({
								fontSize: "1.0625rem",
								...SMALL_CAPS,
								color: "var(--ui-neutral-fg-muted)",
								textDecoration: "none",
								textUnderlineOffset: "0.4em",
								"&[aria-current='page']": {
									color: "var(--ui-neutral-fg-emphasis)",
									textDecoration: "underline",
									textDecorationColor:
										"var(--ui-serial-contents-mark-color, var(--ui-brand-bg-solid))",
									textDecorationThickness: "2px",
								},
							}),
							hover(raw({ color: "var(--ui-neutral-fg-emphasis)" })),
							focusVisible(
								raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "2px" }),
							),
						],
						mix,
					)}
				/>
			</li>
		);
	};
};
