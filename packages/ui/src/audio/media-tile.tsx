/**
 * An album, a playlist or an artist in a music library as one tile: square artwork (round for
 * a person), its name and a line under it, and a play button that rises over the art under the
 * pointer. The link and the button stay separate parts, so each has its own name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";
import { motionSafe } from "@sdxc/u/responsive";

/** The shape a part draws when it renders outside a tile. */
const DEFAULT_SHAPE: MediaTile.Shape = "square";

/** Prop types for {@link MediaTile} and its parts. */
export namespace MediaTile {
	/** `square` for an album or a playlist, `round` for an artist. */
	export type Shape = "square" | "round";

	/** Every native `<div>` attribute, plus the tile's shape. */
	export interface Props extends TagProps<"div"> {
		/** @default "square" */
		shape?: Shape;
	}

	/** What a tile shares with its parts. */
	export interface Context {
		shape: Shape;
	}

	/** Every native `<a>` attribute; `href` is the album, playlist or artist page. */
	export interface LinkProps extends Omit<TagProps<"a">, "href" | "role"> {
		href: string;
	}
}

/** The corner radius the art and the link's focus ring share for a shape. */
function radiusOf(shape: MediaTile.Shape): string {
	return shape === "round" ? "50%" : "var(--ui-media-tile-radius, var(--ui-radius-md, 0.375rem))";
}

/** The shape the tile around a part resolved, or the default outside one. */
function shapeOf(handle: Handle<unknown>): MediaTile.Shape {
	let context = handle.context.get(MediaTile) as MediaTile.Context | undefined;
	return context?.shape ?? DEFAULT_SHAPE;
}

/**
 * Renders the tile, filling its column: a {@link MediaTile.Link} holding the art, title and
 * subtitle, and an optional {@link MediaTile.Play} beside it. The play control appears under
 * the pointer and on focus where a pointer can reach it; touch screens reach it through the page.
 *
 * @example
 * <MediaTile>
 * 	<MediaTile.Link href="/album/tidelight">
 * 		<MediaTile.Art><img src={cover} alt="" /></MediaTile.Art>
 * 		<MediaTile.Title>Tidelight</MediaTile.Title>
 * 		<MediaTile.Subtitle>2025 · Album</MediaTile.Subtitle>
 * 	</MediaTile.Link>
 * 	<MediaTile.Play><button type="button" aria-label="Play Tidelight">…</button></MediaTile.Play>
 * </MediaTile>
 */
export function MediaTile(handle: Handle<MediaTile.Props, MediaTile.Context>) {
	return () => {
		let { children, mix, shape = DEFAULT_SHAPE, ...rest } = handle.props;
		handle.context.set({ shape });
		return (
			<div
				{...rest}
				data-slot="media-tile"
				data-shape={shape}
				mix={mergeMix(
					[
						raw({
							position: "relative",
							containerType: "inline-size",
							minInlineSize: "0",
							"&:hover [data-media-tile-part=play], &:focus-within [data-media-tile-part=play]": {
								opacity: "1",
								translate: "0 0",
							},
							"@media (hover: none)": {
								"& [data-media-tile-part=play]": { display: "none" },
							},
						}),
					],
					mix,
				)}
			>
				{children}
			</div>
		);
	};
}

/**
 * The tile's link, named by the text inside it: the art, then the name and the line under it,
 * centred on a round tile. The art lifts slightly under the pointer and holds still under
 * reduced motion.
 */
MediaTile.Link = function MediaTileLink(handle: Handle<MediaTile.LinkProps>) {
	return () => {
		let { href, mix, ...rest } = handle.props;
		let shape = shapeOf(handle);
		return (
			<a
				data-slot="media-tile-link"
				{...rest}
				href={href}
				data-media-tile-part="link"
				mix={mergeMix(
					[
						raw({
							display: "grid",
							rowGap: "0.125rem",
							minInlineSize: "0",
							padding: "0",
							color: "inherit",
							textDecoration: "none",
							textAlign: shape === "round" ? "center" : "start",
							borderRadius: radiusOf(shape),
							outline: "none",
							WebkitTapHighlightColor: "transparent",
							"& > [data-media-tile-part=art]": { marginBlockEnd: "0.375rem" },
							"&:focus-visible [data-media-tile-part=art]": {
								outline: "2px solid var(--ui-brand-ring)",
								outlineOffset: "3px",
							},
						}),
						motionSafe(
							raw({ "&:hover [data-media-tile-part=art] > :first-child": { scale: "1.03" } }),
						),
					],
					mix,
				)}
			/>
		);
	};
};

/** The artwork, drawn edge to edge in a square frame: an `<img>` or an `<svg>`. */
MediaTile.Art = function MediaTileArt(handle: Handle<TagProps<"span">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="media-tile-art"
				{...rest}
				data-media-tile-part="art"
				mix={mergeMix(
					[
						raw({
							position: "relative",
							display: "block",
							aspectRatio: "1",
							overflow: "clip",
							borderRadius: radiusOf(shapeOf(handle)),
							backgroundColor: "var(--ui-neutral-bg-tint)",
							boxShadow:
								"0 0 0 1px var(--ui-image-outline, rgb(0 0 0 / 0.08)), 0 8px 24px -12px rgb(0 0 0 / 0.35)",
							"& > :first-child": {
								display: "block",
								inlineSize: "100%",
								blockSize: "100%",
								objectFit: "cover",
								transition: "scale 320ms cubic-bezier(0.2, 0.7, 0.2, 1)",
							},
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The name on one truncating line; inside the link it is the link's accessible name. */
MediaTile.Title = function MediaTileTitle(handle: Handle<TagProps<"span">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="media-tile-title"
				{...rest}
				data-media-tile-part="title"
				mix={mergeMix(
					[
						raw({
							overflow: "hidden",
							textOverflow: "ellipsis",
							whiteSpace: "nowrap",
							fontSize: "0.9375rem",
							lineHeight: "1.375rem",
							fontWeight: "600",
							color: "var(--ui-neutral-fg-emphasis)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The muted line under the name, such as "Album · Lumen Harbor" or "Artist". */
MediaTile.Subtitle = function MediaTileSubtitle(handle: Handle<TagProps<"span">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="media-tile-subtitle"
				{...rest}
				data-media-tile-part="subtitle"
				mix={mergeMix(
					[
						raw({
							overflow: "hidden",
							textOverflow: "ellipsis",
							whiteSpace: "nowrap",
							fontSize: "0.8125rem",
							lineHeight: "1.125rem",
							color: "var(--ui-neutral-fg-muted)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The corner of the art a play control sits on, outside the link: a button, or a form holding
 * one. It rises in under the pointer and on keyboard focus, and stays hidden on touch screens.
 */
MediaTile.Play = function MediaTilePlay(handle: Handle<TagProps<"span">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let round = shapeOf(handle) === "round";
		return (
			<span
				data-slot="media-tile-play"
				{...rest}
				data-media-tile-part="play"
				mix={mergeMix(
					[
						raw({
							position: "absolute",
							insetInlineEnd: round ? "8cqi" : "0.5rem",
							insetBlockStart: round ? "calc(92cqi - 3rem)" : "calc(100cqi - 3.5rem)",
							opacity: "0",
							translate: "0 0.5rem",
							transition: "opacity 160ms ease, translate 200ms cubic-bezier(0.2, 0.7, 0.2, 1)",
							"&:has(:focus-visible)": { opacity: "1", translate: "0 0" },
						}),
					],
					mix,
				)}
			/>
		);
	};
};
