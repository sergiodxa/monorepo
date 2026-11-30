/**
 * The Garden: notes planted by maturity, shown as a map of the paths between them and as
 * three beds of labelled stakes, and a note page whose inline links lead to its neighbours
 * with the notes that link back to it listed underneath.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";

import type { GardenNote, Stage } from "~/resources/views/demo-personal/fennel-lane/writing";

import { longDate } from "~/resources/views/demo-personal/fennel-lane/content";
import { annotation, RoomPlate, Trail } from "~/resources/views/demo-personal/fennel-lane/frame";
import {
	Band,
	inlineLink,
	prose,
	RoomFilters,
} from "~/resources/views/demo-personal/fennel-lane/parts";
import {
	ESSAYS,
	linksFrom,
	linksTo,
	NOTES,
	parseRuns,
	STAGES,
} from "~/resources/views/demo-personal/fennel-lane/writing";

/** The stages from first planted to settled. */
const STAGE_KEYS = Object.keys(STAGES) as Stage[];

/** What each stage means, written on the bed's sign. */
const STAGE_NOTES: Record<Stage, string> = {
	seedling: "Just planted. Probably wrong somewhere.",
	budding: "Tended a few times; holding up.",
	evergreen: "Survived a year of being useful.",
};

/** Where each note is planted on the garden map, in its 600 by 340 box. */
const PLOTS: Record<string, { x: number; y: number }> = {
	"index-cards": { x: 300, y: 140 },
	"spaced-practice": { x: 150, y: 70 },
	"portuguese-verbs": { x: 96, y: 196 },
	signatures: { x: 456, y: 72 },
	"grain-direction": { x: 512, y: 214 },
	"levain-hydration": { x: 380, y: 262 },
	"small-web": { x: 190, y: 262 },
};

/**
 * Reads the stage a query narrows the garden to.
 *
 * @returns The stage, or `null` for the whole garden.
 */
function readStage(query: URLSearchParams): Stage | null {
	let value = query.get("stage");
	return STAGE_KEYS.find((stage) => stage === value) ?? null;
}

namespace GardenPage {
	export interface Props {
		href: (page?: string) => string;
		query: URLSearchParams;
	}
}

/** The Garden's index: the map of paths between notes, then the beds by stage. */
export function GardenPage(handle: Handle<GardenPage.Props>) {
	return () => {
		let { href, query } = handle.props;
		let stage = readStage(query);
		let beds = STAGE_KEYS.filter((key) => stage === null || key === stage);
		return (
			<>
				<RoomPlate slug="garden">
					<RoomFilters
						label="Notes by how grown they are"
						filters={[
							{
								label: "The whole garden",
								href: href("garden"),
								count: NOTES.length,
								current: stage === null,
							},
							...STAGE_KEYS.map((key) => ({
								label: STAGES[key],
								href: `${href("garden")}?stage=${key}`,
								count: NOTES.filter((note) => note.stage === key).length,
								current: stage === key,
							})),
						]}
					/>
				</RoomPlate>
				<Band label="Paths between the notes">
					<GardenMap href={href} stage={stage} />
				</Band>
				<Band label="The beds">
					<div
						mix={[
							raw({
								display: "grid",
								gap: "2rem",
								"@media (min-width: 56rem)": {
									gridTemplateColumns: `repeat(${beds.length}, minmax(0, 1fr))`,
								},
							}),
						]}
					>
						{beds.map((key) => (
							<section aria-labelledby={`bed-${key}`} data-slot={`fennel-lane-bed-${key}`}>
								<h2
									id={`bed-${key}`}
									mix={[
										raw({
											margin: 0,
											fontSize: "1.5rem",
											display: "flex",
											alignItems: "center",
											gap: "0.6rem",
										}),
									]}
								>
									<StageGlyph stage={key} size={26} />
									{STAGES[key]}
								</h2>
								<p
									mix={[
										raw({
											margin: "0.25rem 0 1rem",
											fontStyle: "italic",
											fontFamily: "var(--fl-serif)",
											color: "var(--ui-neutral-fg-muted)",
										}),
									]}
								>
									{STAGE_NOTES[key]}
								</p>
								<ul
									mix={[
										raw({
											listStyle: "none",
											margin: 0,
											padding: "1rem",
											display: "grid",
											gap: "0.85rem",
											backgroundColor:
												"light-dark(oklch(0.52 0.06 55 / 0.16), oklch(0.3 0.03 55 / 0.6))",
											borderBlockEnd:
												"10px solid light-dark(oklch(0.55 0.06 55), oklch(0.35 0.04 55))",
											borderRadius: "0.25rem 0.25rem 0 0",
										}),
									]}
								>
									{NOTES.filter((note) => note.stage === key).map((note) => (
										<li>
											<Stake note={note} href={href(`garden/${note.slug}`)} />
										</li>
									))}
								</ul>
							</section>
						))}
					</div>
				</Band>
			</>
		);
	};
}

/** A note as a plant label pushed into the bed: its title, and when it was last tended. */
function Stake(handle: Handle<{ note: GardenNote; href: string }>) {
	return () => {
		let { href, note } = handle.props;
		return (
			<article
				mix={[
					raw({
						position: "relative",
						padding: "0.8rem 1rem 0.8rem 1.15rem",
						backgroundColor: "light-dark(oklch(0.985 0.008 100), oklch(0.27 0.02 128))",
						clipPath:
							"polygon(0 0, calc(100% - 0.9rem) 0, 100% 50%, calc(100% - 0.9rem) 100%, 0 100%)",
						borderInlineStart: "4px solid var(--room-accent)",
						"&:has(a:focus-visible)": { outline: "3px solid var(--ui-brand-ring)" },
					}),
				]}
			>
				<a
					href={href}
					mix={[
						raw({
							fontFamily: "var(--fl-serif)",
							fontSize: "1.1rem",
							lineHeight: 1.3,
							color: "var(--ui-neutral-fg-emphasis)",
							textDecoration: "none",
							outline: "none",
							"&::after": { content: '""', position: "absolute", inset: 0 },
							"&:hover": { textDecoration: "underline" },
						}),
					]}
				>
					{note.title}
				</a>
				<p
					mix={[
						annotation(),
						raw({ margin: "0.35rem 0 0", fontSize: "0.62rem", color: "var(--room-ink)" }),
					]}
				>
					Tended {longDate(note.tended)}
				</p>
			</article>
		);
	};
}

namespace GardenMap {
	export interface Props {
		href: (page?: string) => string;
		stage: Stage | null;
	}
}

/**
 * The garden from above: every note where it is planted, a path for every link between two
 * notes, and the stage each has reached. Notes outside a chosen stage fade back.
 */
function GardenMap(handle: Handle<GardenMap.Props>) {
	return () => {
		let { href, stage } = handle.props;
		let paths = NOTES.flatMap((note) =>
			linksFrom(note)
				.filter(
					(target) =>
						note.slug < target.slug || !linksFrom(target).some((back) => back.slug === note.slug),
				)
				.map((target) => ({ from: PLOTS[note.slug]!, to: PLOTS[target.slug]! })),
		);
		return (
			<figure data-slot="fennel-lane-garden-map" mix={[raw({ margin: 0 })]}>
				<svg
					viewBox="0 0 600 340"
					role="group"
					aria-label="A map of the garden. Each note is a link; paths join notes that link to each other."
					mix={[
						raw({
							display: "block",
							inlineSize: "100%",
							blockSize: "auto",
							backgroundColor: "light-dark(oklch(0.93 0.035 128), oklch(0.26 0.03 130))",
							backgroundImage: "radial-gradient(circle, var(--room-line) 1px, transparent 1.4px)",
							backgroundSize: "14px 14px",
							borderRadius: "0.25rem",
							"& .fl-plot-label": {
								fill: "var(--ui-neutral-fg-emphasis)",
								fontFamily: "var(--fl-serif)",
								fontSize: "15px",
								paintOrder: "stroke",
								stroke: "light-dark(oklch(0.93 0.035 128), oklch(0.26 0.03 130))",
								strokeWidth: "5px",
							},
							"@media (max-width: 40rem)": { "& .fl-plot-label": { fontSize: "19px" } },
							"& a": { outline: "none" },
							"& a:is(:hover, :focus-visible) .fl-plot-ring": { opacity: 1 },
							"& .fl-plot-ring": { opacity: 0 },
							"& a:hover .fl-plot-label": { textDecoration: "underline" },
						}),
					]}
				>
					{paths.map((path) => (
						<path
							d={`M${path.from.x} ${path.from.y} Q${(path.from.x + path.to.x) / 2} ${(path.from.y + path.to.y) / 2 - 30} ${path.to.x} ${path.to.y}`}
							fill="none"
							stroke="light-dark(oklch(0.62 0.06 70), oklch(0.5 0.04 70))"
							stroke-width="3"
							stroke-dasharray="1 7"
							stroke-linecap="round"
							aria-hidden="true"
						/>
					))}
					{NOTES.map((note) => {
						let plot = PLOTS[note.slug]!;
						let faded = stage !== null && note.stage !== stage;
						let words = note.title.split(" ");
						let half = Math.ceil(words.length / 2);
						return (
							<a
								href={href(`garden/${note.slug}`)}
								aria-label={`${note.title} (${STAGES[note.stage]})`}
							>
								<g opacity={faded ? "0.3" : "1"}>
									<circle
										class="fl-plot-ring"
										cx={String(plot.x)}
										cy={String(plot.y)}
										r="26"
										fill="none"
										stroke="var(--ui-brand-ring)"
										stroke-width="3"
										stroke-dasharray="5 4"
									/>
									<circle
										cx={String(plot.x)}
										cy={String(plot.y)}
										r="18"
										fill="light-dark(oklch(0.985 0.008 100), oklch(0.32 0.03 128))"
										stroke="var(--room-accent)"
										stroke-width="2"
									/>
									<g transform={`translate(${plot.x - 11} ${plot.y - 11})`}>
										<StageShape stage={note.stage} />
									</g>
									<text
										class="fl-plot-label"
										x={String(plot.x)}
										y={String(plot.y + 36)}
										text-anchor="middle"
										aria-hidden="true"
									>
										{words.slice(0, half).join(" ")}
									</text>
									<text
										class="fl-plot-label fl-plot-label-2"
										x={String(plot.x)}
										y={String(plot.y + 55)}
										text-anchor="middle"
										aria-hidden="true"
									>
										{words.slice(half).join(" ")}
									</text>
								</g>
							</a>
						);
					})}
				</svg>
				<figcaption
					mix={[
						raw({
							marginBlockStart: "0.6rem",
							fontStyle: "italic",
							fontFamily: "var(--fl-serif)",
							color: "var(--ui-neutral-fg-muted)",
							fontSize: "0.95rem",
						}),
					]}
				>
					The dotted paths are links between notes. Follow one, or pick a bed below.
				</figcaption>
			</figure>
		);
	};
}

/** The shape of a stage inside a 22 by 22 box: a sprout, a bud, or a small tree. */
function StageShape(handle: Handle<{ stage: Stage }>) {
	return () => {
		let ink = "var(--room-ink)";
		if (handle.props.stage === "seedling") {
			return (
				<g aria-hidden="true" fill="none" stroke={ink} stroke-width="2" stroke-linecap="round">
					<path d="M11 20 V11" />
					<path
						d="M11 13 C6 13 4 9 5 6 C9 6 11 9 11 13 Z M11 11 C15 11 18 8 17 5 C13 5 11 8 11 11 Z"
						fill="var(--room-accent)"
					/>
				</g>
			);
		}
		if (handle.props.stage === "budding") {
			return (
				<g aria-hidden="true" stroke={ink} stroke-width="2" stroke-linecap="round">
					<path d="M11 20 V12" fill="none" />
					<path d="M11 13 C7 12 6 7 11 3 C16 7 15 12 11 13 Z" fill="var(--room-accent)" />
					<path d="M11 17 C8 17 6 15 6 13 M11 16 C14 16 16 14 16 12" fill="none" />
				</g>
			);
		}
		return (
			<g aria-hidden="true" stroke={ink} stroke-width="2" stroke-linejoin="round">
				<path d="M11 2 L18 13 H14 L19 19 H3 L8 13 H4 Z" fill="var(--room-accent)" />
				<path d="M11 19 V21" fill="none" />
			</g>
		);
	};
}

/** A stage's shape as an inline icon beside text. */
function StageGlyph(handle: Handle<{ stage: Stage; size: number }>) {
	return () => (
		<svg
			viewBox="0 0 22 22"
			width={String(handle.props.size)}
			height={String(handle.props.size)}
			aria-hidden="true"
		>
			<StageShape stage={handle.props.stage} />
		</svg>
	);
}

namespace NotePage {
	export interface Props {
		note: GardenNote;
		href: (page?: string) => string;
	}
}

/** One note: its growth stage and dates, its text with links to neighbours, and what links back. */
export function NotePage(handle: Handle<NotePage.Props>) {
	return () => {
		let { href, note } = handle.props;
		let outgoing = linksFrom(note);
		let incoming = linksTo(note);
		let essays = ESSAYS.filter((essay) => essay.notes.includes(note.slug));
		return (
			<>
				<RoomPlate
					slug="garden"
					title={note.title}
					trail={<Trail href={href} slug="garden" />}
					lede={
						<p
							mix={[
								raw({
									margin: 0,
									display: "flex",
									alignItems: "center",
									flexWrap: "wrap",
									gap: "0.4rem 0.75rem",
								}),
							]}
						>
							<span
								data-slot="fennel-lane-stage"
								mix={[
									annotation(),
									raw({
										display: "inline-flex",
										alignItems: "center",
										gap: "0.4rem",
										padding: "0.3rem 0.7rem 0.3rem 0.45rem",
										borderRadius: "999px",
										backgroundColor: "light-dark(oklch(1 0 0 / 0.6), oklch(0 0 0 / 0.25))",
										border: "1px solid var(--room-line)",
										color: "var(--room-ink)",
									}),
								]}
							>
								<StageGlyph stage={note.stage} size={18} />
								{STAGES[note.stage]}
							</span>
							<span
								mix={[
									raw({
										fontStyle: "italic",
										fontSize: "1rem",
										color: "var(--ui-neutral-fg-muted)",
									}),
								]}
							>
								Planted {longDate(note.planted)}, last tended {longDate(note.tended)}
							</span>
						</p>
					}
				/>
				<Band>
					<div
						mix={[
							raw({
								display: "grid",
								gap: "3rem",
								"@media (min-width: 60rem)": {
									gridTemplateColumns: "minmax(0, 38rem) minmax(0, 18rem)",
									justifyContent: "space-between",
								},
							}),
						]}
					>
						<article data-slot="fennel-lane-note" mix={[prose()]}>
							{note.body.map((paragraph) => (
								<p>
									{parseRuns(paragraph).map((run) =>
										run.to === undefined ? (
											run.text
										) : (
											<a
												href={href(`garden/${run.to}`)}
												mix={[
													inlineLink(),
													raw({ textDecorationStyle: "dotted", textDecorationThickness: "2px" }),
												]}
											>
												{run.text}
											</a>
										),
									)}
								</p>
							))}
						</article>
						<aside
							aria-label="Neighbouring notes"
							mix={[raw({ display: "grid", alignContent: "start", gap: "1.75rem" })]}
						>
							<NoteList
								title="Paths out of this note"
								notes={outgoing}
								href={href}
								empty="No paths out yet."
							/>
							<div data-slot="fennel-lane-backlinks">
								<NoteList
									title="Linked from"
									notes={incoming}
									href={href}
									empty="Nothing links here yet. It is a quiet corner."
								/>
							</div>
							{essays.length === 0 ? null : (
								<div>
									<h2
										mix={[
											annotation(),
											raw({ margin: 0, fontFamily: "var(--fl-sans)", color: "var(--room-ink)" }),
										]}
									>
										Grew into essays
									</h2>
									<ul
										mix={[
											raw({
												listStyle: "none",
												margin: "0.6rem 0 0",
												padding: 0,
												display: "grid",
												gap: "0.5rem",
											}),
										]}
									>
										{essays.map((essay) => (
											<li mix={[raw({ fontFamily: "var(--fl-serif)", lineHeight: 1.4 })]}>
												<a href={href(`study/${essay.slug}`)} mix={[inlineLink()]}>
													{essay.title}
												</a>
											</li>
										))}
									</ul>
								</div>
							)}
						</aside>
					</div>
				</Band>
			</>
		);
	};
}

namespace NoteList {
	export interface Props {
		title: string;
		notes: readonly GardenNote[];
		href: (page?: string) => string;
		/** What the list says when no note is in it. */
		empty: string;
	}
}

/** A titled list of garden notes, each with its stage, or a line saying there are none. */
function NoteList(handle: Handle<NoteList.Props>) {
	return () => {
		let { empty, href, notes, title } = handle.props;
		return (
			<div>
				<h2
					mix={[
						annotation(),
						raw({ margin: 0, fontFamily: "var(--fl-sans)", color: "var(--room-ink)" }),
					]}
				>
					{title}
				</h2>
				{notes.length === 0 ? (
					<p
						mix={[
							raw({
								margin: "0.6rem 0 0",
								fontStyle: "italic",
								fontFamily: "var(--fl-serif)",
								color: "var(--ui-neutral-fg-muted)",
							}),
						]}
					>
						{empty}
					</p>
				) : (
					<ul
						mix={[
							raw({
								listStyle: "none",
								margin: "0.6rem 0 0",
								padding: 0,
								display: "grid",
								gap: "0.6rem",
							}),
						]}
					>
						{notes.map((other) => (
							<li
								mix={[
									raw({
										display: "grid",
										gridTemplateColumns: "1.25rem minmax(0, 1fr)",
										gap: "0.5rem",
										alignItems: "start",
										fontFamily: "var(--fl-serif)",
										lineHeight: 1.4,
									}),
								]}
							>
								<StageGlyph stage={other.stage} size={20} />
								<a href={href(`garden/${other.slug}`)} mix={[inlineLink()]}>
									{other.title}
								</a>
							</li>
						))}
					</ul>
				)}
			</div>
		);
	};
}
