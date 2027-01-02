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
import { vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { SpecimenLabel } from "@sdxc/ui";
import { RecordShelf, SleeveStack, TrackList } from "@sdxc/ui/audio";

import type { DemoPersonalContext } from "~/resources/views/demo-personal";

import type { Disc } from "../data/records";

import { Sleeve, Vinyl } from "../art";
import { findAccession } from "../data/catalogue";
import { labelDate } from "../data/collections";
import { RECORDS } from "../data/records";
import {
	BackTo,
	column,
	DISPLAY,
	display,
	Filters,
	KeptNear,
	labelKey,
	MONO,
	mono,
	objectLink,
	Prose,
	quietLink,
	RoomHead,
	SERIF,
} from "../parts";

/** Formats a length in seconds as a sleeve prints it, minutes and two-digit seconds. */
function trackTime(seconds: number): string {
	return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** How tall a spine stands for each format on the shelf. */
const SPINE_HEIGHT: Record<Disc["format"], RecordShelf.Height> = {
	LP: "lp",
	'7"': "single",
	Cassette: "cassette",
};

/** Spine widths in turn along the shelf, so neighbouring records never read as one block. */
const SPINE_THICKNESS: readonly RecordShelf.Thickness[] = ["thin", "medium", "thick"];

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
				<RecordShelf
					items={shown}
					aria-label="The record shelf, spine out"
					data-slot="curio-shelf"
					mix={[
						raw({
							marginBlockStart: "2.5rem",
							"--ui-record-shelf-height": "clamp(16rem, 34vw, 22rem)",
							"--ui-record-shelf-board-color": "var(--curio-ink)",
							"--ui-record-shelf-bookend-color": "var(--curio-ink)",
							"--ui-record-shelf-title-font-family": DISPLAY,
							"--ui-record-shelf-artist-font-family": MONO,
							"--ui-record-shelf-ring-color": "var(--curio-records)",
							"& > ul": {
								backgroundImage: "linear-gradient(transparent 92%, var(--curio-rule))",
							},
						}),
					]}
				>
					{(record, index) => {
						let [color, ink, accent] = record.colors;
						return (
							<RecordShelf.Spine
								href={href(`records/${record.slug}`)}
								height={SPINE_HEIGHT[record.format]}
								thickness={SPINE_THICKNESS[index % SPINE_THICKNESS.length]}
								color={color}
								ink={ink}
								accent={accent}
							>
								<RecordShelf.Title>{record.title}</RecordShelf.Title>
								<RecordShelf.Artist>{record.artist}</RecordShelf.Artist>
							</RecordShelf.Spine>
						);
					}}
				</RecordShelf>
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
								mix={[objectLink(), vstack({ gap: 3, align: "stretch" })]}
							>
								<SleeveStack
									mix={[
										raw({
											"--ui-sleeve-stack-rest": "10%",
											"--ui-sleeve-stack-pull": "22%",
											"--ui-sleeve-stack-turn": "0deg",
											"--ui-sleeve-stack-room": "14%",
											"--ui-sleeve-stack-shadow": "0 16px 28px -18px rgb(0 0 0 / 0.6)",
										}),
									]}
								>
									<SleeveStack.Disc>
										<Vinyl disc={record} />
									</SleeveStack.Disc>
									<SleeveStack.Sleeve>
										<Sleeve disc={record} lettering />
									</SleeveStack.Sleeve>
								</SleeveStack>
								<SpecimenLabel style={labelKey("records")}>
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
						<SleeveStack
							data-slot="curio-record-sleeve"
							mix={[raw({ "--ui-sleeve-stack-pull": "38%" })]}
						>
							<SleeveStack.Disc>
								<Vinyl disc={record} />
							</SleeveStack.Disc>
							<SleeveStack.Sleeve>
								<Sleeve disc={record} lettering />
							</SleeveStack.Sleeve>
						</SleeveStack>
						<SpecimenLabel style={labelKey("records")}>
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
						<section data-slot="curio-tracklist">
							<TrackList
								columns={{ note: true }}
								aria-label="Tracklist with Noor's notes"
								mix={[
									raw({
										"--ui-track-list-note-fg": "var(--curio-annotate)",
										"--ui-track-list-note-font-family": SERIF,
										"--ui-track-list-note-font-size": "1rem",
										"--ui-track-list-note-rule-color": "var(--curio-records)",
										"--ui-track-list-side-font-family": DISPLAY,
										"--ui-track-list-side-font-size": "2rem",
										"--ui-track-list-side-font-weight": "850",
										"--ui-track-list-side-fg": "var(--curio-ink)",
										"--ui-track-list-side-rule-color": "var(--curio-ink)",
									}),
								]}
							>
								{record.sides.map((side) => (
									<TrackList.Side side={side.name}>
										<TrackList.SideHeader
											seconds={side.tracks.reduce((sum, track) => sum + track.seconds, 0)}
										>
											Side {side.name}
										</TrackList.SideHeader>
										{side.tracks.map((track, index) => (
											<TrackList.Row>
												<TrackList.Index index={index + 1} />
												<TrackList.Main>
													<TrackList.Title>{track.title}</TrackList.Title>
												</TrackList.Main>
												<TrackList.Duration seconds={track.seconds} />
												<TrackList.Trailing />
												{track.note === undefined ? null : (
													<TrackList.Note>{track.note}</TrackList.Note>
												)}
											</TrackList.Row>
										))}
									</TrackList.Side>
								))}
							</TrackList>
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
