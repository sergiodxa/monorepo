/**
 * Drawer A, photographs: albums laid out as spreads with a cover print and the roll's contact
 * strip, a filter that pulls every frame of one subject from every roll onto a single contact
 * sheet, and per album a wall of prints that open full-screen in a native `<dialog>` lightbox.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { Lightbox } from "@sdxc/ui";

import type { DemoPersonalContext } from "~/resources/views/demo-personal";

import type { Album, Frame, Scene } from "../data/photographs";

import { Photo } from "../art";
import { findAccession } from "../data/catalogue";
import { labelDate } from "../data/collections";
import { ALBUMS } from "../data/photographs";
import {
	BackTo,
	column,
	display,
	Filters,
	KeptNear,
	mono,
	objectLink,
	Pinned,
	quietLink,
	RoomHead,
	SERIF,
	SpecimenLabel,
	Tape,
} from "../parts";

/** The subjects a visitor can pull across every roll, with what each filter is called. */
const SCENES: Record<Scene, string> = {
	harbour: "Water",
	cranes: "Cranes",
	fog: "Fog",
	peaks: "Mountains",
	city: "Night streets",
	bloom: "Seed heads",
};

namespace PhotographsRoom {
	export interface Props {
		context: DemoPersonalContext;
	}
}

/**
 * The drawer's room: the albums as alternating spreads, or, with `?scene=`, every matching
 * frame from every roll on one contact sheet, captioned with the album it came from.
 */
export function PhotographsRoom(handle: Handle<PhotographsRoom.Props>) {
	return () => {
		let { context } = handle.props;
		let { href, query } = context;
		let scene = query.get("scene");
		let active = scene !== null && Object.hasOwn(SCENES, scene) ? (scene as Scene) : null;
		let frameCount = (key: Scene) =>
			ALBUMS.reduce(
				(sum, album) => sum + album.frames.filter((frame) => frame.scene === key).length,
				0,
			);
		return (
			<div mix={[column()]}>
				<RoomHead collection="photographs" count={ALBUMS.length}>
					<Filters
						collection="photographs"
						label="Pull every frame of"
						links={[
							{
								label: "Albums",
								href: href("photographs"),
								current: active === null,
								count: ALBUMS.length,
							},
							...(Object.keys(SCENES) as Scene[]).map((key) => ({
								label: SCENES[key],
								href: `${href("photographs")}?scene=${key}`,
								current: active === key,
								count: frameCount(key),
							})),
						]}
					/>
				</RoomHead>
				{active === null ? (
					<ol
						mix={[
							raw({
								listStyle: "none",
								margin: 0,
								padding: 0,
								display: "grid",
								gap: "clamp(3rem, 7vw, 6rem)",
								paddingBlockStart: "3rem",
							}),
						]}
					>
						{ALBUMS.map((album, index) => (
							<AlbumSpread
								album={album}
								href={href(`photographs/${album.slug}`)}
								flip={index % 2 === 1}
							/>
						))}
					</ol>
				) : (
					<SceneSheet scene={active} context={context} />
				)}
			</div>
		);
	};
}

namespace AlbumSpread {
	export interface Props {
		album: Album;
		href: string;
		/** Puts the cover print on the right, so the spreads alternate down the page. */
		flip: boolean;
	}
}

/** One album as a spread: a taped cover print beside its label, intro and contact strip. */
function AlbumSpread(handle: Handle<AlbumSpread.Props>) {
	return () => {
		let { album, flip, href } = handle.props;
		let cover = album.frames[0]!;
		return (
			<li
				data-slot={`curio-album-${album.slug}`}
				mix={[
					raw({ display: "grid", gap: "2rem", alignItems: "center" }),
					media(
						"(min-width: 52rem)",
						raw({
							gridTemplateColumns: flip ? "1fr minmax(0, 0.9fr)" : "minmax(0, 0.9fr) 1fr",
							gap: "3.5rem",
						}),
					),
				]}
			>
				<Pinned
					tilt={flip ? 2 : -2}
					mix={[media("(min-width: 52rem)", raw({ order: flip ? 2 : 0 }))]}
				>
					<Tape at={flip ? "end" : "start"} />
					<a
						href={href}
						aria-label={`Open the album ${album.title}`}
						mix={[
							objectLink(),
							raw({
								padding: "0.7rem",
								backgroundColor: "oklch(0.985 0.006 85)",
								boxShadow: "0 20px 34px -24px rgb(0 0 0 / 0.7)",
							}),
						]}
					>
						<div mix={[raw({ aspectRatio: "4 / 3", overflow: "hidden" })]}>
							<Photo frame={cover} palette={album.palette} label={cover.caption} />
						</div>
					</a>
				</Pinned>
				<div mix={[vstack({ gap: 4, align: "stretch" }), raw({ minInlineSize: 0 })]}>
					<span mix={[mono()]}>
						{findAccession("photographs", album.slug)?.number} · {album.year} ·{" "}
						{album.frames.length} frames
					</span>
					<h2 mix={[display("clamp(2.2rem, 5vw, 4rem)")]}>
						<a href={href} mix={[quietLink()]}>
							{album.title}
						</a>
					</h2>
					<p
						mix={[
							raw({
								margin: 0,
								fontFamily: SERIF,
								fontStyle: "italic",
								fontSize: "1.15rem",
								lineHeight: 1.45,
								maxInlineSize: "34rem",
							}),
						]}
					>
						{album.intro}
					</p>
					<span mix={[mono("0.66rem"), raw({ color: "var(--curio-muted)" })]}>
						{album.place} · {album.film}
					</span>
					<FilmStrip album={album} />
				</div>
			</li>
		);
	};
}

namespace FilmStrip {
	export interface Props {
		album: Album;
	}
}

/** The roll as a strip of negatives-turned-positives: sprocket holes and half-frame numbers. */
function FilmStrip(handle: Handle<FilmStrip.Props>) {
	return () => {
		let { album } = handle.props;
		return (
			<div
				aria-hidden="true"
				mix={[
					raw({
						display: "grid",
						gridAutoFlow: "column",
						gridAutoColumns: "minmax(0, 1fr)",
						gap: "4px",
						padding: "14px 6px",
						backgroundColor: "#141414",
						backgroundImage:
							"radial-gradient(circle, #f2efe6 0 2.2px, transparent 2.6px), radial-gradient(circle, #f2efe6 0 2.2px, transparent 2.6px)",
						backgroundSize: "12px 12px, 12px 12px",
						backgroundPosition: "0 1px, 0 calc(100% + 5px)",
						backgroundRepeat: "repeat-x",
						borderRadius: "2px",
					}),
				]}
			>
				{album.frames.map((frame) => (
					<div mix={[raw({ aspectRatio: "3 / 4", overflow: "hidden" })]}>
						<Photo frame={frame} palette={album.palette} label="" />
					</div>
				))}
			</div>
		);
	};
}

namespace SceneSheet {
	export interface Props {
		scene: Scene;
		context: DemoPersonalContext;
	}
}

/** Every frame of one subject from every roll, as one contact sheet with grease-pencil numbers. */
function SceneSheet(handle: Handle<SceneSheet.Props>) {
	return () => {
		let { context, scene } = handle.props;
		let frames = ALBUMS.flatMap((album) =>
			album.frames.filter((frame) => frame.scene === scene).map((frame) => ({ album, frame })),
		);
		return (
			<section
				aria-label={`Every frame of ${SCENES[scene].toLowerCase()}`}
				data-slot="curio-contact-sheet"
				mix={[
					raw({
						marginBlockStart: "2.5rem",
						padding: "clamp(0.75rem, 2vw, 1.5rem)",
						backgroundColor: "#151515",
						color: "#f2efe6",
					}),
				]}
			>
				<p mix={[mono("0.7rem"), raw({ margin: "0 0 1rem" })]}>
					Contact sheet · {SCENES[scene]} · {frames.length} frames from{" "}
					{new Set(frames.map(({ album }) => album.slug)).size} rolls
				</p>
				<ul
					mix={[
						raw({
							listStyle: "none",
							margin: 0,
							padding: 0,
							display: "grid",
							gap: "1rem",
							gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 13rem), 1fr))",
						}),
					]}
				>
					{frames.map(({ album, frame }, index) => (
						<li>
							<a
								href={context.href(`photographs/${album.slug}`)}
								mix={[objectLink(), vstack({ gap: 1.5, align: "stretch" })]}
							>
								<div
									mix={[
										raw({ aspectRatio: "4 / 3", overflow: "hidden", outline: "1px solid #333" }),
									]}
								>
									<Photo frame={frame} palette={album.palette} label={frame.caption} />
								</div>
								<span mix={[mono("0.62rem"), raw({ color: "#f0b44a" })]}>
									{String(index + 1).padStart(2, "0")}A · {frame.exposure}
								</span>
								<span mix={[raw({ fontSize: "0.9rem", lineHeight: 1.35 })]}>{frame.caption}</span>
								<span mix={[mono("0.6rem"), raw({ opacity: 0.7 })]}>{album.title}</span>
							</a>
						</li>
					))}
				</ul>
			</section>
		);
	};
}

namespace AlbumPage {
	export interface Props {
		context: DemoPersonalContext;
		slug: string;
	}
}

/**
 * One album: its label and intro, the prints hung in columns that each open the lightbox at
 * that frame, the roll's contact sheet with Noor's pick ringed, and what it is kept near.
 */
export function AlbumPage(handle: Handle<AlbumPage.Props>) {
	return () => {
		let { context, slug } = handle.props;
		let { href } = context;
		let index = ALBUMS.findIndex((entry) => entry.slug === slug);
		let album = ALBUMS[index]!;
		let lightboxId = `curio-lightbox-${album.slug}`;
		let next = ALBUMS[(index + 1) % ALBUMS.length]!;
		return (
			<div mix={[column()]}>
				<BackTo href={href("photographs")} label="the albums" />
				<header
					mix={[
						raw({
							display: "grid",
							gap: "1.5rem",
							paddingBlock: "1.5rem 2.5rem",
							borderBlockEnd: "2px solid var(--curio-ink)",
						}),
						media(
							"(min-width: 56rem)",
							raw({ gridTemplateColumns: "1fr 20rem", alignItems: "end" }),
						),
					]}
				>
					<div mix={[vstack({ gap: 4, align: "start" })]}>
						<h1 mix={[display("clamp(3rem, 9vw, 7rem)")]}>{album.title}</h1>
						<p
							mix={[
								raw({
									margin: 0,
									fontFamily: SERIF,
									fontStyle: "italic",
									fontSize: "1.25rem",
									lineHeight: 1.45,
									maxInlineSize: "38rem",
								}),
							]}
						>
							{album.intro}
						</p>
					</div>
					<SpecimenLabel collection="photographs" data-slot="curio-album-label">
						<SpecimenLabel.Number>
							{findAccession("photographs", album.slug)?.number}
						</SpecimenLabel.Number>
						<SpecimenLabel.Title>
							{album.place}, {album.year}
						</SpecimenLabel.Title>
						<SpecimenLabel.Meta>{album.camera}</SpecimenLabel.Meta>
						<SpecimenLabel.Meta>
							{album.film} · {album.frames.length} frames · added {labelDate(album.added)}
						</SpecimenLabel.Meta>
					</SpecimenLabel>
				</header>
				<ul
					data-slot="curio-prints"
					mix={[
						raw({
							listStyle: "none",
							margin: 0,
							padding: "3rem 0 0",
							columns: "3 15rem",
							columnGap: "2rem",
						}),
					]}
				>
					{album.frames.map((frame, position) => (
						<li mix={[raw({ breakInside: "avoid", marginBlockEnd: "2.25rem" })]}>
							<Pinned tilt={[-1.5, 1, -0.5, 2, -2, 0.8][position % 6]!}>
								{position % 3 === 0 ? <Tape at="top" /> : null}
								<Lightbox.Trigger
									lightbox={lightboxId}
									index={position}
									aria-label={`Open ${frame.caption} full screen`}
									mix={[raw({ inlineSize: "100%" })]}
								>
									<Print frame={frame} album={album} />
								</Lightbox.Trigger>
							</Pinned>
						</li>
					))}
				</ul>
				<ContactSheet album={album} />
				<div mix={[raw({ display: "grid", gap: "3rem", paddingBlockStart: "3.5rem" })]}>
					<KeptNear refs={album.related} href={href} />
					<a
						href={href(`photographs/${next.slug}`)}
						mix={[
							hstack({ gap: 4, align: "center", justify: "between" }),
							quietLink(),
							raw({ borderBlock: "2px solid var(--curio-ink)", paddingBlock: "1.25rem" }),
						]}
					>
						<span mix={[mono()]}>Next album</span>
						<span mix={[display("clamp(1.6rem, 4vw, 2.6rem)")]}>{next.title} →</span>
					</a>
				</div>
				<Lightbox id={lightboxId} label={`Photographs from ${album.title}`} items={album.frames}>
					{(frame) => (
						<Lightbox.Slide>
							<Lightbox.Art aria-label={frame.caption}>
								<div
									mix={[
										raw({
											blockSize: "min(78vh, 100%)",
											aspectRatio: frame.portrait ? "3 / 4" : "4 / 3",
											maxInlineSize: "92vw",
											overflow: "hidden",
										}),
									]}
								>
									<Photo frame={frame} palette={album.palette} label={frame.caption} />
								</div>
							</Lightbox.Art>
							<Lightbox.Caption>
								{frame.caption} · {frame.exposure}
							</Lightbox.Caption>
						</Lightbox.Slide>
					)}
				</Lightbox>
			</div>
		);
	};
}

namespace Print {
	export interface Props {
		frame: Frame;
		album: Album;
	}
}

/** One print on the wall: white border, the frame at its own orientation, caption and exposure. */
function Print(handle: Handle<Print.Props>) {
	return () => {
		let { album, frame } = handle.props;
		return (
			<span
				mix={[
					raw({
						display: "block",
						padding: "0.6rem 0.6rem 0.9rem",
						backgroundColor: "oklch(0.985 0.006 85)",
						color: "oklch(0.2 0.01 255)",
						boxShadow: "0 16px 30px -22px rgb(0 0 0 / 0.65), 0 0 0 1px rgb(0 0 0 / 0.05)",
					}),
				]}
			>
				<span
					mix={[
						raw({
							display: "block",
							aspectRatio: frame.portrait ? "3 / 4" : "4 / 3",
							overflow: "hidden",
						}),
					]}
				>
					<Photo frame={frame} palette={album.palette} label={frame.caption} />
				</span>
				<span
					mix={[
						raw({
							display: "block",
							marginBlockStart: "0.65rem",
							fontFamily: SERIF,
							fontStyle: "italic",
							fontSize: "1rem",
						}),
					]}
				>
					{frame.caption}
				</span>
				<span mix={[mono("0.6rem"), raw({ opacity: 0.65 })]}>{frame.exposure}</span>
			</span>
		);
	};
}

namespace ContactSheet {
	export interface Props {
		album: Album;
	}
}

/** The roll's contact sheet, every frame numbered, Noor's favourite ringed in red grease pencil. */
function ContactSheet(handle: Handle<ContactSheet.Props>) {
	return () => {
		let { album } = handle.props;
		let pick = album.frames[0]!.seed % album.frames.length;
		return (
			<figure
				data-slot="curio-album-contact"
				mix={[
					raw({
						margin: "1rem 0 0",
						padding: "1.25rem",
						backgroundColor: "#151515",
						color: "#f2efe6",
					}),
				]}
			>
				<ol
					mix={[
						raw({
							listStyle: "none",
							margin: 0,
							padding: 0,
							display: "grid",
							gap: "0.6rem",
							gridTemplateColumns: "repeat(auto-fill, minmax(6.5rem, 1fr))",
						}),
					]}
				>
					{album.frames.map((frame, index) => (
						<li mix={[raw({ position: "relative" })]}>
							<span mix={[raw({ display: "block", aspectRatio: "3 / 4", overflow: "hidden" })]}>
								<Photo frame={frame} palette={album.palette} label={frame.caption} />
							</span>
							<span
								mix={[
									mono("0.58rem"),
									raw({ display: "block", marginBlockStart: "0.3rem", color: "#f0b44a" }),
								]}
							>
								{index * 2 + 1} · {index * 2 + 1}A
							</span>
							{index === pick ? (
								<span
									aria-label="Noor's pick"
									role="img"
									mix={[
										raw({
											position: "absolute",
											inset: "-6px -6px 14px",
											border: "3px solid #e2422b",
											borderRadius: "46% 54% 40% 60% / 55% 45% 55% 45%",
											rotate: "-4deg",
										}),
									]}
								/>
							) : null}
						</li>
					))}
				</ol>
				<figcaption mix={[mono("0.64rem"), raw({ marginBlockStart: "1rem", opacity: 0.8 })]}>
					Contact sheet · {album.film} · the ringed frame is the one I would print first
				</figcaption>
			</figure>
		);
	};
}
