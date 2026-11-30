/**
 * Pieces several rooms of No. 9 Fennel Lane share: the logbook's ruled ledger, the reading
 * column long writing is set in, the search box, and the row of filters a room narrows its
 * things by. Each is a composable part so a room can arrange them in its own way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";
import { FilterLinks } from "@sdxc/ui";

import type { Change } from "~/resources/views/demo-personal/fennel-lane/content";

import { room, shortDate } from "~/resources/views/demo-personal/fennel-lane/content";
import { annotation, roomVars } from "~/resources/views/demo-personal/fennel-lane/frame";

namespace Ledger {
	export interface Props {
		entries: readonly Change[];
		href: (page?: string) => string;
		/** Writes the year beside each date, for a ledger that spans more than one. */
		years?: boolean;
	}
}

/**
 * The logbook as a ruled ledger: the date in the margin, the room it happened in, and what
 * changed as a link to where it can be seen now.
 */
export function Ledger(handle: Handle<Ledger.Props>) {
	return () => {
		let { entries, href, years = false } = handle.props;
		return (
			<ol
				data-slot="fennel-lane-ledger"
				mix={[
					raw({
						listStyle: "none",
						margin: "1.25rem 0 0",
						padding: 0,
						borderBlockStart: "1px solid var(--ui-neutral-border-strong)",
					}),
				]}
			>
				{entries.map((change) => {
					let where = room(change.room);
					return (
						<li
							mix={[
								roomVars(where.hue),
								raw({
									display: "grid",
									gridTemplateColumns: years ? "6.25rem minmax(0, 1fr)" : "4.25rem minmax(0, 1fr)",
									gap: "0 1rem",
									paddingBlock: "0.8rem",
									borderBlockEnd: "1px solid var(--ui-neutral-border)",
								}),
							]}
						>
							<time
								datetime={change.date}
								mix={[
									raw({
										fontFamily: "var(--fl-serif)",
										fontVariantNumeric: "oldstyle-nums tabular-nums",
										color: "var(--ui-neutral-fg-muted)",
										paddingBlockStart: "0.1rem",
									}),
								]}
							>
								{shortDate(change.date)}
								{years ? ` ${change.date.slice(0, 4)}` : ""}
							</time>
							<div mix={[raw({ display: "grid", gap: "0.15rem", minInlineSize: 0 })]}>
								<span mix={[annotation(), raw({ color: "var(--room-ink)", fontSize: "0.66rem" })]}>
									<span
										aria-hidden="true"
										mix={[
											raw({
												display: "inline-block",
												inlineSize: "0.5rem",
												blockSize: "0.5rem",
												borderRadius: "50%",
												marginInlineEnd: "0.4rem",
												backgroundColor: "var(--room-accent)",
											}),
										]}
									/>
									{where.name}
								</span>
								<span
									mix={[
										raw({ fontFamily: "var(--fl-serif)", fontSize: "1.05rem", lineHeight: 1.45 }),
									]}
								>
									{change.verb}{" "}
									<a href={href(change.page)} mix={[inlineLink()]}>
										{change.what}
									</a>
								</span>
							</div>
						</li>
					);
				})}
			</ol>
		);
	};
}

/** A link inside running text: underlined in the room's ink, thicker on hover. */
export function inlineLink() {
	return raw({
		color: "inherit",
		textDecorationLine: "underline",
		textDecorationColor: "var(--room-accent, var(--ui-brand-fg))",
		textDecorationThickness: "1px",
		textUnderlineOffset: "0.18em",
		"&:hover": { textDecorationThickness: "2px", color: "var(--room-ink, var(--ui-brand-fg))" },
		"&:focus-visible": {
			outline: "2px solid var(--ui-brand-ring)",
			outlineOffset: "2px",
			borderRadius: "2px",
		},
	});
}

/**
 * The reading column for long writing: a serif at a comfortable measure, paragraphs that
 * hang together, and pull quotes set large in the room's ink.
 */
export function prose() {
	return raw({
		maxInlineSize: "38rem",
		fontFamily: "var(--fl-serif)",
		fontSize: "clamp(1.075rem, 1.6vw, 1.2rem)",
		lineHeight: 1.7,
		color: "var(--ui-neutral-fg-emphasis)",
		"& p": { margin: "0 0 1.15em", textWrap: "pretty", hyphens: "auto" },
		"& blockquote": {
			margin: "1.75em 0",
			paddingInlineStart: "1.25rem",
			borderInlineStart: "3px solid var(--room-accent, var(--ui-brand-fg))",
			fontSize: "1.35em",
			lineHeight: 1.35,
			fontStyle: "italic",
			color: "var(--room-ink, var(--ui-brand-fg))",
			textWrap: "balance",
		},
	});
}

namespace Paragraphs {
	export interface Props {
		paragraphs: readonly string[];
	}
}

/** A piece of writing's paragraphs, a paragraph opening with `> ` set as a pull quote. */
export function Paragraphs(handle: Handle<Paragraphs.Props>) {
	return () => (
		<>
			{handle.props.paragraphs.map((paragraph) =>
				paragraph.startsWith("> ") ? (
					<blockquote>{paragraph.slice(2)}</blockquote>
				) : (
					<p>{paragraph}</p>
				),
			)}
		</>
	);
}

namespace SearchBox {
	export interface Props {
		action: string;
		value?: string;
		/** Gives the field its own id, so two boxes on one page keep their labels apart. */
		id: string;
	}
}

/** A plain GET search form: one labelled field and a button, working with or without script. */
export function SearchBox(handle: Handle<SearchBox.Props>) {
	return () => {
		let { action, id, value } = handle.props;
		return (
			<form
				method="get"
				action={action}
				role="search"
				data-slot="fennel-lane-search"
				mix={[raw({ display: "grid", gap: "0.5rem", maxInlineSize: "34rem" })]}
			>
				<label htmlFor={id} mix={[annotation(), raw({ color: "var(--ui-neutral-fg-muted)" })]}>
					Search every room
				</label>
				<div mix={[raw({ display: "flex", gap: "0.5rem" })]}>
					<input
						id={id}
						type="search"
						name="q"
						value={value}
						placeholder="fennel, bookbinding, timezones…"
						mix={[
							raw({
								flex: "1 1 auto",
								minInlineSize: 0,
								blockSize: "2.875rem",
								paddingInline: "0.9rem",
								font: "inherit",
								fontFamily: "var(--fl-serif)",
								fontSize: "1.05rem",
								color: "var(--ui-neutral-fg-emphasis)",
								backgroundColor: "light-dark(oklch(0.99 0.005 85), oklch(0.22 0.012 60))",
								border: "1px solid var(--ui-neutral-border-strong)",
								borderRadius: "0.25rem",
								"&:focus-visible": {
									outline: "2px solid var(--ui-brand-ring)",
									outlineOffset: "1px",
								},
							}),
						]}
					/>
					<button
						type="submit"
						mix={[
							raw({
								flex: "0 0 auto",
								blockSize: "2.875rem",
								paddingInline: "1.1rem",
								font: "inherit",
								fontWeight: 600,
								color: "var(--ui-brand-bg-solid-fg, white)",
								backgroundColor: "var(--ui-brand-bg-solid)",
								border: 0,
								borderRadius: "0.25rem",
								cursor: "pointer",
								"&:hover": { backgroundColor: "var(--ui-brand-bg-solid-hover)" },
								"&:focus-visible": {
									outline: "2px solid var(--ui-brand-ring)",
									outlineOffset: "2px",
								},
							}),
						]}
					>
						Search
					</button>
				</div>
			</form>
		);
	};
}

/** One filter a room offers: its label, where it leads, how many things it holds. */
export interface Filter {
	label: string;
	href: string;
	count: number;
	current: boolean;
}

namespace RoomFilters {
	export interface Props {
		label: string;
		filters: readonly Filter[];
	}
}

/**
 * A room's filters as plain links drawn in its ink, so a narrowed view is an address to
 * share and needs no script.
 */
export function RoomFilters(handle: Handle<RoomFilters.Props>) {
	return () => {
		let { filters, label } = handle.props;
		return (
			<FilterLinks
				aria-label={label}
				wrap
				data-slot="fennel-lane-filters"
				mix={[
					raw({
						marginBlockStart: "0.5rem",
						"--ui-filter-links-link-border-width": "1px",
						"--ui-filter-links-link-border-color": "var(--room-line)",
						"--ui-filter-links-link-bg": "light-dark(oklch(1 0 0 / 0.55), oklch(0 0 0 / 0.2))",
						"--ui-filter-links-link-fg": "var(--room-ink)",
						"--ui-filter-links-current-bg": "var(--room-ink)",
						"--ui-filter-links-current-fg": "var(--room-wash)",
						"--ui-filter-links-current-border-color": "var(--room-ink)",
					}),
				]}
			>
				{filters.map((filter) => (
					<FilterLinks.Link href={filter.href} current={filter.current}>
						{filter.label} <FilterLinks.Count>{filter.count}</FilterLinks.Count>
					</FilterLinks.Link>
				))}
			</FilterLinks>
		);
	};
}

namespace Band {
	export interface Props {
		label?: string;
		children: RemixNode;
	}
}

/** A stretch of a room's page under its plate, at the house's measure with room to breathe. */
export function Band(handle: Handle<Band.Props>) {
	return () => (
		<section
			aria-label={handle.props.label}
			mix={[
				raw({
					inlineSize: "100%",
					maxInlineSize: "74rem",
					marginInline: "auto",
					paddingInline: "clamp(1rem, 4vw, 2rem)",
					paddingBlock: "clamp(2rem, 5vw, 3.5rem)",
					boxSizing: "border-box",
				}),
			]}
		>
			{handle.props.children}
		</section>
	);
}
