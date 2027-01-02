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
import { Backlinks, GrowthStage, LinkGraph } from "@sdxc/ui/blog";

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
									<GrowthStage stage={key} variant="plain" mix={[stageInk("26px")]} />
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

/** Every link one note makes to another, which the garden map draws as its paths. */
const PATHS: readonly LinkGraph.Link[] = NOTES.flatMap((note) =>
	linksFrom(note).map((target) => ({ from: note.slug, to: target.slug })),
);

/** The meadow the garden map is drawn on, a pale green ground in either scheme. */
const MEADOW = "light-dark(oklch(0.93 0.035 128), oklch(0.26 0.03 130))";

/**
 * The garden from above: every note where it is planted, a path for every link between two
 * notes, and the stage each has reached. Notes outside a chosen stage fade back.
 */
function GardenMap(handle: Handle<GardenMap.Props>) {
	return () => {
		let { href, stage } = handle.props;
		return (
			<figure data-slot="fennel-lane-garden-map" mix={[raw({ margin: 0 })]}>
				<LinkGraph
					items={NOTES}
					links={PATHS}
					idOf={(note) => note.slug}
					positionOf={(note) => PLOTS[note.slug]}
					width={600}
					height={340}
					aria-label="A map of the garden. Each note is a link; paths join notes that link to each other."
					mix={[
						raw({
							"--ui-link-graph-bg": `radial-gradient(circle, var(--room-line) 1px, transparent 1.4px) 0 0 / 14px 14px, ${MEADOW}`,
							"--ui-link-graph-edge-color": "light-dark(oklch(0.62 0.06 70), oklch(0.5 0.04 70))",
							"--ui-link-graph-node-bg": "light-dark(oklch(0.985 0.008 100), oklch(0.32 0.03 128))",
							"--ui-link-graph-node-border-color": "var(--room-accent)",
							"--ui-link-graph-label-font-family": "var(--fl-serif)",
							"--ui-link-graph-label-halo": MEADOW,
							"& svg": { borderRadius: "0.25rem" },
						}),
					]}
				>
					{(note) => (
						<LinkGraph.Node
							href={href(`garden/${note.slug}`)}
							aria-label={`${note.title} (${STAGES[note.stage]})`}
							faded={stage !== null && note.stage !== stage}
						>
							<LinkGraph.Glyph>
								<GrowthStage stage={note.stage} variant="plain" mix={[stageInk("22px")]} />
							</LinkGraph.Glyph>
							<LinkGraph.Label mix={[raw({ fontWeight: 400 })]}>{note.title}</LinkGraph.Label>
						</LinkGraph.Node>
					)}
				</LinkGraph>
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

/**
 * Draws a stage's glyph in the garden's own colours at a given size: the sprout, bud or tree
 * filled in the room's accent and outlined in its ink.
 */
function stageInk(size: string) {
	return raw({
		"--ui-growth-stage-accent": "var(--room-accent)",
		"--ui-growth-stage-ink": "var(--room-ink)",
		"--ui-growth-stage-glyph-size": size,
	});
}

/**
 * A list of neighbouring notes or essays in the garden's lettering: a small-capital title in
 * the room's ink, serif links underlined in its accent, and an italic line when it is empty.
 */
function neighbours() {
	return raw({
		"--ui-backlinks-title-fg": "var(--room-ink)",
		"--ui-backlinks-title-font-family": "var(--fl-sans)",
		"--ui-backlinks-title-font-size": "0.72rem",
		"--ui-backlinks-title-letter-spacing": "0.16em",
		"--ui-backlinks-link-font-family": "var(--fl-serif)",
		"--ui-backlinks-link-fg": "inherit",
		"--ui-backlinks-link-decoration-color": "var(--room-accent)",
		"--ui-backlinks-gap": "0.6rem",
		"& [data-slot='backlinks-empty']": { fontFamily: "var(--fl-serif)" },
	});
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
							<GrowthStage
								stage={note.stage}
								data-slot="fennel-lane-stage"
								mix={[
									annotation(),
									stageInk("18px"),
									raw({
										"--ui-growth-stage-bg": "light-dark(oklch(1 0 0 / 0.6), oklch(0 0 0 / 0.25))",
										"--ui-growth-stage-border-color": "var(--room-line)",
										"--ui-growth-stage-fg": "var(--room-ink)",
										"--ui-growth-stage-font-family": "var(--fl-sans)",
										"--ui-growth-stage-font-size": "0.72rem",
										fontWeight: 600,
									}),
								]}
							>
								{STAGES[note.stage]}
							</GrowthStage>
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
							<Backlinks
								items={outgoing}
								renderItem={(other) => <Neighbour note={other} href={href} />}
								mix={[neighbours()]}
							>
								<Backlinks.Title>Paths out of this note</Backlinks.Title>
								<Backlinks.Empty>No paths out yet.</Backlinks.Empty>
							</Backlinks>
							<Backlinks
								items={incoming}
								renderItem={(other) => <Neighbour note={other} href={href} />}
								data-slot="fennel-lane-backlinks"
								mix={[neighbours()]}
							>
								<Backlinks.Title>Linked from</Backlinks.Title>
								<Backlinks.Empty>Nothing links here yet. It is a quiet corner.</Backlinks.Empty>
							</Backlinks>
							{essays.length === 0 ? null : (
								<Backlinks
									items={essays}
									renderItem={(essay) => (
										<Backlinks.Item>
											<Backlinks.Link href={href(`study/${essay.slug}`)}>
												{essay.title}
											</Backlinks.Link>
										</Backlinks.Item>
									)}
									mix={[neighbours()]}
								>
									<Backlinks.Title>Grew into essays</Backlinks.Title>
								</Backlinks>
							)}
						</aside>
					</div>
				</Band>
			</>
		);
	};
}

/** A neighbouring note in a list beside the one being read: its stage, then its title. */
function Neighbour(handle: Handle<{ note: GardenNote; href: (page?: string) => string }>) {
	return () => {
		let { href, note } = handle.props;
		return (
			<Backlinks.Item>
				<GrowthStage stage={note.stage} variant="plain" mix={[stageInk("20px")]} />
				<Backlinks.Link href={href(`garden/${note.slug}`)}>{note.title}</Backlinks.Link>
			</Backlinks.Item>
		);
	};
}
