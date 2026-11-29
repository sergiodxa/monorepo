/**
 * Live preview for `MediaTile`: an album and a playlist as square tiles and an artist as a
 * round one, each a link with its own play button rising over the art under the pointer.
 * The art is a drawn gradient standing in for a cover.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { PlayIcon } from "@sdxc/icons";
import { raw } from "@sdxc/u/general";
import { MediaTile } from "@sdxc/ui/audio";

/** The source the page shows, matching the markup below apart from the drawn art. */
const CODE = `<MediaTile>
	<MediaTile.Link href="/album/tidelight">
		<MediaTile.Art><img src="/covers/tidelight.jpg" alt="" /></MediaTile.Art>
		<MediaTile.Title>Tidelight</MediaTile.Title>
		<MediaTile.Subtitle>2025 · Lumen Harbor</MediaTile.Subtitle>
	</MediaTile.Link>
	<MediaTile.Play>
		<button type="button" aria-label="Play Tidelight">…</button>
	</MediaTile.Play>
</MediaTile>

<MediaTile shape="round">
	<MediaTile.Link href="/artist/night-ferry">
		<MediaTile.Art><img src="/artists/night-ferry.jpg" alt="" /></MediaTile.Art>
		<MediaTile.Title>Night Ferry</MediaTile.Title>
		<MediaTile.Subtitle>Artist</MediaTile.Subtitle>
	</MediaTile.Link>
</MediaTile>`;

/** A gradient standing in for a cover. */
function Art(handle: Handle<{ from: string; to: string }>) {
	return () => (
		<span
			mix={[
				raw({
					background: `radial-gradient(circle at 50% 58%, oklch(0.9 0.08 85) 0 18%, transparent 19%), linear-gradient(160deg, ${handle.props.from}, ${handle.props.to})`,
				}),
			]}
		/>
	);
}

/** The round play button over a tile's art. */
function Play(handle: Handle<{ name: string }>) {
	return () => (
		<button
			type="button"
			aria-label={`Play ${handle.props.name}`}
			mix={[
				raw({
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
				}),
			]}
		>
			<PlayIcon size={20} fill="currentColor" aria-hidden="true" />
		</button>
	);
}

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div
			mix={[
				raw({
					display: "grid",
					gridTemplateColumns: "repeat(3, minmax(0, 10rem))",
					gap: "1rem",
					maxInlineSize: "100%",
					overflowX: "auto",
				}),
			]}
		>
			<MediaTile>
				<MediaTile.Link href="#tidelight">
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
				<MediaTile.Link href="#night-drive">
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
				<MediaTile.Link href="#night-ferry">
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
		</div>
	),
};
