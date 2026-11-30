/**
 * The Gallery: albums hung along the landing, each framed with its first photograph and a
 * museum label, and an album page hung salon-style, wide prints across two columns and tall
 * ones down two rows, every print with its wall label.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";

import type { Album } from "~/resources/views/demo-personal/fennel-lane/things";

import { DrawnPhoto } from "~/resources/views/demo-personal/fennel-lane/art";
import { annotation, RoomPlate, Trail } from "~/resources/views/demo-personal/fennel-lane/frame";
import { Band, inlineLink } from "~/resources/views/demo-personal/fennel-lane/parts";
import { ALBUMS } from "~/resources/views/demo-personal/fennel-lane/things";

/** A picture frame: a wooden moulding around a pale mat, the print inside. */
function Frame(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<div
			mix={[
				raw({
					padding: "clamp(0.6rem, 2vw, 1rem)",
					backgroundColor: "light-dark(oklch(0.985 0.006 90), oklch(0.9 0.01 90))",
					border:
						"clamp(6px, 1.2vw, 10px) solid light-dark(oklch(0.38 0.04 55), oklch(0.2 0.02 55))",
					boxShadow: "0 14px 24px -14px oklch(0.2 0.03 60 / 0.55)",
				}),
			]}
		>
			{handle.props.children}
		</div>
	);
}

/** A museum wall label: small, ruled, in the annotation face. */
function wallLabel() {
	return raw({
		padding: "0.7rem 0.9rem",
		backgroundColor: "light-dark(oklch(0.99 0.004 90), oklch(0.27 0.015 275))",
		borderInlineStart: "3px solid var(--room-accent)",
		fontSize: "0.9rem",
		lineHeight: 1.45,
		color: "var(--ui-neutral-fg)",
	});
}

/** The Gallery's index: every album hung with its cover and label, the newest largest. */
export function GalleryPage(handle: Handle<{ href: (page?: string) => string }>) {
	return () => {
		let { href } = handle.props;
		return (
			<>
				<RoomPlate slug="gallery" />
				<Band label="Albums on the wall">
					<ul
						data-slot="fennel-lane-wall"
						mix={[
							raw({
								listStyle: "none",
								margin: 0,
								padding: 0,
								display: "grid",
								gap: "3rem 2.5rem",
								alignItems: "start",
								"@media (min-width: 52rem)": {
									gridTemplateColumns: "minmax(0, 1.35fr) minmax(0, 1fr)",
								},
								"& > li:first-child": { "@media (min-width: 52rem)": { gridRow: "span 2" } },
							}),
						]}
					>
						{ALBUMS.map((album) => (
							<li>
								<AlbumOnWall album={album} href={href(`gallery/${album.slug}`)} />
							</li>
						))}
					</ul>
				</Band>
			</>
		);
	};
}

/** One album on the wall: its first print framed, and a label with its title, place and count. */
function AlbumOnWall(handle: Handle<{ album: Album; href: string }>) {
	return () => {
		let { album, href } = handle.props;
		let cover = album.photos[0]!;
		return (
			<article
				mix={[
					raw({
						position: "relative",
						display: "grid",
						gap: "1rem",
						"&:has(a:focus-visible)": {
							outline: "3px solid var(--ui-brand-ring)",
							outlineOffset: "6px",
						},
					}),
				]}
			>
				<Frame>
					<DrawnPhoto photo={cover} palette={album.palette} label={cover.caption} />
				</Frame>
				<div mix={[wallLabel()]}>
					<h2 mix={[raw({ margin: 0, fontSize: "1.35rem", lineHeight: 1.15 })]}>
						<a
							href={href}
							mix={[
								raw({
									color: "var(--ui-neutral-fg-emphasis)",
									textDecoration: "none",
									outline: "none",
									"&::after": { content: '""', position: "absolute", inset: 0 },
									"&:hover": { textDecoration: "underline" },
								}),
							]}
						>
							{album.title}
						</a>
					</h2>
					<p
						mix={[
							raw({ margin: "0.25rem 0 0", fontStyle: "italic", fontFamily: "var(--fl-serif)" }),
						]}
					>
						{album.place}
					</p>
					<p
						mix={[
							annotation(),
							raw({ margin: "0.5rem 0 0", fontSize: "0.62rem", color: "var(--room-ink)" }),
						]}
					>
						{album.when} · {album.photos.length} prints
					</p>
				</div>
			</article>
		);
	};
}

/** The grid area each print shape takes in a salon hang. */
const SPANS = {
	wide: { "@media (min-width: 40rem)": { gridColumn: "span 2" } },
	tall: { "@media (min-width: 40rem)": { gridRow: "span 2" } },
	square: {},
} as const;

/** One album hung salon-style: its wall text, then every print with a numbered label. */
export function AlbumPage(handle: Handle<{ album: Album; href: (page?: string) => string }>) {
	return () => {
		let { album, href } = handle.props;
		let others = ALBUMS.filter((other) => other.slug !== album.slug);
		return (
			<>
				<RoomPlate
					slug="gallery"
					title={album.title}
					trail={<Trail href={href} slug="gallery" />}
					lede={<p mix={[raw({ margin: 0 })]}>{album.note}</p>}
				>
					<p
						mix={[annotation(), raw({ margin: "0.5rem 0 0", color: "var(--ui-neutral-fg-muted)" })]}
					>
						{album.place} · {album.when}
					</p>
				</RoomPlate>
				<Band label="The prints">
					<ol
						data-slot="fennel-lane-salon"
						mix={[
							raw({
								listStyle: "none",
								margin: 0,
								padding: 0,
								display: "grid",
								gap: "2.5rem 2rem",
								gridAutoFlow: "dense",
								"@media (min-width: 40rem)": { gridTemplateColumns: "repeat(2, minmax(0, 1fr))" },
								"@media (min-width: 64rem)": { gridTemplateColumns: "repeat(3, minmax(0, 1fr))" },
							}),
						]}
					>
						{album.photos.map((photo, index) => (
							<li id={`print-${index + 1}`} mix={[raw(SPANS[photo.shape])]}>
								<figure mix={[raw({ margin: 0, display: "grid", gap: "0.75rem" })]}>
									<Frame>
										<DrawnPhoto photo={photo} palette={album.palette} label={photo.caption} />
									</Frame>
									<figcaption mix={[wallLabel(), raw({ justifySelf: "start" })]}>
										<span
											mix={[
												annotation(),
												raw({ display: "block", fontSize: "0.62rem", color: "var(--room-ink)" }),
											]}
										>
											No. {index + 1}
										</span>
										<span mix={[raw({ fontFamily: "var(--fl-serif)", fontStyle: "italic" })]}>
											{photo.caption}
										</span>
									</figcaption>
								</figure>
							</li>
						))}
					</ol>
					<p
						mix={[
							raw({
								margin: "3rem 0 0",
								fontFamily: "var(--fl-serif)",
								color: "var(--ui-neutral-fg-muted)",
							}),
						]}
					>
						Further along the landing:{" "}
						{others.map((other, index) => (
							<>
								{index > 0 ? " and " : ""}
								<a href={href(`gallery/${other.slug}`)} mix={[inlineLink()]}>
									{other.title}
								</a>
							</>
						))}
						.
					</p>
				</Band>
			</>
		);
	};
}
