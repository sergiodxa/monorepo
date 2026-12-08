/**
 * Every post on one page, one dense line each, built from parts: groups under headings such as
 * years, entries with a day, kind and title, and an optional jump list to each group. The
 * caller writes the parts it needs in the order it wants, so a long archive fits in a few screens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { fg } from "@sdxc/u/color";
import { listStyle, mergeMix, raw } from "@sdxc/u/general";
import { container, hstack, vstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { m, p } from "@sdxc/u/size";
import { focusVisible, hover } from "@sdxc/u/state";
import { leading, tabularNums, text, tracking, weight } from "@sdxc/u/typography";

import type { HeadingLevel } from "../components/heading-scope.js";

import { readAmbientLevel, TAG_BY_LEVEL } from "../components/heading-scope.js";

/** Container the list names, so an entry's columns follow the list's width, not the page's. */
const CONTAINER_NAME = "ui-archive-list";

/** List width from which an entry's kind moves into its own column before the title. */
const KIND_COLUMN_WIDTH = "32rem";

/** The day's column, first on every entry's line. */
const DAY_COLUMN = "var(--ui-archive-list-day-width, 4.5rem)";

/** Heading level for group titles where no `HeadingScope` sets one: sections under a page's h1. */
const DEFAULT_LEVEL: HeadingLevel = 2;

/** How {@link ArchiveList.Day} writes its day: short month and day, as a dense index reads. */
const DAY_FORMAT: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", timeZone: "UTC" };

/** Selects an entry's day among its line's parts, by the marker the kit owns. */
const DAY = "[data-archive-list-part='day']";

/** Selects an entry's kind among its line's parts. */
const KIND = "[data-archive-list-part='kind']";

/** Selects the title, or the line holding it, among an entry's parts. */
const TITLE = ":is([data-archive-list-part='title'], [data-archive-list-part='main'])";

/** Selects an extra placed directly in an entry, which takes a column at the line's end. */
const EXTRA = "[data-archive-list-part='extra']";

/**
 * Prop types for {@link ArchiveList} and its compound parts.
 */
export namespace ArchiveList {
	/** What the archive shares with its parts. */
	export interface Context {
		locale: string;
	}

	/** What a group shares with its heading. */
	export interface GroupContext {
		headingId: string;
	}

	/**
	 * The custom properties the archive reads, set on it through `mix` or `style`; each falls
	 * back to the default look.
	 */
	export interface CustomProperties {
		/** The day's text colour. */
		"--ui-archive-list-day-fg"?: string;
		/** The day's typeface. */
		"--ui-archive-list-day-font-family"?: string;
		/** The width of the day's column; 4.5rem by default. */
		"--ui-archive-list-day-width"?: string;
		/** The kind's text colour. */
		"--ui-archive-list-kind-fg"?: string;
		/** The kind's typeface. */
		"--ui-archive-list-kind-font-family"?: string;
		/** The kind's size. */
		"--ui-archive-list-kind-font-size"?: string;
		/** The kind's letter spacing. */
		"--ui-archive-list-kind-letter-spacing"?: string;
		/** The title's typeface. */
		"--ui-archive-list-title-font-family"?: string;
		/** The title's size; the surrounding text's by default. */
		"--ui-archive-list-title-font-size"?: string;
		/** A group heading's typeface. */
		"--ui-archive-list-heading-font-family"?: string;
		/** A group heading's size. */
		"--ui-archive-list-heading-font-size"?: string;
		/** A group heading's weight. */
		"--ui-archive-list-heading-font-weight"?: string;
		/** A group heading's text colour. */
		"--ui-archive-list-heading-fg"?: string;
		/** A group heading's text transform, such as `uppercase`. */
		"--ui-archive-list-heading-text-transform"?: string;
		/** A group heading's letter spacing. */
		"--ui-archive-list-heading-letter-spacing"?: string;
		/** The colour of the rule under a group heading; `transparent` hides it. */
		"--ui-archive-list-heading-border-color"?: string;
		/** The colour of the rule under each entry. */
		"--ui-archive-list-rule-color"?: string;
		/** The style of the rule under each entry, such as `dashed`; `none` drops it. */
		"--ui-archive-list-rule-style"?: string;
		/** How far a jumped-to group heading clears the viewport's top, past a sticky header. */
		"--ui-archive-list-scroll-margin"?: string;
	}

	/** Every native `<div>` attribute, plus the locale its days are written in. */
	export interface Props extends TagProps<"div"> {
		/**
		 * Locale the days are written in, read as calendar dates in UTC.
		 *
		 * @default "en-US"
		 */
		locale?: string;
	}

	/** Every native `<nav>` attribute; `aria-label` names the landmark, "Jump to" by default. */
	export interface JumpProps extends TagProps<"nav"> {}

	/** Every native `<a>` attribute, with the group's heading, such as `#2026`, as `href`. */
	export type JumpLinkProps = TagProps<"a"> & { href: string };

	/** Every native `<section>` attribute, with `id` naming the group's heading. */
	export interface GroupProps extends TagProps<"section"> {
		/** The heading's id, which jump links and outside links target, such as `2026-11`. */
		id?: string;
	}

	/** Every native heading attribute, plus its level. */
	export interface HeadingProps extends TagProps<"h2"> {
		/** Defaults to the ambient `HeadingScope`, or 2 without one. */
		level?: HeadingLevel;
	}

	/** Every native `<span>` attribute. */
	export interface CountProps extends TagProps<"span"> {}

	/** Every native `<ol>` attribute. */
	export interface EntriesProps extends TagProps<"ol"> {}

	/** Every native `<li>` attribute. */
	export interface EntryProps extends TagProps<"li"> {}

	/** Every native `<time>` attribute, plus the day it states. */
	export interface DayProps extends Omit<TagProps<"time">, "datetime"> {
		/** The day it went out, as `YYYY-MM-DD`, read as a calendar date in UTC. */
		date: string;
		/** Replaces the formatted day as the visible text; `datetime` still carries `date`. */
		children?: RemixNode;
	}

	/** Every native `<span>` attribute. */
	export interface KindProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute. */
	export interface MainProps extends TagProps<"span"> {}

	/** Every native `<a>` attribute, with the post's address. */
	export type TitleProps = TagProps<"a"> & { href: string };

	/** Every native `<span>` attribute. */
	export interface ExtraProps extends TagProps<"span"> {}
}

/**
 * Renders the archive as a column of its parts, a size container so each entry's columns
 * follow the list's own width, sharing `locale` with every {@link ArchiveList.Day}.
 * Restyle the lines through {@link ArchiveList.CustomProperties}.
 *
 * @param handle Runtime handle carrying the archive's props.
 * @returns The render function producing the archive.
 * @example
 * <ArchiveList>
 * 	<ArchiveList.Group id="2026">
 * 		<ArchiveList.Heading>2026 <ArchiveList.Count>1 post</ArchiveList.Count></ArchiveList.Heading>
 * 		<ArchiveList.Entries>
 * 			<ArchiveList.Entry>
 * 				<ArchiveList.Day date="2026-11-02" />
 * 				<ArchiveList.Kind>Note</ArchiveList.Kind>
 * 				<ArchiveList.Title href="/hello">Hello</ArchiveList.Title>
 * 			</ArchiveList.Entry>
 * 		</ArchiveList.Entries>
 * 	</ArchiveList.Group>
 * </ArchiveList>
 */
export function ArchiveList(handle: Handle<ArchiveList.Props, ArchiveList.Context>) {
	return () => {
		let { locale = "en-US", mix, ...rest } = handle.props;
		handle.context.set({ locale });
		return (
			<div
				data-slot="archive-list"
				{...rest}
				mix={mergeMix([container(CONTAINER_NAME, "inline-size"), vstack({ gap: 8 })], mix)}
			/>
		);
	};
}

/**
 * A row of links to each group, for an archive long enough that a reader skips ahead.
 *
 * @param handle Runtime handle carrying the navigation's props.
 * @returns The render function producing the jump list.
 * @example
 * <ArchiveList.Jump>
 * 	<ArchiveList.JumpLink href="#2026">2026</ArchiveList.JumpLink>
 * </ArchiveList.Jump>
 */
ArchiveList.Jump = function ArchiveListJump(handle: Handle<ArchiveList.JumpProps>) {
	return () => {
		let { children, ...rest } = handle.props;
		return (
			<nav data-slot="archive-list-jump" aria-label="Jump to" {...rest}>
				<ul
					mix={[
						m(0),
						p(0),
						listStyle(),
						hstack({ gap: 4, align: "baseline" }),
						raw({ flexWrap: "wrap", rowGap: "0.25rem" }),
					]}
				>
					{children}
				</ul>
			</nav>
		);
	};
};

/**
 * One group's link in the jump list, quiet until hovered.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the list item and its link.
 * @example <ArchiveList.JumpLink href="#2026">2026</ArchiveList.JumpLink>
 */
ArchiveList.JumpLink = function ArchiveListJumpLink(handle: Handle<ArchiveList.JumpLinkProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<li>
				<a
					data-slot="archive-list-jump-link"
					{...rest}
					mix={mergeMix([text("sm"), tabularNums(), quietLink("neutral.muted")], mix)}
				/>
			</li>
		);
	};
};

/**
 * A run of entries under one heading, such as a year or a month, named by that heading; its
 * `id` lands on the heading, so a jump link scrolls to the heading itself.
 *
 * @param handle Runtime handle carrying the section's props.
 * @returns The render function producing the section.
 * @example <ArchiveList.Group id="2026">…</ArchiveList.Group>
 */
ArchiveList.Group = function ArchiveListGroup(
	handle: Handle<ArchiveList.GroupProps, ArchiveList.GroupContext>,
) {
	return () => {
		let { id, mix, ...rest } = handle.props;
		let headingId = id ?? `${handle.id}-heading`;
		handle.context.set({ headingId });
		return (
			<section
				data-slot="archive-list-group"
				aria-labelledby={headingId}
				{...rest}
				mix={mergeMix([vstack({ gap: 2, align: "stretch" })], mix)}
			/>
		);
	};
};

/**
 * The group's heading, carrying the group's id; it sits under a rule and clears a sticky
 * header by `--ui-archive-list-scroll-margin` when jumped to.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the heading.
 * @example <ArchiveList.Heading>2026 <ArchiveList.Count>12 posts</ArchiveList.Count></ArchiveList.Heading>
 */
ArchiveList.Heading = function ArchiveListHeading(handle: Handle<ArchiveList.HeadingProps>) {
	return () => {
		let { level, mix, ...rest } = handle.props;
		let group = readGroup(handle);
		let Tag = TAG_BY_LEVEL[level ?? readAmbientLevel(handle) ?? DEFAULT_LEVEL];
		return (
			<Tag
				id={group?.headingId}
				data-slot="archive-list-heading"
				{...rest}
				mix={mergeMix(
					[
						m(0),
						hstack({ gap: 3, align: "baseline" }),
						raw({
							fontFamily: "var(--ui-archive-list-heading-font-family, inherit)",
							fontSize: "var(--ui-archive-list-heading-font-size, var(--ui-text-xl, 1.25rem))",
							lineHeight: "var(--ui-leading-xl, 1.4)",
							fontWeight: "var(--ui-archive-list-heading-font-weight, 700)",
							letterSpacing:
								"var(--ui-archive-list-heading-letter-spacing, var(--ui-tracking-tight, -0.025em))",
							textTransform: "var(--ui-archive-list-heading-text-transform, none)",
							color: "var(--ui-archive-list-heading-fg, var(--ui-neutral-fg-emphasis))",
							paddingBlockEnd: "0.5rem",
							borderBlockEnd:
								"1px solid var(--ui-archive-list-heading-border-color, var(--ui-neutral-border-strong))",
							scrollMarginBlockStart: "var(--ui-archive-list-scroll-margin, 1rem)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A group's count beside its heading's label, quieter and in the body weight.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the count.
 * @example <ArchiveList.Count>12 posts</ArchiveList.Count>
 */
ArchiveList.Count = function ArchiveListCount(handle: Handle<ArchiveList.CountProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="archive-list-count"
				{...rest}
				mix={mergeMix([text("sm"), weight("normal"), tracking("normal"), fg("neutral.muted")], mix)}
			/>
		);
	};
};

/**
 * The ordered list holding a group's entries.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list.
 * @example <ArchiveList.Entries>{entries}</ArchiveList.Entries>
 */
ArchiveList.Entries = function ArchiveListEntries(handle: Handle<ArchiveList.EntriesProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ol
				data-slot="archive-list-entries"
				{...rest}
				mix={mergeMix([m(0), p(0), listStyle()], mix)}
			/>
		);
	};
};

/**
 * One post's line: a grid with the day first, then the title, with the kind under the title
 * until the list is 32rem wide and in its own column before the title from then on. An
 * {@link ArchiveList.Extra} placed directly in the entry takes a column at the line's end; a
 * part left out takes no column, so give an entry an empty `Kind` to align it with kinded ones.
 *
 * @param handle Runtime handle carrying the list item's props.
 * @returns The render function producing the entry.
 * @example
 * <ArchiveList.Entry>
 * 	<ArchiveList.Day date="2026-11-02" />
 * 	<ArchiveList.Title href="/hello">Hello</ArchiveList.Title>
 * </ArchiveList.Entry>
 */
ArchiveList.Entry = function ArchiveListEntry(handle: Handle<ArchiveList.EntryProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<li
				data-slot="archive-list-entry"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							columnGap: "1rem",
							rowGap: "0.125rem",
							alignItems: "baseline",
							paddingBlock: "0.5rem",
							borderBlockEnd:
								"1px var(--ui-archive-list-rule-style, solid) var(--ui-archive-list-rule-color, var(--ui-neutral-border))",
						}),
						raw(entryColumns(false)),
						at(KIND_COLUMN_WIDTH, CONTAINER_NAME, raw(entryColumns(true))),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The day the post went out as a `<time>`, written in the archive's locale as a short month
 * and day, read in UTC.
 *
 * @param handle Runtime handle carrying the `<time>`'s props.
 * @returns The render function producing the day.
 * @example <ArchiveList.Day date="2026-11-02" />
 */
ArchiveList.Day = function ArchiveListDay(handle: Handle<ArchiveList.DayProps>) {
	return () => {
		let { children, date, mix, ...rest } = handle.props;
		let archive = handle.context.get(ArchiveList) as ArchiveList.Context | undefined;
		return (
			<time
				data-slot="archive-list-day"
				{...rest}
				data-archive-list-part="day"
				datetime={date}
				mix={mergeMix(
					[
						text("sm"),
						tabularNums(),
						raw({
							color: "var(--ui-archive-list-day-fg, var(--ui-neutral-fg-muted))",
							fontFamily: "var(--ui-archive-list-day-font-family, inherit)",
						}),
					],
					mix,
				)}
			>
				{children ??
					new Intl.DateTimeFormat(archive?.locale ?? "en-US", DAY_FORMAT).format(
						new Date(`${date}T00:00:00Z`),
					)}
			</time>
		);
	};
};

/**
 * The post's kind as a small upper-case label, under the title on a narrow list and in a
 * 6rem column before it from 32rem.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the kind.
 * @example <ArchiveList.Kind>Note</ArchiveList.Kind>
 */
ArchiveList.Kind = function ArchiveListKind(handle: Handle<ArchiveList.KindProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="archive-list-kind"
				{...rest}
				data-archive-list-part="kind"
				mix={mergeMix(
					[
						weight("semibold"),
						raw({
							fontSize: "var(--ui-archive-list-kind-font-size, var(--ui-text-xs, 0.75rem))",
							lineHeight: "var(--ui-leading-xs, calc(1 / 0.75))",
							letterSpacing:
								"var(--ui-archive-list-kind-letter-spacing, var(--ui-tracking-wide, 0.025em))",
							color: "var(--ui-archive-list-kind-fg, var(--ui-neutral-fg-muted))",
							fontFamily: "var(--ui-archive-list-kind-font-family, inherit)",
							textTransform: "uppercase",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The title's line, for setting marks or badges beside the title: its children wrap as one
 * run in the title's column, in the order written.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the line.
 * @example
 * <ArchiveList.Main>
 * 	<ArchiveList.Title href="/hello">Hello</ArchiveList.Title>
 * 	<ArchiveList.Extra><Badge>Updated</Badge></ArchiveList.Extra>
 * </ArchiveList.Main>
 */
ArchiveList.Main = function ArchiveListMain(handle: Handle<ArchiveList.MainProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="archive-list-main"
				{...rest}
				data-archive-list-part="main"
				mix={mergeMix(
					[
						raw({
							display: "flex",
							flexWrap: "wrap",
							alignItems: "baseline",
							columnGap: "0.5rem",
							rowGap: "0.125rem",
							minInlineSize: 0,
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The post's title as a link that reads as text until hovered, in the title's column.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the title.
 * @example <ArchiveList.Title href="/hello">Hello</ArchiveList.Title>
 */
ArchiveList.Title = function ArchiveListTitle(handle: Handle<ArchiveList.TitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<a
				data-slot="archive-list-title"
				{...rest}
				data-archive-list-part="title"
				mix={mergeMix(
					[
						quietLink(),
						weight("medium"),
						leading("snug"),
						raw({
							fontFamily: "var(--ui-archive-list-title-font-family, inherit)",
							fontSize: "var(--ui-archive-list-title-font-size, inherit)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Something set beside the title, such as a badge, a mark or a host chip: inside
 * {@link ArchiveList.Main} it sits in the title's line where written, and directly in
 * {@link ArchiveList.Entry} it takes a column at the line's end, under the title on a narrow list.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the extra.
 * @example <ArchiveList.Extra><Badge>Updated</Badge></ArchiveList.Extra>
 */
ArchiveList.Extra = function ArchiveListExtra(handle: Handle<ArchiveList.ExtraProps>) {
	return () => (
		<span data-slot="archive-list-extra" {...handle.props} data-archive-list-part="extra" />
	);
};

/**
 * The entry's columns and each part's cell for one width: every combination of a present or
 * missing day and kind gets its own template, so a missing part leaves no empty column. Narrow,
 * the kind and an end extra stack under the title; wide, the kind takes 6rem before it.
 *
 * @param wide Whether the list is at least {@link KIND_COLUMN_WIDTH} wide.
 */
function entryColumns(wide: boolean): EntryStyles {
	let rules: EntryStyles = {
		[`& > ${DAY}`]: { gridColumn: "1", gridRow: "1" },
		[`& > ${TITLE}`]: { gridRow: "1" },
		[`& > ${KIND}`]: { gridRow: wide ? "1" : "2" },
	};
	for (let day of [true, false]) {
		for (let kind of [true, false]) {
			let entry = `&${presence(day, DAY)}${presence(kind, KIND)}`;
			let columns = [day ? DAY_COLUMN : null, wide && kind ? "6rem" : null, "minmax(0, 1fr)"];
			let template = columns.filter((column) => column !== null).join(" ");
			let title = String((day ? 1 : 0) + (wide && kind ? 1 : 0) + 1);
			rules[entry] = { gridTemplateColumns: template };
			rules[`${entry} > ${TITLE}`] = { gridColumn: title };
			rules[`${entry} > ${KIND}`] = { gridColumn: wide ? String(Number(title) - 1) : title };
			rules[`${entry} > ${EXTRA}`] = { gridColumn: title, justifySelf: "start" };
			if (wide) {
				rules[`${entry}:has(> ${EXTRA})`] = { gridTemplateColumns: `${template} auto` };
				rules[`${entry} > ${EXTRA}`] = { gridColumn: "-2", gridRow: "1", justifySelf: "end" };
			}
		}
	}
	return rules;
}

/** The nested rules {@link entryColumns} hands to `raw`. */
type EntryStyles = Parameters<typeof raw>[0];

/** Selects an entry holding a direct child matching `part`, or one without it. */
function presence(present: boolean, part: string): string {
	return present ? `:has(> ${part})` : `:not(:has(> ${part}))`;
}

/** Reads the enclosing group's heading id, `undefined` outside a group. */
function readGroup(handle: Handle<unknown, any>): ArchiveList.GroupContext | undefined {
	return handle.context.get(ArchiveList.Group) as ArchiveList.GroupContext | undefined;
}

/**
 * A link that reads as text until hovered, so a dense list stays calm while still clickable.
 *
 * @param tone The resting text colour.
 */
function quietLink(tone: "neutral.emphasis" | "neutral.muted" = "neutral.emphasis") {
	return [
		fg(tone),
		raw({ textDecoration: "none", textUnderlineOffset: "0.2em" }),
		hover([fg("brand"), raw({ textDecoration: "underline" })]),
		focusVisible(raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "2px" })),
	];
}
