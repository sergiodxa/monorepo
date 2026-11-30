/**
 * Drawer B, records: the shelf as it stands, spine out, filterable by genre and format, with
 * the same records face out below it; and per record its sleeve with the disc sliding out,
 * the liner notes and a tracklist annotated in the margin, side by side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { media, motionSafe } from "@sdxc/u/responsive";
import { focusVisible, hover, when } from "@sdxc/u/state";

import type { DemoPersonalContext } from "~/resources/views/demo-personal";

import type { Disc, Track } from "../data/records";

import { Sleeve, Vinyl } from "../art";
import { findAccession } from "../data/catalogue";
import { labelDate } from "../data/collections";
import { RECORDS } from "../data/records";
import {
	BackTo,
	column,
	display,
	Filters,
	KeptNear,
	mono,
	objectLink,
	Prose,
	quietLink,
	RoomHead,
	SERIF,
	SpecimenLabel,
} from "../parts";

/** Formats a length in seconds as a sleeve prints it, minutes and two-digit seconds. */
function trackTime(seconds: number): string {
	return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** How tall a spine stands for each format, as a share of the shelf's height. */
const SPINE_HEIGHT: Record<Disc["format"], string> = { LP: "100%", '7"': "58%", Cassette: "36%" };

namespace RecordsRoom {
	export interface Props {
		context: DemoPersonalContext;
	}
}

/** The shelf, the filters over it, and the same records face out with their labels. */
export function RecordsRoom(handle: Handle<RecordsRoom.Props>) {
	return () => {
		let { href, query } = handle.props.context;
		let genres = [...new Set(RECORDS.map((record) => record.genre))];
		let formats = [...new Set(RECORDS.map((record) => record.format))];
		let genre = query.get("genre");
		let format = query.get("format");
		let shown = RECORDS.filter(
			(record) =>
				(genre === null || record.genre === genre) && (format === null || record.format === format),
		);
		let filterHref = (next: { genre?: string | null; format?: string | null }) => {
			let params = new URLSearchParams();
			let g = next.genre === undefined ? genre : next.genre;
			let f = next.format === undefined ? format : next.format;
			if (g !== null) params.set("genre", g);
			if (f !== null) params.set("format", f);
			let search = params.toString();
			return search === "" ? href("records") : `${href("records")}?${search}`;
		};
		return (
			<div mix={[column()]}>
				<RoomHead collection="records" count={RECORDS.length}>
					<Filters
						collection="records"
						label="Genre"
						links={[
							{ label: "All", href: filterHref({ genre: null }), current: genre === null },
							...genres.map((name) => ({
								label: name,
								href: filterHref({ genre: name }),
								current: genre === name,
								count: RECORDS.filter((record) => record.genre === name).length,
							})),
						]}
					/>
					<Filters
						collection="records"
						label="Format"
						links={[
							{ label: "Any", href: filterHref({ format: null }), current: format === null },
							...formats.map((name) => ({
								label: name,
								href: filterHref({ format: name }),
								current: format === name,
							})),
						]}
					/>
				</RoomHead>
				<Shelf records={shown} href={href} />
				{shown.length === 0 ? (
					<p mix={[raw({ fontFamily: SERIF, fontStyle: "italic", fontSize: "1.2rem" })]}>
						Nothing on the shelf matches both. <a href={href("records")}>Show every record.</a>
					</p>
				) : null}
				<ul
					data-slot="curio-face-out"
					mix={[
						raw({
							listStyle: "none",
							margin: 0,
							padding: "3rem 0 0",
							display: "grid",
							gap: "2.5rem 2rem",
							gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 15rem), 1fr))",
						}),
					]}
				>
					{shown.map((record) => (
						<li>
							<a
								href={href(`records/${record.slug}`)}
								mix={[
									objectLink(),
									vstack({ gap: 3, align: "stretch" }),
									hover(raw({ "--curio-pull": "22%" })),
								]}
							>
								<span
									mix={[
										raw({
											position: "relative",
											display: "block",
											aspectRatio: "1",
											marginInlineEnd: "14%",
										}),
									]}
								>
									<span
										mix={[
											raw({
												position: "absolute",
												inset: "4%",
												translate: "var(--curio-pull, 10%) 0",
											}),
											motionSafe(raw({ transition: "translate 380ms cubic-bezier(.3,.7,.4,1)" })),
										]}
									>
										<Vinyl disc={record} />
									</span>
									<span
										mix={[
											raw({
												position: "relative",
												display: "block",
												boxShadow: "0 16px 28px -18px rgb(0 0 0 / 0.6)",
											}),
										]}
									>
										<Sleeve disc={record} lettering />
									</span>
								</span>
								<SpecimenLabel collection="records">
									<SpecimenLabel.Number>
										{findAccession("records", record.slug)?.number} · {record.format}
									</SpecimenLabel.Number>
									<SpecimenLabel.Title>{record.title}</SpecimenLabel.Title>
									<SpecimenLabel.Meta>
										{record.artist} · {record.year} · {record.genre}
									</SpecimenLabel.Meta>
								</SpecimenLabel>
							</a>
						</li>
					))}
				</ul>
			</div>
		);
	};
}

namespace Shelf {
	export interface Props {
		records: readonly Disc[];
		href: (page?: string) => string;
	}
}

/**
 * The shelf, spine out: each record a link standing at its format's height, its title running
 * up the spine, rising out of the row under the pointer or focus.
 */
function Shelf(handle: Handle<Shelf.Props>) {
	return () => {
		let { href, records } = handle.props;
		return (
			<nav
				aria-label="The record shelf, spine out"
				data-slot="curio-shelf"
				mix={[raw({ marginBlockStart: "2.5rem" })]}
			>
				<ul
					mix={[
						raw({
							listStyle: "none",
							margin: 0,
							padding: "1.5rem 1rem 0",
							display: "flex",
							alignItems: "flex-end",
							gap: "3px",
							blockSize: "clamp(16rem, 34vw, 22rem)",
							borderBlockEnd: "14px solid var(--curio-ink)",
							backgroundImage: "linear-gradient(transparent 92%, var(--curio-rule))",
							overflow: "hidden",
						}),
					]}
				>
					{records.map((record, index) => {
						let [paper, ink, accent] = record.colors;
						return (
							<li
								mix={[
									raw({
										blockSize: SPINE_HEIGHT[record.format],
										display: "flex",
										flex: `0 1 ${2.6 + (index % 3) * 0.5}rem`,
										minInlineSize: "2.1rem",
									}),
								]}
							>
								<a
									href={href(`records/${record.slug}`)}
									mix={[
										raw({
											flex: 1,
											display: "flex",
											alignItems: "center",
											justifyContent: "space-between",
											writingMode: "vertical-rl",
											rotate: "180deg",
											padding: "0.7rem 0",
											backgroundColor: paper,
											color: ink,
											textDecoration: "none",
											borderInline: `1px solid rgb(0 0 0 / 0.25)`,
											boxShadow: `inset 0 0 0 1px rgb(255 255 255 / 0.2), inset -5px 0 0 ${accent}`,
											overflow: "hidden",
										}),
										motionSafe(raw({ transition: "translate 220ms cubic-bezier(.3,.7,.4,1)" })),
										when("&:is(:hover, :focus-visible)", raw({ translate: "0 0.9rem" })),
										focusVisible(
											raw({ outline: "3px solid var(--curio-records)", outlineOffset: "2px" }),
										),
									]}
								>
									<span
										mix={[
											raw({
												fontFamily: "var(--curio-display)",
												fontWeight: 800,
												fontSize: "0.86rem",
												whiteSpace: "nowrap",
												letterSpacing: "-0.01em",
											}),
										]}
									>
										{record.title}
									</span>
									<span mix={[mono("0.56rem"), raw({ whiteSpace: "nowrap" })]}>
										{record.artist}
									</span>
								</a>
							</li>
						);
					})}
					<li
						aria-hidden="true"
						mix={[
							raw({
								blockSize: "64%",
								inlineSize: "1.6rem",
								rotate: "-9deg",
								transformOrigin: "bottom left",
								backgroundColor: "var(--curio-ink)",
								flex: "none",
								marginInlineStart: "0.2rem",
							}),
						]}
					/>
				</ul>
			</nav>
		);
	};
}

namespace RecordPage {
	export interface Props {
		context: DemoPersonalContext;
		slug: string;
	}
}

/**
 * One record: the sleeve with the disc half out beside its label, the liner notes, the sides
 * with their annotated tracks, what it is kept near, and its neighbours on the shelf.
 */
export function RecordPage(handle: Handle<RecordPage.Props>) {
	return () => {
		let { context, slug } = handle.props;
		let { href } = context;
		let index = RECORDS.findIndex((entry) => entry.slug === slug);
		let record = RECORDS[index]!;
		let previous = RECORDS[(index - 1 + RECORDS.length) % RECORDS.length]!;
		let next = RECORDS[(index + 1) % RECORDS.length]!;
		let total = record.sides.reduce(
			(sum, side) => sum + side.tracks.reduce((inner, track) => inner + track.seconds, 0),
			0,
		);
		return (
			<div mix={[column()]}>
				<BackTo href={href("records")} label="the shelf" />
				<div
					mix={[
						raw({ display: "grid", gap: "3rem", paddingBlockStart: "1.5rem" }),
						media(
							"(min-width: 60rem)",
							raw({ gridTemplateColumns: "minmax(0, 0.85fr) minmax(0, 1fr)", gap: "4rem" }),
						),
					]}
				>
					<div
						mix={[
							vstack({ gap: 6, align: "stretch" }),
							media(
								"(min-width: 60rem)",
								raw({ position: "sticky", insetBlockStart: "1.5rem", alignSelf: "start" }),
							),
						]}
					>
						<div
							data-slot="curio-record-sleeve"
							mix={[
								raw({ position: "relative", aspectRatio: "1", marginInlineEnd: "24%" }),
								hover(raw({ "--curio-pull": "38%", "--curio-spin": "90deg" })),
							]}
						>
							<div
								mix={[
									raw({
										position: "absolute",
										inset: "3%",
										translate: "var(--curio-pull, 28%) 0",
										rotate: "var(--curio-spin, 0deg)",
									}),
									motionSafe(
										raw({
											transition: "translate 600ms cubic-bezier(.3,.7,.4,1), rotate 1400ms ease",
										}),
									),
								]}
							>
								<Vinyl disc={record} />
							</div>
							<div
								mix={[
									raw({ position: "relative", boxShadow: "0 26px 40px -26px rgb(0 0 0 / 0.7)" }),
								]}
							>
								<Sleeve disc={record} lettering />
							</div>
						</div>
						<SpecimenLabel collection="records">
							<SpecimenLabel.Number>
								{findAccession("records", record.slug)?.number}
							</SpecimenLabel.Number>
							<SpecimenLabel.Title>
								{record.artist}, {record.year}
							</SpecimenLabel.Title>
							<SpecimenLabel.Meta>
								{record.format} · {record.label} · {record.genre} · {trackTime(total)} total
							</SpecimenLabel.Meta>
							<SpecimenLabel.Note>{record.provenance}</SpecimenLabel.Note>
							<SpecimenLabel.Meta>On the shelf since {labelDate(record.added)}</SpecimenLabel.Meta>
						</SpecimenLabel>
					</div>
					<div mix={[vstack({ gap: 8, align: "stretch" }), raw({ minInlineSize: 0 })]}>
						<header mix={[vstack({ gap: 2, align: "start" })]}>
							<span mix={[mono()]}>{record.artist}</span>
							<h1 mix={[display("clamp(2.8rem, 7vw, 5.6rem)")]}>{record.title}</h1>
						</header>
						<Prose paragraphs={record.liner} />
						<section
							aria-label="Tracklist with Noor's notes"
							data-slot="curio-tracklist"
							mix={[vstack({ gap: 6, align: "stretch" })]}
						>
							{record.sides.map((side) => (
								<SideList name={side.name} tracks={side.tracks} />
							))}
						</section>
					</div>
				</div>
				<div mix={[raw({ display: "grid", gap: "3rem", paddingBlockStart: "4rem" })]}>
					<KeptNear refs={record.related} href={href} />
					<nav
						aria-label="Neighbours on the shelf"
						mix={[
							raw({
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								borderBlock: "2px solid var(--curio-ink)",
							}),
						]}
					>
						<a
							href={href(`records/${previous.slug}`)}
							mix={[
								vstack({ gap: 1, align: "start" }),
								quietLink(),
								raw({ padding: "1rem 1rem 1rem 0" }),
							]}
						>
							<span mix={[mono()]}>← To its left</span>
							<span mix={[display("clamp(1.2rem, 3vw, 1.9rem)")]}>{previous.title}</span>
						</a>
						<a
							href={href(`records/${next.slug}`)}
							mix={[
								vstack({ gap: 1, align: "end" }),
								quietLink(),
								raw({
									padding: "1rem 0 1rem 1rem",
									textAlign: "end",
									borderInlineStart: "1px solid var(--curio-rule)",
								}),
							]}
						>
							<span mix={[mono()]}>To its right →</span>
							<span mix={[display("clamp(1.2rem, 3vw, 1.9rem)")]}>{next.title}</span>
						</a>
					</nav>
				</div>
			</div>
		);
	};
}

namespace SideList {
	export interface Props {
		name: string;
		tracks: readonly Track[];
	}
}

/**
 * One side of the record: numbered tracks with their lengths, and Noor's note on a track in
 * the margin beside it on a wide screen, under it on a phone.
 */
function SideList(handle: Handle<SideList.Props>) {
	return () => {
		let { name, tracks } = handle.props;
		let total = tracks.reduce((sum, track) => sum + track.seconds, 0);
		return (
			<div>
				<h2
					mix={[
						hstack({ gap: 3, align: "baseline", justify: "between" }),
						raw({
							margin: 0,
							paddingBlockEnd: "0.5rem",
							borderBlockEnd: "2px solid var(--curio-ink)",
						}),
					]}
				>
					<span mix={[display("2rem")]}>Side {name}</span>
					<span mix={[mono()]}>{trackTime(total)}</span>
				</h2>
				<ol mix={[raw({ listStyle: "none", margin: 0, padding: 0 })]}>
					{tracks.map((track, index) => (
						<li
							mix={[
								raw({
									display: "grid",
									gridTemplateColumns: "2.6rem 1fr auto",
									columnGap: "0.75rem",
									rowGap: "0.35rem",
									paddingBlock: "0.8rem",
									borderBlockEnd: "1px solid var(--curio-rule)",
									alignItems: "baseline",
								}),
								media(
									"(min-width: 80rem)",
									raw({ gridTemplateColumns: "2.6rem minmax(0, 1fr) 3.5rem minmax(0, 1fr)" }),
								),
							]}
						>
							<span mix={[mono(), raw({ fontWeight: 700, color: "var(--curio-annotate)" })]}>
								{name}
								{index + 1}
							</span>
							<span mix={[raw({ fontWeight: 650, fontSize: "1.08rem" })]}>{track.title}</span>
							<span mix={[mono(), raw({ textAlign: "end" })]}>{trackTime(track.seconds)}</span>
							{track.note === undefined ? null : (
								<span
									mix={[
										raw({
											gridColumn: "2 / -1",
											fontFamily: SERIF,
											fontStyle: "italic",
											fontSize: "1rem",
											lineHeight: 1.4,
											color: "var(--curio-annotate)",
											paddingInlineStart: "0.75rem",
											borderInlineStart: "2px solid var(--curio-records)",
										}),
										media("(min-width: 80rem)", raw({ gridColumn: "4", gridRow: "1 / span 2" })),
									]}
								>
									{track.note}
								</span>
							)}
						</li>
					))}
				</ol>
			</div>
		);
	};
}
