/**
 * A full-screen photo viewer for a gallery, as a native `<dialog>` a trigger opens through
 * Invoker Commands. Every photo sits in a scroll-snap track with its own address, so swiping
 * and the step links work without script; a small island adds arrow keys and opening at a photo.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { clientEntry } from "@remix-run/component";
import { ChevronLeftIcon, ChevronRightIcon, XIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { outline } from "@sdxc/u/color";
import { raw, mergeMix } from "@sdxc/u/general";
import { container } from "@sdxc/u/layout";
import { at, motionReduce, motionSafe, startingStyle } from "@sdxc/u/responsive";
import { when } from "@sdxc/u/state";
import { tabularNums } from "@sdxc/u/typography";

import { lightboxControls } from "../mixins/lightbox-controls.js";
import { itemKey } from "../utils/item-key.js";

/** Container the viewer names, so its step buttons move beside the photo once there is room. */
const CONTAINER_NAME = "ui-lightbox";

/** Width from which the step buttons sit in their own gutters instead of over the photo. */
const GUTTER_WIDTH = "48rem";

/** Words the controls are named by when `labels` leaves them out. */
const DEFAULT_LABELS: Lightbox.Labels = {
	close: "Close",
	previous: "Previous photo",
	next: "Next photo",
};

/** The round, 44px control shared by the close button and the step links. */
const CONTROL_STYLES = raw({
	display: "inline-grid",
	placeItems: "center",
	inlineSize: "2.75rem",
	blockSize: "2.75rem",
	padding: 0,
	border: 0,
	borderRadius: "999px",
	background: "rgb(0 0 0 / 0.55)",
	color: "white",
	cursor: "pointer",
	textDecoration: "none",
	zIndex: 1,
});

/**
 * Prop types for {@link Lightbox} and its compound parts.
 */
export namespace Lightbox {
	/** The words each control is named by. */
	export interface Labels {
		/** @default "Close" */
		close: string;
		/** @default "Previous photo" */
		previous: string;
		/** @default "Next photo" */
		next: string;
	}

	/**
	 * Every native `<dialog>` attribute, plus the gallery, drawn one {@link Lightbox.Slide}
	 * per item by the render function given as children.
	 *
	 * @template T The caller's own record for one photo.
	 */
	export interface Props<T> extends Omit<TagProps<"dialog">, "children" | "open"> {
		/** Targeted by each trigger's `commandfor`, and the prefix of every photo's own id. */
		id: string;
		/** The gallery's name, such as "Photos of Fern Cabin", read when the viewer opens. */
		label: string;
		items: readonly T[];
		/** Draws one photo as a {@link Lightbox.Slide}. */
		children: (item: T, index: number) => RemixNode;
		/**
		 * Renders the viewer already open at this zero-based photo, for a page whose address
		 * names one (`?photo=3`). Without script it is a non-modal dialog covering the page;
		 * the island reopens it as a modal.
		 */
		initial?: number;
		labels?: Partial<Labels>;
	}

	/** What the viewer shares with every slide it draws. */
	export interface Context {
		id: string;
		labels: Labels;
	}

	/** Native `<figure>` attributes, with a `.Image` or `.Art` and an optional `.Caption` inside. */
	export interface SlideProps extends TagProps<"figure"> {}

	/** Native `<img>` attributes; `alt` says what the photo shows. */
	export interface ImageProps extends Omit<
		TagProps<"img">,
		"alt" | "role" | "aria-label" | "aria-labelledby" | "title"
	> {
		alt: string;
	}

	/**
	 * Native `<div>` attributes, with drawn content standing in for a photo as children, such
	 * as an inline SVG with a `viewBox`, scaled to fit as an image would be.
	 */
	export interface ArtProps extends Omit<TagProps<"div">, "aria-label"> {
		/** What the drawing shows, for a reader who cannot see it. */
		"aria-label": string;
	}

	/** Native `<span>` attributes, with the line under the photo as children. */
	export interface CaptionProps extends TagProps<"span"> {}

	/** Every native `<button>` attribute, plus the viewer and photo it opens. */
	export interface TriggerProps extends Omit<TagProps<"button">, "commandfor" | "command"> {
		/** `id` of the {@link Lightbox} this opens. */
		lightbox: string;
		/**
		 * Zero-based photo the viewer opens at once the island has loaded.
		 *
		 * @default 0
		 */
		index?: number;
	}
}

/** The id of photo `index`, one-based so it reads like the counter (`photos-photo-3`). */
function slideId(id: string, index: number): string {
	return `${id}-photo-${index + 1}`;
}

/**
 * Loads the viewer's script: the hidden host whose mixin wires the arrow keys, the
 * index-aware triggers and the live region. It loads from `@sdxc/ui/lightbox`, which the
 * app's browser entry maps; {@link Lightbox} renders it, so a page never places it itself.
 */
export const LightboxControls: EntryComponent<Record<never, never>> = clientEntry(
	"@sdxc/ui/lightbox#LightboxControls",
	function LightboxControls() {
		return () => <span hidden mix={[lightboxControls()]} />;
	},
);

/**
 * Renders the viewer: a full-screen dark `<dialog>` with a close button and the slide the
 * render function draws for each item, every slide numbered "n / N" with step links to its
 * neighbours. Opened from a {@link Lightbox.Trigger}; Escape and the close button dismiss it.
 *
 * @param handle Runtime handle carrying the dialog's props.
 * @returns The render function producing the viewer's markup.
 * @template T The caller's own record for one photo.
 * @example
 * <Lightbox id="cabin-photos" label="Photos of Fern Cabin" items={photos}>
 * 	{(photo) => <Lightbox.Slide key={photo.src}><Lightbox.Image src={photo.src} alt={photo.alt} /><Lightbox.Caption>{photo.room}</Lightbox.Caption></Lightbox.Slide>}
 * </Lightbox>
 * @example
 * <Lightbox id="cabin-photos" label="Photos" items={photos} initial={Number(url.searchParams.get("photo")) - 1}>{drawPhoto}</Lightbox>
 */
export function Lightbox<T>(handle: Handle<Lightbox.Props<T>, Lightbox.Context>) {
	return () => {
		let { id, label, items, children, initial, labels, mix, ...rest } = handle.props;
		let words = { ...DEFAULT_LABELS, ...labels };
		let total = items.length;
		handle.context.set({ id, labels: words });
		let start = initial === undefined ? undefined : Math.max(0, Math.min(total - 1, initial));

		return (
			<dialog
				{...rest}
				id={id}
				aria-label={label}
				open={start !== undefined}
				data-lightbox-initial={start === undefined ? undefined : String(start)}
				data-slot="lightbox"
				mix={mergeMix(
					[
						raw({
							position: "fixed",
							inset: 0,
							inlineSize: "auto",
							blockSize: "auto",
							maxInlineSize: "none",
							maxBlockSize: "none",
							margin: 0,
							padding: 0,
							border: 0,
							overflow: "hidden",
							background: "rgb(12 12 14)",
							color: "white",
							colorScheme: "dark",
							zIndex: 50,
							opacity: 1,
						}),
						container(CONTAINER_NAME, "inline-size"),
						when("&[open]", raw({ display: "block" })),
						when("&::backdrop", raw({ background: "rgb(0 0 0 / 0.9)" })),
						motionSafe([
							raw({
								transition:
									"opacity 160ms ease-out, display 160ms allow-discrete, overlay 160ms allow-discrete",
							}),
							startingStyle(when("&[open]", raw({ opacity: 0 }))),
						]),
					],
					mix,
				)}
			>
				<LightboxControls />
				<button
					type="button"
					commandfor={id}
					command="close"
					aria-label={words.close}
					data-slot="lightbox-close"
					mix={[
						CONTROL_STYLES,
						raw({ position: "absolute", insetBlockStart: "0.75rem", insetInlineEnd: "0.75rem" }),
						when("&:focus-visible", outline({ color: "white", offset: 2, width: 2 })),
					]}
				>
					<XIcon size={20} />
				</button>
				<p role="status" data-lightbox-status="" mix={[visuallyHidden()]} />
				<div
					data-lightbox-track=""
					data-slot="lightbox-track"
					mix={[
						raw({
							display: "flex",
							blockSize: "100%",
							overflowX: "auto",
							overflowY: "hidden",
							scrollSnapType: "x mandatory",
							overscrollBehaviorX: "contain",
							scrollbarWidth: "none",
						}),
						when("&::-webkit-scrollbar", raw({ display: "none" })),
						motionSafe(raw({ scrollBehavior: "smooth" })),
						motionReduce(raw({ scrollBehavior: "auto" })),
					]}
				>
					{items.map((item, index) => {
						let node = children(item, index);
						return (
							<SlideScope
								key={itemKey(node, index)}
								index={index}
								total={total}
								initial={index === start}
							>
								{node}
							</SlideScope>
						);
					})}
				</div>
			</dialog>
		);
	};
}

namespace SlideScope {
	export interface Props {
		index: number;
		total: number;
		/** Whether the server opened the viewer here, which snaps the track to it on first paint. */
		initial: boolean;
		children?: RemixNode;
	}

	/** Where one slide sits in the gallery. */
	export interface Context {
		index: number;
		total: number;
		initial: boolean;
	}
}

/** Hands the slide drawn inside it its place in the gallery. */
function SlideScope(handle: Handle<SlideScope.Props, SlideScope.Context>) {
	return () => {
		let { children, index, initial, total } = handle.props;
		handle.context.set({ index, initial, total });
		return <>{children}</>;
	};
}

/**
 * The slide's place in the gallery, or the first of one when drawn outside a viewer.
 *
 * @param handle The part's handle.
 * @returns The slide's index, the gallery's size and whether the viewer opens on it.
 */
function readSlide<P>(handle: Handle<P>): SlideScope.Context {
	return (
		(handle.context.get(SlideScope) as SlideScope.Context | undefined) ?? {
			index: 0,
			total: 1,
			initial: false,
		}
	);
}

namespace SlidePlace {
	export interface Props {
		place: Place;
		children?: RemixNode;
	}

	/** The part of a slide one pass over its children draws. */
	export type Place = "media" | "caption";
}

/**
 * One pass over a slide's children, telling each part which region is being drawn, so the
 * photo fills the space above and the caption joins the counter however the caller orders them.
 */
function SlidePlace(handle: Handle<SlidePlace.Props, SlidePlace.Place>) {
	return () => {
		handle.context.set(handle.props.place);
		return <>{handle.props.children}</>;
	};
}

/**
 * Whether a part belongs to the region being drawn; a part outside a slide always renders.
 *
 * @param handle The part's handle.
 * @param place The region the part belongs to.
 */
function inPlace<P>(handle: Handle<P>, place: SlidePlace.Place): boolean {
	let current = handle.context.get(SlidePlace) as SlidePlace.Place | undefined;
	return current === undefined || current === place;
}

/**
 * One photo filling the track: its `.Image` or `.Art` contained in the space above the
 * counter and its `.Caption`, with a link to each neighbour that addresses it by id. On a
 * narrow viewer the counter keeps its own line, so the photo's space stays the same.
 *
 * @param handle Runtime handle carrying the figure's props.
 * @returns The render function producing the slide's markup.
 */
Lightbox.Slide = function LightboxSlide(handle: Handle<Lightbox.SlideProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let viewer = (handle.context.get(Lightbox) as Lightbox.Context | undefined) ?? {
			id: handle.id,
			labels: DEFAULT_LABELS,
		};
		let { index, initial, total } = readSlide(handle);
		let hasPrevious = index > 0;
		let hasNext = index < total - 1;

		return (
			<figure
				{...rest}
				id={slideId(viewer.id, index)}
				data-lightbox-slide=""
				data-slot="lightbox-slide"
				mix={mergeMix(
					[
						raw({
							position: "relative",
							flex: "0 0 100%",
							display: "grid",
							gridTemplateRows: "minmax(0, 1fr) auto",
							gap: "0.75rem",
							margin: 0,
							paddingBlock: "4rem 1rem",
							scrollSnapAlign: "center",
							minInlineSize: 0,
						}),
						initial ? raw({ scrollInitialTarget: "nearest" } as never) : undefined,
						at(GUTTER_WIDTH, CONTAINER_NAME, raw({ paddingInline: "4.5rem" })),
					],
					mix,
				)}
			>
				<SlidePlace place="media">{children}</SlidePlace>
				<figcaption
					mix={[
						raw({
							display: "flex",
							flexDirection: "column",
							gap: "0.25rem",
							alignItems: "center",
							paddingInline: "1rem",
							fontSize: "0.875rem",
							lineHeight: 1.4,
							textAlign: "center",
							color: "rgb(255 255 255 / 0.86)",
						}),
						at(
							GUTTER_WIDTH,
							CONTAINER_NAME,
							raw({
								flexDirection: "row",
								flexWrap: "wrap",
								gap: "0.75rem",
								alignItems: "baseline",
								justifyContent: "center",
							}),
						),
					]}
				>
					<span
						data-lightbox-announce=""
						data-slot="lightbox-counter"
						mix={[tabularNums(), raw({ color: "rgb(255 255 255 / 0.6)" })]}
					>
						{`${index + 1} / ${total}`}
					</span>
					<SlidePlace place="caption">{children}</SlidePlace>
				</figcaption>
				{hasPrevious ? (
					<LightboxStep
						href={`#${slideId(viewer.id, index - 1)}`}
						to={index - 1}
						label={viewer.labels.previous}
						side="start"
					/>
				) : null}
				{hasNext ? (
					<LightboxStep
						href={`#${slideId(viewer.id, index + 1)}`}
						to={index + 1}
						label={viewer.labels.next}
						side="end"
					/>
				) : null}
			</figure>
		);
	};
};

/**
 * The photo, contained in the slide's space; it loads eagerly on the slide the viewer opens
 * at and lazily everywhere else.
 *
 * @param handle Runtime handle carrying the image's props.
 * @returns The render function producing the image.
 */
Lightbox.Image = function LightboxImage(handle: Handle<Lightbox.ImageProps>) {
	return () => {
		if (!inPlace(handle, "media")) return null;
		let { alt, mix, ...rest } = handle.props;
		let { initial } = readSlide(handle);
		return (
			<img
				loading={initial ? "eager" : "lazy"}
				decoding="async"
				{...rest}
				alt={alt}
				data-slot="lightbox-image"
				mix={mergeMix(
					[
						raw({
							display: "block",
							inlineSize: "100%",
							blockSize: "100%",
							minBlockSize: 0,
							objectFit: "contain",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Drawn content standing in for a photo, announced as one image by its `aria-label`; an SVG
 * inside it scales to fill the slide's space.
 *
 * @param handle Runtime handle carrying the box's props.
 * @returns The render function producing the drawing's box.
 */
Lightbox.Art = function LightboxArt(handle: Handle<Lightbox.ArtProps>) {
	return () => {
		if (!inPlace(handle, "media")) return null;
		let { mix, ...rest } = handle.props;
		return (
			<div
				role="img"
				{...rest}
				data-slot="lightbox-art"
				mix={mergeMix(
					[
						raw({
							display: "grid",
							placeItems: "center",
							minBlockSize: 0,
							overflow: "hidden",
						}),
						when("& > svg", raw({ inlineSize: "100%", blockSize: "100%" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The line under the photo, such as the room it shows, read with the counter when the slide
 * comes into view.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the caption.
 */
Lightbox.Caption = function LightboxCaption(handle: Handle<Lightbox.CaptionProps>) {
	return () => {
		if (!inPlace(handle, "caption")) return null;
		return <span {...handle.props} data-lightbox-announce="" data-slot="lightbox-caption" />;
	};
};

/** Props {@link LightboxStep} reads. */
interface LightboxStepProps {
	href: string;
	to: number;
	label: string;
	side: "start" | "end";
}

/**
 * A round link to a neighbouring photo, centred on the slide's edge: over the photo on a
 * phone, in the slide's own gutter once the viewer is wide. The chevron mirrors under RTL.
 *
 * @param handle Runtime handle carrying the link's target and side.
 * @returns The render function producing the link's markup.
 */
function LightboxStep(handle: Handle<LightboxStepProps>) {
	return () => {
		let { href, to, label, side } = handle.props;

		return (
			<a
				href={href}
				aria-label={label}
				data-lightbox-to={String(to)}
				data-slot={side === "start" ? "lightbox-previous" : "lightbox-next"}
				mix={[
					CONTROL_STYLES,
					raw({
						position: "absolute",
						insetBlockStart: "50%",
						translate: "0 -50%",
						[side === "start" ? "insetInlineStart" : "insetInlineEnd"]: "0.5rem",
					}),
					when(":dir(rtl) > &", raw({ scale: "-1 1" })),
					when("&:focus-visible", outline({ color: "white", offset: 2, width: 2 })),
				]}
			>
				{side === "start" ? <ChevronLeftIcon size={22} /> : <ChevronRightIcon size={22} />}
			</a>
		);
	};
}

/**
 * Renders a button that opens the viewer named by `lightbox` as a modal, at photo `index`
 * once the island has loaded. It is unstyled apart from a focus ring, so a thumbnail or a
 * "Show all photos" label inside it sets its look.
 *
 * @param handle Runtime handle carrying the button's props.
 * @returns The render function producing the trigger's markup.
 * @example
 * <Lightbox.Trigger lightbox="cabin-photos" index={3} aria-label="Open photo 4"><img src={thumb} alt="" /></Lightbox.Trigger>
 */
Lightbox.Trigger = function LightboxTrigger(handle: Handle<Lightbox.TriggerProps>) {
	return () => {
		let { lightbox, index, mix, ...rest } = handle.props;

		return (
			<button
				type="button"
				{...rest}
				commandfor={lightbox}
				command="show-modal"
				data-lightbox-index={String(index ?? 0)}
				data-slot="lightbox-trigger"
				mix={mergeMix(
					[
						raw({
							display: "block",
							padding: 0,
							border: 0,
							background: "none",
							color: "inherit",
							font: "inherit",
							textAlign: "inherit",
							cursor: "zoom-in",
						}),
						when("&:focus-visible", outline({ color: "brand.ring", offset: 2, width: 2 })),
					],
					mix,
				)}
			/>
		);
	};
};
