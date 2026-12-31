/**
 * Tiles of a music library: albums and playlists as squares and an artist as a round, each with a
 * play button that rises over the art under the pointer, and names too long for their column.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { PlayIcon } from "@sdxc/icons";

import { MediaTile } from "./media-tile.js";

/** A gradient with a low sun, standing in for a cover. */
function Art(handle: Handle<{ from: string; to: string }>) {
	return () => (
		<span
			style={{
				background: `radial-gradient(circle at 50% 58%, oklch(0.9 0.08 85) 0 18%, transparent 19%), linear-gradient(160deg, ${handle.props.from}, ${handle.props.to})`,
			}}
		/>
	);
}

/** The round play button over a tile's art. */
function Play(handle: Handle<{ name: string }>) {
	return () => (
		<button
			type="button"
			aria-label={`Play ${handle.props.name}`}
			mix={css({
				display: "inline-grid",
				placeItems: "center",
				inlineSize: "3rem",
				blockSize: "3rem",
				border: "0",
				borderRadius: "999px",
				color: "white",
				backgroundColor: "var(--ui-brand-bg-solid)",
				boxShadow: "0 8px 20px -8px rgb(0 0 0 / 0.5)",
				cursor: "pointer",
			})}
		>
			<PlayIcon size={20} fill="currentColor" aria-hidden="true" />
		</button>
	);
}

/** A row of a library, as many tiles across as fit. */
function Shelf(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<div
			mix={css({
				display: "grid",
				gridTemplateColumns: "repeat(auto-fill, minmax(9rem, 1fr))",
				gap: "1.5rem 1rem",
				maxInlineSize: "35rem",
			})}
		>
			{handle.props.children}
		</div>
	);
}

export default {
	library: () => (
		<Shelf>
			<MediaTile>
				<MediaTile.Link href="/albums/tidelight">
					<MediaTile.Art>
						<Art from="oklch(0.32 0.08 240)" to="oklch(0.55 0.1 220)" />
					</MediaTile.Art>
					<MediaTile.Title>Tidelight</MediaTile.Title>
					<MediaTile.Subtitle>2025 · Lumen Harbor</MediaTile.Subtitle>
				</MediaTile.Link>
				<MediaTile.Play>
					<Play name="Tidelight" />
				</MediaTile.Play>
			</MediaTile>
			<MediaTile>
				<MediaTile.Link href="/playlists/night-drive">
					<MediaTile.Art>
						<Art from="oklch(0.2 0.06 285)" to="oklch(0.5 0.18 330)" />
					</MediaTile.Art>
					<MediaTile.Title>Night Drive</MediaTile.Title>
					<MediaTile.Subtitle>Synths, streetlights and the long way home.</MediaTile.Subtitle>
				</MediaTile.Link>
				<MediaTile.Play>
					<Play name="Night Drive" />
				</MediaTile.Play>
			</MediaTile>
			<MediaTile shape="round">
				<MediaTile.Link href="/artists/night-ferry">
					<MediaTile.Art>
						<Art from="oklch(0.3 0.1 260)" to="oklch(0.6 0.14 200)" />
					</MediaTile.Art>
					<MediaTile.Title>Night Ferry</MediaTile.Title>
					<MediaTile.Subtitle>Artist</MediaTile.Subtitle>
				</MediaTile.Link>
				<MediaTile.Play>
					<Play name="Night Ferry" />
				</MediaTile.Play>
			</MediaTile>
		</Shelf>
	),
	longNames: () => (
		<Shelf>
			<MediaTile>
				<MediaTile.Link href="/albums/the-shop-the-size-of-a-wardrobe">
					<MediaTile.Art>
						<Art from="oklch(0.35 0.1 30)" to="oklch(0.7 0.15 60)" />
					</MediaTile.Art>
					<MediaTile.Title>The Shop the Size of a Wardrobe</MediaTile.Title>
					<MediaTile.Subtitle>2026 · Achterberg Trio and Velvet Cartography</MediaTile.Subtitle>
				</MediaTile.Link>
			</MediaTile>
			<MediaTile shape="round">
				<MediaTile.Link href="/artists/the-harbour-commissioners-brass-band">
					<MediaTile.Art>
						<Art from="oklch(0.32 0.09 150)" to="oklch(0.68 0.12 120)" />
					</MediaTile.Art>
					<MediaTile.Title>The Harbour Commissioners’ Brass Band</MediaTile.Title>
					<MediaTile.Subtitle>Artist · 14 releases since 1971</MediaTile.Subtitle>
				</MediaTile.Link>
			</MediaTile>
		</Shelf>
	),
} satisfies Stories;
