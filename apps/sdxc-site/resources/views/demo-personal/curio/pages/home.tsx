/**
 * The cabinet's front wall: Noor's greeting beside a pinned "now" note, then one object from
 * every drawer taped up at its own size and angle like a scrapbook, the nine drawers as a
 * cabinet front, and the last objects to enter the register.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { media, motionSafe } from "@sdxc/u/responsive";
import { focusVisible, hover, when } from "@sdxc/u/state";

import type { DemoPersonalContext } from "~/resources/views/demo-personal";

import type { CollectionId } from "../data/collections";

import { BoxArt, KeyArt, Photo, Poster, Sleeve, Vinyl } from "../art";
import { PlottingChart } from "../chart";
import { CATALOGUE, findAccession, register } from "../data/catalogue";
import { COLLECTIONS, collection, labelDate } from "../data/collections";
import { FILMS } from "../data/films";
import { GAMES } from "../data/games";
import { JOURNEYS } from "../data/journeys";
import { KEYS } from "../data/keys";
import { SUBJECTS } from "../data/learning";
import { ALBUMS } from "../data/photographs";
import { RECORDS } from "../data/records";
import { PROJECTS } from "../data/workbench";
import { PIECES } from "../data/writing";
import {
	column,
	pathHref,
	display,
	mono,
	objectLink,
	Pinned,
	quietLink,
	SERIF,
	Stamp,
	Tape,
	tint,
} from "../parts";

namespace HomePage {
	export interface Props {
		context: DemoPersonalContext;
	}
}

/** The front wall, top to bottom: greeting, scrapbook, cabinet front, register. */
export function HomePage(handle: Handle<HomePage.Props>) {
	return () => {
		let { context } = handle.props;
		return (
			<>
				<Greeting context={context} />
				<Wall context={context} />
				<CabinetFront context={context} />
				<Recent context={context} />
			</>
		);
	};
}

/** The greeting: a mono dateline, the headline, a paragraph, and the pinned "now" note. */
function Greeting(handle: Handle<HomePage.Props>) {
	return () => {
		let { href } = handle.props.context;
		let latest = register()[0]!;
		return (
			<section
				aria-labelledby="curio-hello"
				mix={[
					column(),
					raw({
						display: "grid",
						gap: "2.5rem",
						paddingBlock: "clamp(2.5rem, 6vw, 5rem) clamp(2rem, 5vw, 4rem)",
						alignItems: "start",
					}),
					media(
						"(min-width: 60rem)",
						raw({ gridTemplateColumns: "minmax(0, 1.7fr) minmax(16rem, 1fr)" }),
					),
				]}
			>
				<div mix={[vstack({ gap: 5, align: "start" })]}>
					<span mix={[mono()]}>
						Rotterdam · {CATALOGUE.length} objects in {COLLECTIONS.length} drawers · open to
						visitors
					</span>
					<h1
						id="curio-hello"
						mix={[display("clamp(3.2rem, 9.5vw, 8.4rem)"), raw({ letterSpacing: "-0.055em" })]}
					>
						Things I love,{" "}
						<span
							mix={[
								raw({
									fontFamily: SERIF,
									fontStyle: "italic",
									fontWeight: 400,
									letterSpacing: "-0.02em",
									color: "var(--curio-records)",
								}),
							]}
						>
							labelled
						</span>{" "}
						&amp; kept.
					</h1>
					<p
						mix={[
							raw({
								margin: 0,
								maxInlineSize: "36rem",
								fontSize: "clamp(1.05rem, 1.5vw, 1.25rem)",
								lineHeight: 1.55,
								textWrap: "pretty",
							}),
						]}
					>
						I'm Noor Achterberg. I tune pianos for a living and collect everything else: half-frame
						photographs, records with flat notes, keys that open nothing, the honest hours I've
						given to games. Every object has a drawer, a number and a label. Pull any drawer.
					</p>
					<a
						href={pathHref(href, latest.path)}
						mix={[hstack({ gap: 3, align: "center" }), quietLink(), raw({ flexWrap: "wrap" })]}
					>
						<Stamp>Newest</Stamp>
						<span mix={[mono()]}>
							{latest.number} · {latest.title} · {labelDate(latest.added)}
						</span>
					</a>
				</div>
				<NowNote href={href("now")} />
			</section>
		);
	};
}

namespace NowNote {
	export interface Props {
		href: string;
	}
}

/** The pinned "now" note: lined paper, taped, a few lines of what this month holds. */
function NowNote(handle: Handle<NowNote.Props>) {
	return () => (
		<Pinned
			tilt={2.5}
			mix={[raw({ justifySelf: "end", inlineSize: "100%", maxInlineSize: "22rem" })]}
		>
			<Tape at="top" />
			<a
				href={handle.props.href}
				data-slot="curio-now-note"
				mix={[
					objectLink(),
					raw({
						padding: "1.6rem 1.3rem 1.3rem",
						backgroundColor: "var(--curio-paper)",
						backgroundImage:
							"repeating-linear-gradient(transparent 0 1.55rem, var(--curio-rule) 1.55rem calc(1.55rem + 1px))",
						backgroundPositionY: "2.6rem",
						boxShadow: "0 18px 30px -22px rgb(0 0 0 / 0.55)",
					}),
				]}
			>
				<span mix={[mono(), raw({ color: "var(--curio-records)", fontWeight: 700 })]}>
					Now · November 2026
				</span>
				<ul
					mix={[
						raw({
							margin: "0.6rem 0 0",
							paddingInlineStart: "1.1rem",
							fontFamily: SERIF,
							fontStyle: "italic",
							fontSize: "1.08rem",
							lineHeight: "1.55rem",
						}),
					]}
				>
					<li>Long bows on the cello, ten minutes a day.</li>
					<li>Logging ships' horns from the balcony.</li>
					<li>Winter in the lighthouse game.</li>
					<li>Losing at Cartographer's Tea, 71st time.</li>
				</ul>
				<span mix={[mono("0.66rem"), raw({ display: "block", marginBlockStart: "0.8rem" })]}>
					Read the whole page →
				</span>
			</a>
		</Pinned>
	);
}

/** Where a piece sits on the wall at each width, and how far it drops below its row. */
interface Placement {
	/** Columns on the 12-column wall, as `grid-column`. */
	wide: string;
	/** Columns on the 6-column wall a tablet gets. */
	mid: string;
	/** Space above the piece on the wide wall, which staggers the rows. */
	drop?: string;
	tilt: number;
}

namespace WallPiece {
	export interface Props {
		collection: CollectionId;
		href: string;
		place: Placement;
		/** Which corner the tape holds; none for a piece that stands on its own. */
		tape?: "top" | "start" | "end";
		children: RemixNode;
	}
}

/**
 * One object pinned to the wall: placed and tilted, taped, and captioned with its drawer, the
 * whole piece one link. On a phone the pieces alternate sides so the column still looks hung.
 */
function WallPiece(handle: Handle<WallPiece.Props>) {
	return () => {
		let { children, collection: id, href, place, tape } = handle.props;
		let entry = collection(id);
		return (
			<li
				mix={[
					raw({ listStyle: "none", inlineSize: "92%" }),
					when("&:nth-child(even)", raw({ justifySelf: "end" })),
					media(
						"(min-width: 40rem)",
						raw({ inlineSize: "auto", justifySelf: "stretch", gridColumn: place.mid }),
					),
					media(
						"(min-width: 64rem)",
						raw({ gridColumn: place.wide, marginBlockStart: place.drop ?? "0" }),
					),
				]}
			>
				<Pinned tilt={place.tilt} data-slot={`curio-wall-${id}`}>
					{tape === undefined ? null : <Tape at={tape} />}
					<a href={href} mix={[objectLink(), vstack({ gap: 2.5, align: "stretch" })]}>
						{children}
						<span mix={[hstack({ gap: 2, align: "center" }), mono("0.66rem")]}>
							<span
								aria-hidden="true"
								mix={[
									raw({
										display: "grid",
										placeItems: "center",
										inlineSize: "1.2rem",
										blockSize: "1.2rem",
										backgroundColor: tint(id),
										color: "var(--curio-on-key)",
										fontWeight: 700,
									}),
								]}
							>
								{entry.drawer}
							</span>
							{entry.label} →
						</span>
					</a>
				</Pinned>
			</li>
		);
	};
}

/**
 * The scrapbook wall: one object per drawer, each drawn in its own medium (a print, a
 * sleeve, a ticket, a parts tag), on a 12-column grid that drops and tilts every piece.
 */
function Wall(handle: Handle<HomePage.Props>) {
	return () => {
		let { href } = handle.props.context;
		let album = ALBUMS[1]!;
		let record = RECORDS[2]!;
		let key = KEYS[0]!;
		let film = FILMS[0]!;
		let game = GAMES[0]!;
		let piece = PIECES[3]!;
		let project = PROJECTS[2]!;
		return (
			<section
				aria-labelledby="curio-wall-title"
				data-slot="curio-wall"
				mix={[column(), raw({ paddingBlock: "1rem 4rem" })]}
			>
				<h2
					id="curio-wall-title"
					mix={[
						mono(),
						raw({ margin: "0 0 2rem", display: "flex", gap: "1rem", alignItems: "center" }),
					]}
				>
					On the wall this month
					<span
						aria-hidden="true"
						mix={[raw({ flex: 1, blockSize: "1px", backgroundColor: "var(--curio-ink)" })]}
					/>
				</h2>
				<ul
					mix={[
						raw({ margin: 0, padding: 0, display: "grid", gap: "2.5rem", alignItems: "start" }),
						media(
							"(min-width: 40rem)",
							raw({ gridTemplateColumns: "repeat(6, minmax(0, 1fr))", gap: "2.5rem 2rem" }),
						),
						media(
							"(min-width: 64rem)",
							raw({ gridTemplateColumns: "repeat(12, minmax(0, 1fr))", gap: "1.5rem 2.25rem" }),
						),
					]}
				>
					<WallPiece
						collection="photographs"
						href={href(`photographs/${album.slug}`)}
						place={{ wide: "1 / 5", mid: "1 / 4", tilt: -2.5, drop: "1rem" }}
						tape="top"
					>
						<Polaroid caption={`${album.title}, ’${String(album.year).slice(2)}`}>
							<Photo
								frame={album.frames[1]!}
								palette={album.palette}
								label={album.frames[1]!.caption}
							/>
						</Polaroid>
					</WallPiece>
					<WallPiece
						collection="records"
						href={href(`records/${record.slug}`)}
						place={{ wide: "5 / 10", mid: "4 / 7", tilt: 1.5 }}
					>
						<div
							mix={[
								raw({
									position: "relative",
									inlineSize: "72%",
									aspectRatio: "1",
									marginInlineEnd: "28%",
								}),
							]}
						>
							<div
								mix={[
									raw({ position: "absolute", inset: "3%", translate: "34% 0" }),
									motionSafe(
										raw({
											transition: "translate 500ms cubic-bezier(.3,.7,.4,1), rotate 900ms ease",
										}),
									),
									when(
										":is(a:hover, a:focus-visible) &",
										raw({ translate: "40% 0", rotate: "40deg" }),
									),
								]}
							>
								<Vinyl disc={record} />
							</div>
							<div
								mix={[
									raw({ position: "relative", boxShadow: "0 16px 30px -18px rgb(0 0 0 / 0.6)" }),
								]}
							>
								<Sleeve disc={record} lettering />
							</div>
						</div>
						<span mix={[raw({ fontFamily: SERIF, fontStyle: "italic", fontSize: "1.05rem" })]}>
							{record.title}, {record.artist}. One euro, no sleeve.
						</span>
					</WallPiece>
					<WallPiece
						collection="keys"
						href={href(`keys/${key.slug}`)}
						place={{ wide: "10 / 13", mid: "1 / 3", tilt: 4, drop: "3rem" }}
						tape="end"
					>
						<div
							mix={[
								raw({
									padding: "1.4rem 1rem 1rem",
									backgroundColor: "var(--curio-paper)",
									border: "1px solid var(--curio-rule)",
								}),
							]}
						>
							<KeyArt item={key} />
							<span
								mix={[
									mono("0.66rem"),
									raw({ display: "block", marginBlockStart: "0.75rem", fontWeight: 700 }),
								]}
							>
								{findAccession("keys", key.slug)?.number} · {key.name}
							</span>
							<span mix={[mono("0.62rem"), raw({ color: "var(--curio-muted)" })]}>
								{key.length} mm · brass · {key.era}
							</span>
						</div>
					</WallPiece>
					<WallPiece
						collection="journeys"
						href={href("journeys")}
						place={{ wide: "1 / 7", mid: "3 / 7", tilt: -1 }}
						tape="start"
					>
						<div mix={[raw({ boxShadow: "0 16px 30px -22px rgb(0 0 0 / 0.6)" })]}>
							<PlottingChart
								journeys={JOURNEYS}
								hrefFor={(slug) => href(`journeys/${slug}`)}
								compact
							/>
						</div>
						<span mix={[raw({ fontFamily: SERIF, fontStyle: "italic", fontSize: "1.05rem" })]}>
							{JOURNEYS.length} journeys, plotted from home. Day-by-day journals inside.
						</span>
					</WallPiece>
					<WallPiece
						collection="films"
						href={href(`films/${film.slug}`)}
						place={{ wide: "7 / 11", mid: "1 / 5", tilt: 2, drop: "2.5rem" }}
					>
						<Ticket film={film} number={findAccession("films", film.slug)?.number ?? ""} />
					</WallPiece>
					<WallPiece
						collection="games"
						href={href(`games/${game.slug}`)}
						place={{ wide: "11 / 13", mid: "5 / 7", tilt: -3.5, drop: "0.5rem" }}
						tape="top"
					>
						<div
							mix={[
								raw({ boxShadow: "0 16px 28px -18px rgb(0 0 0 / 0.6)", maxInlineSize: "15rem" }),
							]}
						>
							<BoxArt game={game} />
						</div>
						<span
							mix={[
								mono("0.66rem"),
								raw({
									display: "flex",
									justifyContent: "space-between",
									maxInlineSize: "15rem",
									padding: "0.4rem 0.5rem",
									backgroundColor: "var(--curio-ink)",
									color: "var(--curio-wall)",
								}),
							]}
						>
							<span>Slot 1 · Playing</span>
							<span>{game.played} h</span>
						</span>
					</WallPiece>
					<WallPiece
						collection="writing"
						href={href(`writing/${piece.slug}`)}
						place={{ wide: "1 / 5", mid: "1 / 4", tilt: -1.5, drop: "1rem" }}
						tape="top"
					>
						<div
							mix={[
								raw({
									padding: "1.5rem 1.3rem",
									backgroundColor: "var(--curio-paper)",
									border: "1px solid var(--curio-rule)",
									fontFamily: "var(--curio-mono)",
									fontSize: "0.82rem",
									lineHeight: 1.6,
									boxShadow: "0 14px 26px -20px rgb(0 0 0 / 0.5)",
								}),
							]}
						>
							<strong
								mix={[
									raw({
										display: "block",
										marginBlockEnd: "0.75rem",
										textTransform: "uppercase",
										letterSpacing: "0.04em",
									}),
								]}
							>
								{piece.title}
							</strong>
							<span>{piece.body[1]}</span>
						</div>
					</WallPiece>
					<WallPiece
						collection="learning"
						href={href("learning")}
						place={{ wide: "5 / 9", mid: "4 / 7", tilt: 1, drop: "3rem" }}
						tape="end"
					>
						<IndexCard />
					</WallPiece>
					<WallPiece
						collection="workbench"
						href={href(`workbench/${project.slug}`)}
						place={{ wide: "9 / 13", mid: "2 / 6", tilt: 3.5, drop: "0.5rem" }}
					>
						<PartsTag
							name={project.name}
							status="On the bench"
							itch={project.itch}
							number={findAccession("workbench", project.slug)?.number ?? ""}
						/>
					</WallPiece>
				</ul>
			</section>
		);
	};
}

namespace Polaroid {
	export interface Props {
		caption: string;
		children: RemixNode;
	}
}

/** An instant print: a square photograph in a white frame with a wide bottom margin. */
function Polaroid(handle: Handle<Polaroid.Props>) {
	return () => {
		let { caption, children } = handle.props;
		return (
			<div
				mix={[
					raw({
						padding: "0.75rem 0.75rem 0",
						backgroundColor: "oklch(0.985 0.006 85)",
						color: "oklch(0.2 0.01 255)",
						boxShadow: "0 18px 30px -20px rgb(0 0 0 / 0.6), 0 0 0 1px rgb(0 0 0 / 0.05)",
					}),
				]}
			>
				<div mix={[raw({ aspectRatio: "4 / 5", overflow: "hidden" })]}>{children}</div>
				<span
					mix={[
						raw({
							display: "block",
							paddingBlock: "0.8rem 1rem",
							fontFamily: SERIF,
							fontStyle: "italic",
							fontSize: "1.05rem",
							textAlign: "center",
						}),
					]}
				>
					{caption}
				</span>
			</div>
		);
	};
}

namespace Ticket {
	export interface Props {
		film: (typeof FILMS)[number];
		number: string;
	}
}

/** A cinema ticket stub: perforated edge, poster thumbnail, the film and when to watch it. */
function Ticket(handle: Handle<Ticket.Props>) {
	return () => {
		let { film, number } = handle.props;
		return (
			<div
				mix={[
					raw({
						display: "grid",
						gridTemplateColumns: "5.5rem 1fr",
						gap: "1rem",
						padding: "1rem 1.1rem",
						backgroundColor: "var(--curio-films)",
						color: "var(--curio-on-key)",
						maskImage:
							"radial-gradient(circle at 0 50%, transparent 0.7rem, #000 0.72rem), radial-gradient(circle at 100% 50%, transparent 0.7rem, #000 0.72rem)",
						maskComposite: "intersect",
						boxShadow: "0 14px 24px -18px rgb(0 0 0 / 0.6)",
					}),
				]}
			>
				<div mix={[raw({ aspectRatio: "2 / 3" })]}>
					<Poster film={film} />
				</div>
				<div
					mix={[
						vstack({ gap: 1.5, align: "start" }),
						raw({ borderInlineStart: "2px dashed currentColor", paddingInlineStart: "1rem" }),
					]}
				>
					<span mix={[mono("0.62rem")]}>Admit one · {number}</span>
					<span mix={[display("1.45rem")]}>{film.title}</span>
					<span mix={[mono("0.62rem")]}>
						{film.year} · {film.minutes} min
					</span>
					<span
						mix={[
							raw({
								fontFamily: SERIF,
								fontStyle: "italic",
								fontSize: "0.98rem",
								lineHeight: 1.35,
							}),
						]}
					>
						Watch it: {film.watchWhen}
					</span>
				</div>
			</div>
		);
	};
}

/** A ruled index card listing what Noor is learning, each with a pencil-thin progress line. */
function IndexCard() {
	return () => (
		<div
			mix={[
				raw({
					padding: "1.2rem 1.2rem 1rem",
					backgroundColor: "var(--curio-paper)",
					backgroundImage:
						"linear-gradient(var(--curio-records), var(--curio-records)), repeating-linear-gradient(transparent 0 1.9rem, oklch(0.62 0.12 255 / 0.35) 1.9rem calc(1.9rem + 1px))",
					backgroundSize: "100% 2px, 100% 100%",
					backgroundPosition: "0 2.6rem, 0 0.7rem",
					backgroundRepeat: "no-repeat, repeat",
					border: "1px solid var(--curio-rule)",
					boxShadow: "0 14px 26px -20px rgb(0 0 0 / 0.5)",
				}),
			]}
		>
			<span mix={[mono(), raw({ fontWeight: 700 })]}>Currently a beginner at</span>
			<ul mix={[raw({ listStyle: "none", margin: "1rem 0 0", padding: 0, display: "grid" })]}>
				{SUBJECTS.map((subject) => (
					<li
						mix={[
							raw({
								display: "grid",
								gridTemplateColumns: "1fr 5rem",
								alignItems: "center",
								blockSize: "1.9rem",
								gap: "0.75rem",
							}),
						]}
					>
						<span mix={[raw({ fontFamily: SERIF, fontStyle: "italic", fontSize: "1.05rem" })]}>
							{subject.name}
						</span>
						<span
							aria-label={`${subject.progress}% of the way`}
							role="img"
							mix={[
								raw({
									blockSize: "6px",
									backgroundColor: "var(--curio-rule)",
									backgroundImage: "linear-gradient(var(--curio-learning), var(--curio-learning))",
									backgroundSize: `${subject.progress}% 100%`,
									backgroundRepeat: "no-repeat",
								}),
							]}
						/>
					</li>
				))}
			</ul>
		</div>
	);
}

namespace PartsTag {
	export interface Props {
		name: string;
		status: string;
		itch: string;
		number: string;
	}
}

/** A hardware-store parts tag on a string: clipped corners, a reinforced hole, typed fields. */
function PartsTag(handle: Handle<PartsTag.Props>) {
	return () => {
		let { itch, name, number, status } = handle.props;
		return (
			<div
				mix={[
					raw({
						position: "relative",
						padding: "1.2rem 1.2rem 1.2rem 3.2rem",
						backgroundColor: "var(--curio-workbench)",
						color: "var(--curio-on-key)",
						clipPath:
							"polygon(1.6rem 0, 100% 0, 100% 100%, 1.6rem 100%, 0 calc(100% - 1.6rem), 0 1.6rem)",
						filter: "drop-shadow(0 12px 14px rgb(0 0 0 / 0.25))",
					}),
				]}
			>
				<span
					aria-hidden="true"
					mix={[
						raw({
							position: "absolute",
							insetInlineStart: "0.9rem",
							insetBlockStart: "50%",
							translate: "0 -50%",
							inlineSize: "1.1rem",
							blockSize: "1.1rem",
							borderRadius: "50%",
							backgroundColor: "var(--curio-wall)",
							boxShadow: "0 0 0 3px oklch(1 0 0 / 0.6)",
						}),
					]}
				/>
				<span mix={[mono("0.62rem"), raw({ display: "block" })]}>
					{number} · {status}
				</span>
				<span mix={[display("1.6rem"), raw({ display: "block", marginBlock: "0.3rem" })]}>
					{name}
				</span>
				<span mix={[raw({ fontSize: "0.92rem", lineHeight: 1.4 })]}>{itch}</span>
			</div>
		);
	};
}

/**
 * The cabinet front: nine drawers in a three-by-three case, each with a brass label holder
 * naming what it holds and its number range, that slides out under the pointer.
 */
function CabinetFront(handle: Handle<HomePage.Props>) {
	return () => {
		let { href } = handle.props.context;
		return (
			<section
				aria-labelledby="curio-cabinet"
				data-slot="curio-cabinet"
				mix={[column(), raw({ paddingBlock: "2rem 4rem" })]}
			>
				<div
					mix={[
						hstack({ gap: 4, align: "end", justify: "between" }),
						raw({ flexWrap: "wrap", marginBlockEnd: "1.75rem" }),
					]}
				>
					<h2 id="curio-cabinet" mix={[display("clamp(2.2rem, 5vw, 3.8rem)")]}>
						Nine drawers,{" "}
						<span mix={[raw({ fontFamily: SERIF, fontStyle: "italic", fontWeight: 400 })]}>
							no system
						</span>
					</h2>
					<p mix={[raw({ margin: 0, maxInlineSize: "26rem", color: "var(--curio-muted)" })]}>
						Each drawer keeps its things its own way: albums, a shelf, a plotting sheet, a specimen
						tray. The numbers are the only thing they share.
					</p>
				</div>
				<ul
					mix={[
						raw({
							listStyle: "none",
							margin: 0,
							padding: "0.75rem",
							display: "grid",
							gap: "0.75rem",
							backgroundColor: "var(--curio-ink)",
							gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 17rem), 1fr))",
						}),
						media("(min-width: 64rem)", raw({ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" })),
					]}
				>
					{COLLECTIONS.map((entry) => {
						let held = CATALOGUE.filter((item) => item.collection === entry.id);
						return (
							<li>
								<a
									href={href(entry.id)}
									style={`--curio-key: ${tint(entry.id)}`}
									mix={[
										vstack({ gap: 4, align: "center" }),
										raw({
											position: "relative",
											padding: "1.4rem 1rem 1.2rem",
											backgroundColor: "var(--curio-wall-deep)",
											color: "var(--curio-ink)",
											textDecoration: "none",
											textAlign: "center",
											boxShadow:
												"inset 0 -6px 0 var(--curio-key), inset 0 0 0 1px var(--curio-rule)",
										}),
										motionSafe(
											raw({
												transition:
													"translate 220ms cubic-bezier(.3,.7,.4,1), box-shadow 220ms ease",
											}),
										),
										hover(
											raw({
												translate: "0 6px",
												boxShadow: "inset 0 -100px 0 var(--curio-key), 0 -6px 0 var(--curio-ink)",
											}),
										),
										focusVisible(
											raw({ outline: "3px solid var(--curio-key)", outlineOffset: "2px" }),
										),
									]}
								>
									<span
										mix={[
											vstack({ gap: 0.5, align: "center" }),
											raw({
												minInlineSize: "70%",
												padding: "0.5rem 0.9rem",
												border: "2px solid oklch(0.6 0.08 85)",
												backgroundColor: "var(--curio-paper)",
												borderRadius: "2px",
												boxShadow: "inset 0 0 0 3px oklch(0.8 0.07 85 / 0.5)",
											}),
										]}
									>
										<span mix={[mono("0.62rem")]}>
											Drawer {entry.drawer} · {entry.prefix}·001–
											{String(held.length).padStart(3, "0")}
										</span>
										<span mix={[display("1.5rem")]}>{entry.label}</span>
									</span>
									<span
										mix={[raw({ fontSize: "0.92rem", fontFamily: SERIF, fontStyle: "italic" })]}
									>
										{entry.holds}
									</span>
									<span
										aria-hidden="true"
										mix={[
											raw({
												inlineSize: "3.5rem",
												blockSize: "0.55rem",
												borderRadius: "1rem",
												backgroundColor: "var(--curio-ink)",
												opacity: 0.8,
											}),
										]}
									/>
								</a>
							</li>
						);
					})}
				</ul>
			</section>
		);
	};
}

/** The last six objects to enter the register, as ledger lines, with the way to the rest. */
function Recent(handle: Handle<HomePage.Props>) {
	return () => {
		let { href } = handle.props.context;
		return (
			<section aria-labelledby="curio-recent" mix={[column(), raw({ paddingBlock: "1rem 0" })]}>
				<div
					mix={[
						hstack({ gap: 4, align: "baseline", justify: "between" }),
						raw({
							borderBlockEnd: "2px solid var(--curio-ink)",
							paddingBlockEnd: "0.75rem",
							flexWrap: "wrap",
						}),
					]}
				>
					<h2 id="curio-recent" mix={[display("clamp(1.8rem, 3.5vw, 2.6rem)")]}>
						Lately accessioned
					</h2>
					<a href={href("register")} mix={[mono(), quietLink()]}>
						The whole register →
					</a>
				</div>
				<ol mix={[raw({ listStyle: "none", margin: 0, padding: 0 })]}>
					{register()
						.slice(0, 6)
						.map((entry) => (
							<li mix={[raw({ borderBlockEnd: "1px solid var(--curio-rule)" })]}>
								<a
									href={pathHref(href, entry.path)}
									mix={[
										raw({
											display: "grid",
											gridTemplateColumns: "6.5rem 5.5rem 1fr",
											gap: "1rem",
											alignItems: "baseline",
											paddingBlock: "0.85rem",
											color: "inherit",
											textDecoration: "none",
										}),
										media(
											"(max-width: 40rem)",
											raw({ gridTemplateColumns: "5.5rem 1fr", rowGap: "0.2rem" }),
										),
										hover(raw({ backgroundColor: "var(--curio-wall-deep)" })),
										focusVisible(
											raw({ outline: "2px solid var(--curio-ink)", outlineOffset: "2px" }),
										),
									]}
								>
									<span mix={[mono("0.68rem"), raw({ color: "var(--curio-muted)" })]}>
										{labelDate(entry.added)}
									</span>
									<span
										mix={[
											hstack({ gap: 1.5, align: "center" }),
											mono("0.68rem"),
											raw({ fontWeight: 700 }),
										]}
									>
										<span
											aria-hidden="true"
											mix={[
												raw({
													inlineSize: "0.6rem",
													blockSize: "0.6rem",
													backgroundColor: tint(entry.collection),
												}),
											]}
										/>
										{entry.number}
									</span>
									<span
										mix={[
											raw({ fontWeight: 650, fontSize: "1.05rem" }),
											media("(max-width: 40rem)", raw({ gridColumn: "1 / -1" })),
										]}
									>
										{entry.title}{" "}
										<span mix={[raw({ fontWeight: 400, color: "var(--curio-muted)" })]}>
											— {entry.byline}
										</span>
									</span>
								</a>
							</li>
						))}
				</ol>
			</section>
		);
	};
}
