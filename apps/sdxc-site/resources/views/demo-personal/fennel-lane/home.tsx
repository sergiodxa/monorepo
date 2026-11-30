/**
 * The front of the house: a short greeting, the cutaway drawing as the way in, then the same
 * rooms as an architect's schedule (the plain list a screen reader or a hurried visitor uses),
 * the latest lines of the logbook and the note pinned to the door.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";

import type { RoomSlug } from "~/resources/views/demo-personal/fennel-lane/content";

import {
	CHANGES,
	GUESTBOOK,
	longDate,
	NOW,
	NOW_UPDATED,
	OWNER,
	room,
	ROOMS,
} from "~/resources/views/demo-personal/fennel-lane/content";
import { annotation, measure, roomVars } from "~/resources/views/demo-personal/fennel-lane/frame";
import { HouseDrawing } from "~/resources/views/demo-personal/fennel-lane/house";
import { Ledger } from "~/resources/views/demo-personal/fennel-lane/parts";
import {
	ALBUMS,
	BOXES,
	PROJECTS,
	RECIPES,
} from "~/resources/views/demo-personal/fennel-lane/things";
import { ESSAYS, NOTES } from "~/resources/views/demo-personal/fennel-lane/writing";

/** How many things each room keeps, counted in the room's own unit. */
const COUNTS: Record<RoomSlug, string> = {
	porch: `${GUESTBOOK.length} signatures`,
	study: `${ESSAYS.length} essays`,
	gallery: `${ALBUMS.length} albums`,
	kitchen: `${RECIPES.length} cards`,
	workshop: `${PROJECTS.length} projects`,
	garden: `${NOTES.length} notes`,
	attic: `${BOXES.length} boxes`,
};

/** The home page. */
export function HomePage(handle: Handle<{ href: (page?: string) => string }>) {
	return () => {
		let { href } = handle.props;
		return (
			<>
				<section
					aria-labelledby="fennel-lane-welcome"
					mix={[measure(), raw({ paddingBlock: "clamp(2rem, 5vw, 3.5rem) 1rem" })]}
				>
					<div
						mix={[
							raw({
								display: "grid",
								gap: "1rem 3rem",
								alignItems: "end",
								"@media (min-width: 56rem)": {
									gridTemplateColumns: "minmax(0, 1.25fr) minmax(0, 1fr)",
								},
							}),
						]}
					>
						<div mix={[vstack({ gap: 3 })]}>
							<p mix={[annotation(), raw({ margin: 0, color: "var(--ui-brand-fg)" })]}>
								The home of {OWNER.name}
							</p>
							<h1
								id="fennel-lane-welcome"
								mix={[
									raw({
										margin: 0,
										fontSize: "clamp(2.6rem, 7.5vw, 5.25rem)",
										lineHeight: 0.98,
										letterSpacing: "-0.025em",
										textWrap: "balance",
									}),
								]}
							>
								Come in. <em mix={[raw({ color: "var(--ui-brand-fg)" })]}>The kettle's on.</em>
							</h1>
						</div>
						<p
							mix={[
								raw({
									margin: 0,
									fontFamily: "var(--fl-serif)",
									fontSize: "clamp(1.05rem, 2vw, 1.2rem)",
									lineHeight: 1.6,
									color: "var(--ui-neutral-fg)",
									textWrap: "pretty",
								}),
							]}
						>
							This is where I keep everything I make. Essays in the study, software in the shed,
							recipes by the stove, half-grown ideas out in the garden. Nothing is sorted by date;
							everything is where it lives. Have a wander.
						</p>
					</div>
				</section>
				<section aria-label="The house" mix={[measure(), raw({ paddingBlock: "1rem 2rem" })]}>
					<div
						data-slot="fennel-lane-drawing"
						mix={[
							raw({
								position: "relative",
								padding: "clamp(0.75rem, 3vw, 2rem) clamp(0.5rem, 2vw, 1.5rem) 1rem",
								border: "1px solid var(--ui-neutral-border)",
								backgroundColor:
									"light-dark(oklch(0.985 0.008 85 / 0.7), oklch(0.2 0.02 260 / 0.75))",
								boxShadow: "inset 0 0 0 6px var(--ui-bg), inset 0 0 0 7px var(--ui-neutral-border)",
							}),
						]}
					>
						<HouseDrawing href={href} />
						<TitleBlock />
					</div>
				</section>
				<section
					aria-labelledby="fennel-lane-schedule"
					mix={[measure(), raw({ paddingBlock: "2rem" })]}
				>
					<SectionHeading id="fennel-lane-schedule" eyebrow="Every room, as a list">
						Schedule of rooms
					</SectionHeading>
					<ol
						data-slot="fennel-lane-schedule"
						mix={[
							raw({
								listStyle: "none",
								margin: "1.5rem 0 0",
								padding: 0,
								borderBlockStart: "2px solid var(--ui-neutral-fg-emphasis)",
							}),
						]}
					>
						{ROOMS.map((entry, index) => (
							<ScheduleRow slug={entry.slug} number={index + 1} href={href(entry.slug)} />
						))}
					</ol>
				</section>
				<div
					mix={[
						measure(),
						raw({
							display: "grid",
							gap: "2.5rem 3rem",
							paddingBlock: "2rem clamp(3rem, 6vw, 5rem)",
							"@media (min-width: 56rem)": {
								gridTemplateColumns: "minmax(0, 1.4fr) minmax(0, 1fr)",
							},
						}),
					]}
				>
					<section aria-labelledby="fennel-lane-lately">
						<SectionHeading id="fennel-lane-lately" eyebrow="From the logbook">
							Lately in the house
						</SectionHeading>
						<Ledger entries={CHANGES.slice(0, 6)} href={href} />
						<a href={href("changes")} mix={[moreLink()]}>
							Read the whole logbook <span aria-hidden="true">→</span>
						</a>
					</section>
					<section aria-labelledby="fennel-lane-door" mix={[roomVars(room("porch").hue)]}>
						<SectionHeading
							id="fennel-lane-door"
							eyebrow={`Pinned to the door, ${longDate(NOW_UPDATED)}`}
						>
							What I'm doing now
						</SectionHeading>
						<div
							mix={[
								raw({
									marginBlockStart: "1.25rem",
									padding: "1.5rem 1.5rem 1.25rem",
									backgroundColor: "light-dark(oklch(0.97 0.035 95), oklch(0.3 0.03 90))",
									boxShadow: "0 1px 0 var(--room-line), 0 12px 24px -16px oklch(0.3 0.05 60 / 0.5)",
									rotate: "-0.6deg",
									position: "relative",
									"&::before": {
										content: '""',
										position: "absolute",
										insetBlockStart: "-0.5rem",
										insetInlineStart: "50%",
										inlineSize: "0.9rem",
										blockSize: "0.9rem",
										borderRadius: "50%",
										backgroundColor: "oklch(0.58 0.17 28)",
										boxShadow: "0 2px 2px oklch(0.2 0.05 30 / 0.4)",
									},
								}),
							]}
						>
							<dl mix={[raw({ margin: 0, display: "grid", gap: "0.9rem" })]}>
								{NOW.slice(0, 3).map((entry) => (
									<div>
										<dt mix={[annotation(), raw({ color: "var(--room-ink)" })]}>{entry.heading}</dt>
										<dd
											mix={[
												raw({
													margin: "0.25rem 0 0",
													fontFamily: "var(--fl-serif)",
													lineHeight: 1.5,
												}),
											]}
										>
											{entry.lines[0]}
										</dd>
									</div>
								))}
							</dl>
							<a href={href("porch/now")} mix={[moreLink()]}>
								The rest of the note <span aria-hidden="true">→</span>
							</a>
						</div>
					</section>
				</div>
			</>
		);
	};
}

/** The title block in the drawing's corner, as an architect would letter it. */
function TitleBlock() {
	return () => (
		<dl
			aria-label="About this drawing"
			mix={[
				annotation(),
				raw({
					display: "none",
					margin: 0,
					position: "absolute",
					insetBlockEnd: "1.25rem",
					insetInlineEnd: "1.25rem",
					gridTemplateColumns: "auto auto",
					gap: "0.15rem 0.9rem",
					padding: "0.6rem 0.8rem",
					fontSize: "0.62rem",
					border: "1px solid var(--ui-neutral-border-strong)",
					backgroundColor: "var(--ui-bg)",
					color: "var(--ui-neutral-fg-muted)",
					"@media (min-width: 64rem)": { display: "grid" },
					"& dd": { margin: 0, color: "var(--ui-neutral-fg-emphasis)" },
				}),
			]}
		>
			<dt>Drawing</dt>
			<dd>Section A–A, looking north</dd>
			<dt>Drawn by</dt>
			<dd>O. Brannock, 2026</dd>
			<dt>Scale</dt>
			<dd>One room to a page</dd>
		</dl>
	);
}

namespace SectionHeading {
	export interface Props {
		id: string;
		eyebrow: string;
		children: string;
	}
}

/** A band's heading with the annotation above it that says where it comes from. */
export function SectionHeading(handle: Handle<SectionHeading.Props>) {
	return () => {
		let { children, eyebrow, id } = handle.props;
		return (
			<div mix={[vstack({ gap: 1.5 })]}>
				<p mix={[annotation(), raw({ margin: 0, color: "var(--ui-neutral-fg-muted)" })]}>
					{eyebrow}
				</p>
				<h2
					id={id}
					mix={[raw({ margin: 0, fontSize: "clamp(1.6rem, 3.5vw, 2.25rem)", lineHeight: 1.1 })]}
				>
					{children}
				</h2>
			</div>
		);
	};
}

namespace ScheduleRow {
	export interface Props {
		slug: RoomSlug;
		number: number;
		href: string;
	}
}

/** One row of the schedule: the room's number, its name as the link, where it is and what it keeps. */
function ScheduleRow(handle: Handle<ScheduleRow.Props>) {
	return () => {
		let { href, number, slug } = handle.props;
		let entry = room(slug);
		return (
			<li
				mix={[
					roomVars(entry.hue),
					raw({
						position: "relative",
						display: "grid",
						gridTemplateColumns: "2.5rem minmax(0, 1fr)",
						gap: "0.25rem 1rem",
						alignItems: "baseline",
						paddingBlock: "1rem",
						borderBlockEnd: "1px solid var(--ui-neutral-border)",
						"@media (min-width: 48rem)": {
							gridTemplateColumns: "3rem 12rem minmax(0, 1fr) 8rem",
						},
						"&:has(a:hover)": { backgroundColor: "var(--room-wash)" },
					}),
				]}
			>
				<span
					aria-hidden="true"
					mix={[
						raw({
							fontFamily: "var(--fl-serif)",
							fontVariantNumeric: "oldstyle-nums",
							fontSize: "1.25rem",
							color: "var(--room-accent)",
							paddingInlineStart: "0.25rem",
						}),
					]}
				>
					{String(number).padStart(2, "0")}
				</span>
				<a
					href={href}
					mix={[
						raw({
							fontFamily: "var(--fl-serif)",
							fontSize: "1.35rem",
							color: "var(--ui-neutral-fg-emphasis)",
							textDecoration: "none",
							"&::after": { content: '""', position: "absolute", inset: 0 },
							"&:hover": { color: "var(--room-ink)" },
							"&:focus-visible": { outline: "none" },
							"&:focus-visible::after": {
								outline: "2px solid var(--ui-brand-ring)",
								outlineOffset: "-2px",
							},
						}),
					]}
				>
					{entry.name}
				</a>
				<span
					mix={[
						raw({
							gridColumn: "2",
							color: "var(--ui-neutral-fg)",
							textWrap: "pretty",
							"@media (min-width: 48rem)": { gridColumn: "auto" },
						}),
					]}
				>
					{entry.holds}.{" "}
					<span
						mix={[
							raw({
								color: "var(--ui-neutral-fg-muted)",
								fontStyle: "italic",
								fontFamily: "var(--fl-serif)",
							}),
						]}
					>
						{entry.floor}.
					</span>
				</span>
				<span
					mix={[
						annotation(),
						raw({
							gridColumn: "2",
							color: "var(--room-ink)",
							"@media (min-width: 48rem)": {
								gridColumn: "auto",
								textAlign: "end",
								paddingInlineEnd: "0.25rem",
							},
						}),
					]}
				>
					{COUNTS[slug]}
				</span>
			</li>
		);
	};
}

/** The arrow link at the foot of a band that leads further in. */
export function moreLink() {
	return raw({
		display: "inline-flex",
		gap: "0.4rem",
		marginBlockStart: "1.25rem",
		fontWeight: 600,
		fontSize: "0.95rem",
		color: "var(--ui-brand-fg)",
		textDecoration: "underline",
		textDecorationThickness: "1px",
		textUnderlineOffset: "0.2em",
		"&:hover": { color: "var(--ui-brand-fg-emphasis)" },
		"&:focus-visible": { outline: "2px solid var(--ui-brand-ring)", outlineOffset: "3px" },
	});
}
