/**
 * A title in a video catalogue as one link: its artwork in a landscape still or a portrait
 * poster, a badge on the art, how much of it the viewer has watched, and its name and meta
 * below. The card owns the hover lift and focus ring, so every row and grid reads alike.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { visuallyHidden } from "@sdxc/u/a11y";
import { mergeMix, raw } from "@sdxc/u/general";
import { motionSafe } from "@sdxc/u/responsive";
import { when } from "@sdxc/u/state";

/** Prop types for {@link VideoCard} and its parts. */
export namespace VideoCard {
	/** `landscape` is a 16:9 still, `poster` a 2:3 key art. */
	export type Shape = "landscape" | "poster";

	/** Every native `<a>` attribute but `role`, plus the card's shape and how much was watched. */
	export interface Props extends Omit<TagProps<"a">, "href" | "role"> {
		/** The link's destination: the title's page, or straight into playback. */
		href: string;
		/** Default: `"landscape"`. */
		shape?: Shape;
		/** The share watched, from 0 to 1, drawn as a bar along the art's foot. */
		progress?: number;
		/** What a screen reader hears for the bar, such as "38% watched"; required with `progress`. */
		progressLabel?: string;
	}

	/** What a card shares with its parts. */
	export interface Context {
		shape: Shape;
		/** The clamped share watched, or `null` when the card draws no bar. */
		watched: number | null;
	}

	/** Every native `<span>` attribute, plus the corner of the art the badge sits in. */
	export interface BadgeProps extends TagProps<"span"> {
		/** Default: `"top"` (the start of the top edge). */
		placement?: "top" | "bottom";
	}
}

/** The art frame's proportions per shape. */
const RATIOS: Record<VideoCard.Shape, string> = { landscape: "16 / 9", poster: "2 / 3" };

/** The bar's fill, the brand's own unless a page names another. */
const PROGRESS_COLOR = "var(--ui-video-card-progress-color, var(--ui-brand-bg-solid))";

/**
 * Clamps a watched share into 0–1, so a bar never overflows its track or runs backwards.
 *
 * @param value The share a page passed.
 * @returns The share the bar draws.
 */
export function clampProgress(value: number): number {
	if (!Number.isFinite(value)) return 0;
	return Math.min(1, Math.max(0, value));
}

/** The context a part reads, or the card defaults when it renders alone. */
function cardOf(handle: Handle<unknown>): VideoCard.Context {
	let context = handle.context.get(VideoCard) as VideoCard.Context | undefined;
	return context ?? { shape: "landscape", watched: null };
}

/**
 * Renders the card: one link whose name is its text, so a row of them reads as a list of
 * titles, holding a {@link VideoCard.Art}, a {@link VideoCard.Title} and a {@link VideoCard.Meta}.
 * The art scales a little under the pointer and stays still under reduced motion.
 *
 * @example
 * <VideoCard href="/title/tidewater" progress={0.4} progressLabel="40% watched">
 * 	<VideoCard.Art><img src={still} alt="" /></VideoCard.Art>
 * 	<VideoCard.Title>Tidewater</VideoCard.Title>
 * 	<VideoCard.Meta>S1 · E3</VideoCard.Meta>
 * </VideoCard>
 * @example
 * <VideoCard shape="poster" href="/title/ember">
 * 	<VideoCard.Art><Poster /><VideoCard.Badge>New</VideoCard.Badge></VideoCard.Art>
 * 	<VideoCard.Title>Ember Line</VideoCard.Title>
 * </VideoCard>
 */
export function VideoCard(handle: Handle<VideoCard.Props, VideoCard.Context>) {
	return () => {
		let {
			children,
			href,
			mix,
			progress,
			progressLabel,
			shape = "landscape",
			...rest
		} = handle.props;
		let watched = progress === undefined ? null : clampProgress(progress);
		handle.context.set({ shape, watched });

		return (
			<a
				data-slot="video-card"
				{...rest}
				href={href}
				data-shape={shape}
				mix={mergeMix(
					[
						raw({
							position: "relative",
							display: "grid",
							alignContent: "start",
							rowGap: "0.125rem",
							minInlineSize: "0",
							color: "inherit",
							textDecoration: "none",
							borderRadius: "var(--ui-video-card-radius, var(--ui-radius-lg, 0.5rem))",
							outline: "none",
							WebkitTapHighlightColor: "transparent",
							"& > [data-video-card-part=art]": { marginBlockEnd: "0.375rem" },
						}),
						when(
							"&:focus-visible [data-video-card-part=art]",
							raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "3px" }),
						),
						when(
							"&:hover [data-video-card-part=art]",
							raw({
								boxShadow: "0 0 0 1px var(--ui-video-card-ring-hover, rgb(255 255 255 / 0.28))",
							}),
						),
						motionSafe(
							when("&:hover [data-video-card-part=art] > :first-child", raw({ scale: "1.04" })),
						),
					],
					mix,
				)}
			>
				{children}
				{watched === null || progressLabel === undefined ? null : (
					<span mix={[visuallyHidden()]}>{progressLabel}</span>
				)}
			</a>
		);
	};
}

/**
 * The artwork, drawn edge to edge in the frame its shape sets: an `<img>`, an `<svg>` or a
 * gradient first, then an optional {@link VideoCard.Badge}; the watched bar runs along its foot.
 */
VideoCard.Art = function VideoCardArt(handle: Handle<TagProps<"span">>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let { shape, watched } = cardOf(handle);
		return (
			<span
				data-slot="video-card-art"
				{...rest}
				data-video-card-part="art"
				mix={mergeMix(
					[
						raw({
							position: "relative",
							display: "block",
							inlineSize: "100%",
							aspectRatio: RATIOS[shape],
							overflow: "clip",
							borderRadius: "var(--ui-video-card-radius, var(--ui-radius-lg, 0.5rem))",
							backgroundColor: "var(--ui-neutral-bg-tint-pressed)",
							boxShadow: "0 0 0 1px var(--ui-image-outline, rgb(0 0 0 / 0.08))",
							transition: "box-shadow 160ms ease",
							"& > :first-child": {
								position: "absolute",
								inset: "0",
								inlineSize: "100%",
								blockSize: "100%",
								objectFit: "cover",
								transition: "scale 320ms cubic-bezier(0.2, 0.7, 0.2, 1)",
							},
						}),
					],
					mix,
				)}
			>
				{children}
				{watched === null ? null : <CardProgress value={watched} />}
			</span>
		);
	};
};

/** The title's name on one truncating line, the start of the card's accessible name. */
VideoCard.Title = function VideoCardTitle(handle: Handle<TagProps<"span">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="video-card-title"
				{...rest}
				data-video-card-part="title"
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

/** A short muted line under the title, such as "S2 · E4 · 38 min" or "2026 · Drama". */
VideoCard.Meta = function VideoCardMeta(handle: Handle<TagProps<"span">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="video-card-meta"
				{...rest}
				data-video-card-part="meta"
				mix={mergeMix(
					[
						raw({
							overflow: "hidden",
							textOverflow: "ellipsis",
							whiteSpace: "nowrap",
							fontSize: "0.8125rem",
							lineHeight: "1.125rem",
							color: "var(--ui-neutral-fg-muted)",
							fontVariantNumeric: "tabular-nums",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** How far above the art's foot a badge sits: clear of the watched bar, or not at the foot. */
function badgeFoot(placement: "top" | "bottom", raised: boolean): string {
	if (placement === "top") return "auto";
	return raised ? "0.75rem" : "0.5rem";
}

/**
 * A label on one corner of the art, such as "New episodes", on a dark glass so it reads over
 * any artwork; written inside {@link VideoCard.Art}, at the foot it sits clear of the watched bar.
 */
VideoCard.Badge = function VideoCardBadge(handle: Handle<VideoCard.BadgeProps>) {
	return () => {
		let { mix, placement = "top", ...rest } = handle.props;
		let { watched } = cardOf(handle);
		return (
			<span
				data-slot="video-card-badge"
				{...rest}
				data-placement={placement}
				mix={mergeMix(
					[
						raw({
							position: "absolute",
							insetBlockStart: placement === "top" ? "0.5rem" : "auto",
							insetBlockEnd: badgeFoot(placement, watched !== null),
							insetInlineStart: "0.5rem",
							paddingInline: "0.4375rem",
							paddingBlock: "0.125rem",
							borderRadius: "var(--ui-radius-sm, 0.25rem)",
							fontSize: "0.6875rem",
							lineHeight: "1rem",
							fontWeight: "700",
							letterSpacing: "0.04em",
							textTransform: "uppercase",
							color: "oklch(0.98 0 0)",
							backgroundColor: "var(--ui-video-card-badge-bg, rgb(10 10 14 / 0.72))",
							"@media (prefers-reduced-transparency: no-preference)": {
								backdropFilter: "blur(6px)",
							},
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The watched bar along the art's foot: a pale track and the fill, both decorative. */
function CardProgress(handle: Handle<{ value: number }>) {
	return () => (
		<span
			data-slot="video-card-progress"
			aria-hidden="true"
			mix={[
				raw({
					position: "absolute",
					insetInline: "0",
					insetBlockEnd: "0",
					blockSize: "0.25rem",
					backgroundColor: "rgb(255 255 255 / 0.28)",
				}),
			]}
		>
			<span
				mix={[
					raw({
						display: "block",
						blockSize: "100%",
						backgroundColor: PROGRESS_COLOR,
					}),
				]}
				style={{ inlineSize: `${(handle.props.value * 100).toFixed(1)}%` }}
			/>
		</span>
	);
}
