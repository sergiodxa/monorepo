/**
 * A titled row of video cards that scrolls sideways, the shelf a catalogue home stacks:
 * native scroll snap moves it by touch, trackpad and keyboard with no script, and once script
 * runs, paging buttons at its edges step one screenful at a time and disable at either end.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { clientEntry } from "@remix-run/component";
import { ChevronLeftIcon, ChevronRightIcon } from "@sdxc/icons";
import { mergeMix, raw } from "@sdxc/u/general";
import { hidden } from "@sdxc/u/layout";
import { motionReduce } from "@sdxc/u/responsive";
import { when } from "@sdxc/u/state";

import { mirrorInRtl } from "../styles/mirror-in-rtl.js";

import { READY_ATTRIBUTE, STEP_ATTRIBUTE, videoShelfSteps } from "./mixins/video-shelf-steps.js";

/** Prop types for {@link VideoShelf} and its parts. */
export namespace VideoShelf {
	/** Which card shape the shelf holds, which sets how wide each item is. */
	export type Size = "landscape" | "poster";

	/** The paging buttons' accessible names. */
	export interface Labels {
		previous: string;
		next: string;
	}

	/** Every native `<section>` attribute, plus the shelf's id, size and paging names. */
	export interface Props extends TagProps<"section"> {
		/** Names the shelf and its parts; the heading and the scroller derive their ids from it. */
		id: string;
		/** The paging buttons' names, which script reveals. */
		labels: Labels;
		/** Default: `"landscape"`. */
		size?: Size;
		/** A {@link VideoShelf.Title}, an optional {@link VideoShelf.Action} and a {@link VideoShelf.Scroller}. */
		children?: RemixNode;
	}

	/** What a shelf shares with its parts. */
	export interface Context {
		headingId: string;
		scrollerId: string;
		labels: Labels;
	}

	/** Every native heading attribute, plus its level. */
	export interface TitleProps extends TagProps<"h2"> {
		/** The heading's level. Default: `2`. */
		level?: 2 | 3;
	}

	/** Every native `<li>` attribute. */
	export interface ItemProps extends TagProps<"li"> {}
}

/** Each item's inline size per shape, wider on wider screens and never a sliver on a phone. */
const ITEM_SIZES: Record<VideoShelf.Size, string> = {
	landscape: "clamp(13.5rem, 21cqi, 19rem)",
	poster: "clamp(8.25rem, 13cqi, 11.5rem)",
};

/** Container the shelf declares, which its item sizes read their width from. */
const CONTAINER = "ui-video-shelf";

/**
 * Space before the first card and after the last, so the shelf runs edge to edge while its
 * cards line up with the page's own gutter; a page sets it to that gutter.
 */
const INSET = "var(--ui-video-shelf-inset, 1rem)";

/** Gap between two cards. */
const GAP = "var(--ui-video-shelf-gap, 0.75rem)";

/** The context a part reads, or ids and names that still draw when it renders alone. */
function shelfOf(handle: Handle<unknown>): VideoShelf.Context {
	let context = handle.context.get(VideoShelf) as VideoShelf.Context | undefined;
	return (
		context ?? {
			headingId: `${handle.id}-title`,
			scrollerId: `${handle.id}-scroller`,
			labels: { previous: "Previous", next: "Next" },
		}
	);
}

/**
 * Renders the shelf: a {@link VideoShelf.Title} with an optional {@link VideoShelf.Action} at
 * the end of its row, then a {@link VideoShelf.Scroller} of {@link VideoShelf.Item}s full width
 * under them. The shelf is named by its title, and its island reveals the scroller's paging buttons.
 *
 * @example
 * <VideoShelf id="trending" labels={{ previous: "Previous", next: "Next" }}>
 * 	<VideoShelf.Title>Trending now</VideoShelf.Title>
 * 	<VideoShelf.Action><a href="/trending">See all</a></VideoShelf.Action>
 * 	<VideoShelf.Scroller>
 * 		{titles.map((title) => <VideoShelf.Item><TitleCard title={title} /></VideoShelf.Item>)}
 * 	</VideoShelf.Scroller>
 * </VideoShelf>
 */
export function VideoShelf(handle: Handle<VideoShelf.Props, VideoShelf.Context>) {
	return () => {
		let { children, id, labels, mix, size = "landscape", ...rest } = handle.props;
		let headingId = `${id}-title`;
		handle.context.set({ headingId, scrollerId: `${id}-scroller`, labels });

		return (
			<section
				aria-labelledby={headingId}
				{...rest}
				id={id}
				data-slot="video-shelf"
				data-size={size}
				mix={mergeMix(
					[
						raw({
							"--ui-video-shelf-item-size": ITEM_SIZES[size],
							containerName: CONTAINER,
							containerType: "inline-size",
							position: "relative",
							display: "grid",
							gridTemplateColumns: "minmax(0, 1fr) auto",
							alignItems: "baseline",
							rowGap: "0.625rem",
							columnGap: "1rem",
							minInlineSize: "0",
							"& > [data-video-shelf-part=title]": {
								gridColumn: "1",
								paddingInlineStart: INSET,
							},
							"& > [data-video-shelf-part=action]": {
								gridColumn: "2",
								paddingInlineEnd: INSET,
							},
							"& > [data-video-shelf-part=scroller]": { gridColumn: "1 / -1" },
						}),
						when("&:hover [data-video-shelf-step]:not([disabled])", raw({ opacity: "1" })),
						when("&:focus-within [data-video-shelf-step]:not([disabled])", raw({ opacity: "1" })),
					],
					mix,
				)}
			>
				{children}
				<VideoShelfSync />
			</section>
		);
	};
}

/** The shelf's heading at the level its page outline needs, which names the shelf and its scroller. */
VideoShelf.Title = function VideoShelfTitle(handle: Handle<VideoShelf.TitleProps>) {
	return () => {
		let { children, level = 2, mix, ...rest } = handle.props;
		let { headingId } = shelfOf(handle);
		let merged = mergeMix(
			[
				raw({
					margin: "0",
					fontSize: "var(--ui-video-shelf-title-size, 1.125rem)",
					lineHeight: "1.5rem",
					fontWeight: "700",
					letterSpacing: "-0.01em",
					color: "var(--ui-neutral-fg-emphasis)",
				}),
			],
			mix,
		);
		return level === 3 ? (
			<h3
				id={headingId}
				data-slot="video-shelf-title"
				{...rest}
				data-video-shelf-part="title"
				mix={merged}
			>
				{children}
			</h3>
		) : (
			<h2
				id={headingId}
				data-slot="video-shelf-title"
				{...rest}
				data-video-shelf-part="title"
				mix={merged}
			>
				{children}
			</h2>
		);
	};
};

/** A link at the end of the heading row, such as "See all". */
VideoShelf.Action = function VideoShelfAction(handle: Handle<TagProps<"div">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="video-shelf-action"
				{...rest}
				data-video-shelf-part="action"
				mix={mergeMix([raw({ fontSize: "0.875rem", flexShrink: "0" })], mix)}
			/>
		);
	};
};

/**
 * The row of items that scrolls sideways, between two paging buttons kept hidden until the
 * shelf's island reveals them. It is a region named by the shelf's title, so a keyboard
 * reaches it and scrolls it with the arrow keys.
 */
VideoShelf.Scroller = function VideoShelfScroller(handle: Handle<TagProps<"ul">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let { headingId, labels, scrollerId } = shelfOf(handle);
		return (
			<div
				data-video-shelf-part="scroller"
				mix={[raw({ position: "relative", minInlineSize: "0" })]}
			>
				<ShelfStep direction={-1} label={labels.previous} />
				<div
					id={scrollerId}
					role="region"
					aria-labelledby={headingId}
					data-slot="video-shelf-scroller"
					mix={[
						raw({
							overflowX: "auto",
							overflowY: "hidden",
							overscrollBehaviorX: "contain",
							scrollSnapType: "x mandatory",
							scrollPaddingInline: INSET,
							scrollBehavior: "smooth",
							scrollbarWidth: "thin",
							outline: "none",
						}),
						when(`&[${READY_ATTRIBUTE}]`, raw({ scrollbarWidth: "none" })),
						when("&:focus-visible", raw({ boxShadow: "inset 0 0 0 2px var(--ui-brand-ring)" })),
						motionReduce(raw({ scrollBehavior: "auto" })),
					]}
				>
					<ul
						data-slot="video-shelf-items"
						{...rest}
						mix={mergeMix(
							[
								raw({
									display: "grid",
									gridAutoFlow: "column",
									gridAutoColumns: "var(--ui-video-shelf-item-size)",
									gap: GAP,
									margin: "0",
									paddingBlock: "0.25rem 0.5rem",
									paddingInline: INSET,
									listStyle: "none",
									inlineSize: "max-content",
								}),
							],
							mix,
						)}
					/>
				</div>
				<ShelfStep direction={1} label={labels.next} />
			</div>
		);
	};
};

/**
 * One card's place in the shelf, snapping to the scroller's start so a step lands on a card's
 * edge rather than through one.
 */
VideoShelf.Item = function VideoShelfItem(handle: Handle<VideoShelf.ItemProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<li
				{...rest}
				data-slot="video-shelf-item"
				mix={mergeMix([raw({ scrollSnapAlign: "start", minInlineSize: "0" })], mix)}
			/>
		);
	};
};

/** The page's background fading out toward `side`, so a paging button blends into its edge. */
function fade(side: "right" | "left"): string {
	return `linear-gradient(to ${side}, color-mix(in oklch, var(--ui-bg, Canvas) 90%, transparent) 40%, transparent)`;
}

/**
 * A paging button over one edge of the shelf, tall enough to cover the art, that fades the
 * cards into the page's own background. It renders hidden: the island reveals it where a pointer can hover, and keeps it
 * disabled at the end it points to.
 */
function ShelfStep(handle: Handle<{ direction: -1 | 1; label: string }>) {
	return () => {
		let { direction, label } = handle.props;
		let start = direction === -1;
		return (
			<button
				type="button"
				hidden
				aria-label={label}
				{...{ [STEP_ATTRIBUTE]: String(direction) }}
				mix={[
					raw({
						position: "absolute",
						zIndex: "1",
						insetBlock: "0.25rem 0.5rem",
						insetInlineStart: start ? "0" : "auto",
						insetInlineEnd: start ? "auto" : "0",
						inlineSize: `max(2.75rem, calc(${INSET} + 0.25rem))`,
						display: "grid",
						placeItems: "center",
						padding: "0",
						border: "0",
						cursor: "pointer",
						color: "var(--ui-neutral-fg-emphasis)",
						background: fade(start ? "right" : "left"),
						opacity: "0",
						transition: "opacity 160ms ease",
						"& > svg": { inlineSize: "1.75rem", blockSize: "1.75rem" },
						"@media (hover: none)": { display: "none" },
					}),
					when("&:dir(rtl)", raw({ background: fade(start ? "left" : "right") })),
					when("&[hidden]", hidden()),
					when("&[disabled]", raw({ opacity: "0", pointerEvents: "none" })),
					when(
						"&:focus-visible",
						raw({ opacity: "1", outline: "2px solid var(--ui-brand-ring)", outlineOffset: "-2px" }),
					),
					motionReduce(raw({ transition: "none" })),
				]}
			>
				{start ? (
					<ChevronLeftIcon aria-hidden="true" mix={[mirrorInRtl()]} />
				) : (
					<ChevronRightIcon aria-hidden="true" mix={[mirrorInRtl()]} />
				)}
			</button>
		);
	};
}

/**
 * The island inside every {@link VideoShelf}: a hidden marker that reveals and runs the paging
 * buttons. It loads from `@sdxc/ui/video/video-shelf`, which the browser entry maps to an import.
 */
export const VideoShelfSync: EntryComponent<Record<never, never>> = clientEntry(
	"@sdxc/ui/video/video-shelf#VideoShelfSync",
	function VideoShelfSync() {
		return () => <span hidden mix={[videoShelfSteps()]} />;
	},
);
