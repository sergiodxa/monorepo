/**
 * Every post on one page, one dense line each (day, kind, title), grouped under headings such
 * as years or months with each group's count. With more than one group a jump list leads to
 * each, so a long archive fits in a few screens and any group is one click away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "remix/component";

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

/**
 * Prop types for {@link ArchiveList}.
 */
export namespace ArchiveList {
	/** One post in a group. */
	export interface Entry {
		/** The day it went out, as `YYYY-MM-DD`. */
		date: string;
		title: string;
		href: string;
		/** A short label for its type, such as "Note" or "Link". */
		kind?: string;
		/** Set before the title on its line, such as a status mark or an icon. */
		lead?: RemixNode;
		/** Set after the title on its line, such as a badge or a host chip. */
		extra?: RemixNode;
	}

	/** A run of entries under one heading, such as a year or a month. */
	export interface Group {
		label: string;
		/** The heading's id, which the jump list and outside links target, such as `2026-11`. */
		id?: string;
		entries: Entry[];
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

	/** Every native `<div>` attribute, plus the groups and their copy. */
	export interface Props extends Omit<TagProps<"div">, "children"> {
		groups: Group[];
		/**
		 * Locale the days are written in, read as calendar dates in UTC.
		 *
		 * @default "en-US"
		 */
		locale?: string;
		/** Group heading level; defaults to the ambient `HeadingScope`, or 2 without one. */
		level?: HeadingLevel;
		/**
		 * Names the jump list shown when there is more than one group; `false` leaves it out.
		 *
		 * @default "Jump to"
		 */
		jumpLabel?: string | false;
		/**
		 * Each group's count, beside its heading; an empty string leaves the count out.
		 *
		 * @default (count) => count === 1 ? "1 post" : `${count} posts`
		 */
		countLabel?: (count: number) => string;
		/**
		 * Where an entry's `extra` sits: `inline` after the title on its line, or `end` in a
		 * column aligned to the line's end once the list is 32rem wide, under the title before.
		 *
		 * @default "inline"
		 */
		extraPlacement?: "inline" | "end";
	}
}

/**
 * Renders the archive: a jump list when there is more than one group, then each group as a
 * section with its heading, count and an ordered list of entries; an entry's `lead` and `extra`
 * sit before and after its title. Entries set the day, kind
 * and title in one row once the list is 32rem wide, with the kind under the title before that.
 * Restyle the lines through {@link ArchiveList.CustomProperties}.
 *
 * @param handle Runtime handle carrying the archive's props.
 * @returns The render function producing the archive.
 * @example
 * <ArchiveList
 * 	groups={[
 * 		{ label: "2026", id: "2026", entries: [{ date: "2026-11-02", title: "Hello", href: "/hello", kind: "Note" }] },
 * 	]}
 * />
 */
export function ArchiveList(handle: Handle<ArchiveList.Props>) {
	return () => {
		let {
			groups,
			locale = "en-US",
			level,
			jumpLabel = "Jump to",
			countLabel = defaultCountLabel,
			extraPlacement = "inline",
			mix,
			...rest
		} = handle.props;
		let Tag = TAG_BY_LEVEL[level ?? readAmbientLevel(handle) ?? DEFAULT_LEVEL];
		let format = new Intl.DateTimeFormat(locale, {
			month: "short",
			day: "numeric",
			timeZone: "UTC",
		});
		let ids = groups.map((group, index) => group.id ?? `${handle.id}-group-${index}`);

		return (
			<div
				data-slot="archive-list"
				{...rest}
				mix={mergeMix([container(CONTAINER_NAME, "inline-size"), vstack({ gap: 8 })], mix)}
			>
				{groups.length > 1 && jumpLabel !== false ? (
					<nav aria-label={jumpLabel} data-slot="archive-list-jump">
						<ul
							mix={[
								m(0),
								p(0),
								listStyle(),
								hstack({ gap: 4, align: "baseline" }),
								raw({ flexWrap: "wrap", rowGap: "0.25rem" }),
							]}
						>
							{groups.map((group, index) => (
								<li key={ids[index]}>
									<a
										href={`#${ids[index]}`}
										mix={[text("sm"), tabularNums(), quietLink("neutral.muted")]}
									>
										{group.label}
									</a>
								</li>
							))}
						</ul>
					</nav>
				) : null}
				{groups.map((group, index) => (
					<section
						key={ids[index]}
						aria-labelledby={ids[index]}
						data-slot="archive-list-group"
						mix={[vstack({ gap: 2, align: "stretch" })]}
					>
						<Tag
							id={ids[index]}
							data-slot="archive-list-heading"
							mix={[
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
							]}
						>
							{group.label}
							<GroupCount label={countLabel(group.entries.length)} />
						</Tag>
						<ol mix={[m(0), p(0), listStyle()]}>
							{group.entries.map((entry) => {
								let inlineExtra = extraPlacement === "inline" ? entry.extra : undefined;
								let endExtra = extraPlacement === "end" ? entry.extra : undefined;
								return (
									<li
										key={entry.href}
										data-slot="archive-list-entry"
										mix={[
											raw({
												display: "grid",
												gridTemplateColumns: `${DAY_COLUMN} minmax(0, 1fr)`,
												columnGap: "1rem",
												rowGap: "0.125rem",
												alignItems: "baseline",
												paddingBlock: "0.5rem",
												borderBlockEnd:
													"1px var(--ui-archive-list-rule-style, solid) var(--ui-archive-list-rule-color, var(--ui-neutral-border))",
											}),
											at(
												KIND_COLUMN_WIDTH,
												CONTAINER_NAME,
												raw({
													gridTemplateColumns:
														endExtra === undefined
															? `${DAY_COLUMN} 6rem minmax(0, 1fr)`
															: `${DAY_COLUMN} 6rem minmax(0, 1fr) auto`,
												}),
											),
										]}
									>
										<time
											datetime={entry.date}
											mix={[
												text("sm"),
												tabularNums(),
												raw({
													color: "var(--ui-archive-list-day-fg, var(--ui-neutral-fg-muted))",
													fontFamily: "var(--ui-archive-list-day-font-family, inherit)",
												}),
											]}
										>
											{format.format(new Date(`${entry.date}T00:00:00Z`))}
										</time>
										{inlineExtra === undefined && entry.lead === undefined ? (
											<a
												href={entry.href}
												data-slot="archive-list-title"
												mix={[titleLink(), titlePlacement()]}
											>
												{entry.title}
											</a>
										) : (
											<span
												data-slot="archive-list-main"
												mix={[
													titlePlacement(),
													raw({
														display: "flex",
														flexWrap: "wrap",
														alignItems: "baseline",
														columnGap: "0.5rem",
														rowGap: "0.125rem",
														minInlineSize: 0,
													}),
												]}
											>
												{entry.lead === undefined ? null : (
													<span data-slot="archive-list-lead">{entry.lead}</span>
												)}
												<a href={entry.href} data-slot="archive-list-title" mix={[titleLink()]}>
													{entry.title}
												</a>
												{inlineExtra === undefined ? null : (
													<span data-slot="archive-list-extra">{inlineExtra}</span>
												)}
											</span>
										)}
										{entry.kind === undefined ? null : (
											<span
												data-slot="archive-list-kind"
												mix={[
													weight("semibold"),
													raw({
														fontSize:
															"var(--ui-archive-list-kind-font-size, var(--ui-text-xs, 0.75rem))",
														lineHeight: "var(--ui-leading-xs, calc(1 / 0.75))",
														letterSpacing:
															"var(--ui-archive-list-kind-letter-spacing, var(--ui-tracking-wide, 0.025em))",
														color: "var(--ui-archive-list-kind-fg, var(--ui-neutral-fg-muted))",
														fontFamily: "var(--ui-archive-list-kind-font-family, inherit)",
														textTransform: "uppercase",
														gridColumn: "2",
														gridRow: "2",
													}),
													at(KIND_COLUMN_WIDTH, CONTAINER_NAME, raw({ gridRow: "1" })),
												]}
											>
												{entry.kind}
											</span>
										)}
										{endExtra === undefined ? null : (
											<span
												data-slot="archive-list-extra"
												mix={[
													raw({ gridColumn: "2", justifySelf: "start" }),
													at(
														KIND_COLUMN_WIDTH,
														CONTAINER_NAME,
														raw({ gridColumn: "4", gridRow: "1", justifySelf: "end" }),
													),
												]}
											>
												{endExtra}
											</span>
										)}
									</li>
								);
							})}
						</ol>
					</section>
				))}
			</div>
		);
	};
}

namespace GroupCount {
	export interface Props {
		label: string;
	}
}

/** A group's count beside its heading, quieter than the label; an empty label draws nothing. */
function GroupCount(handle: Handle<GroupCount.Props>) {
	return () =>
		handle.props.label === "" ? null : (
			<span
				data-slot="archive-list-count"
				mix={[text("sm"), weight("normal"), tracking("normal"), fg("neutral.muted")]}
			>
				{handle.props.label}
			</span>
		);
}

/** An entry's title link: quiet, medium weight, in the archive's title typeface. */
function titleLink() {
	return [
		quietLink(),
		weight("medium"),
		leading("snug"),
		raw({
			fontFamily: "var(--ui-archive-list-title-font-family, inherit)",
			fontSize: "var(--ui-archive-list-title-font-size, inherit)",
		}),
	];
}

/** Where an entry's title sits: beside the day, and past the kind's column once the list is wide. */
function titlePlacement() {
	return [
		raw({ gridColumn: "2", gridRow: "1" }),
		at(KIND_COLUMN_WIDTH, CONTAINER_NAME, raw({ gridColumn: "3" })),
	];
}

/** Counts posts in English, singular for one. */
function defaultCountLabel(count: number): string {
	return count === 1 ? "1 post" : `${count} posts`;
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
