/**
 * A product's pictures as parts: a large stage with a rail of thumbnail links on wide screens,
 * and a swipeable strip with dots on a phone. Each thumbnail links to the page showing that
 * picture, so it works without script; the stage zooms under the pointer and opens a Lightbox.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {
	EntryComponent,
	Handle,
	MixinFactory,
	Props as TagProps,
	RemixNode,
} from "@remix-run/component";

import { clientEntry, createMixin } from "@remix-run/component";
import { ZoomInIcon } from "@sdxc/icons";
import { mergeMix, raw } from "@sdxc/u/general";
import { media } from "@sdxc/u/responsive";
import { when } from "@sdxc/u/state";

import { Lightbox } from "../components/lightbox.js";

/** The query below which the gallery becomes a swipeable strip. */
const PHONE = "(max-width: 47.99rem)";

/** Where the zoom applies: a fine pointer that hovers, for a reader who allows motion. */
const ZOOM_QUERY = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

/** How far the stage's picture scales while the pointer is over it. */
const ZOOM_SCALE = 2;

/** Marks a stage whose pointer is already tracked, so a mixin and an island never both listen. */
const TRACKED_ATTRIBUTE = "data-zoom-tracked";

/** The marker attribute the gallery's layout selects its parts by. */
const PART = "data-product-gallery-part";

/** What a part reads when no gallery surrounds it. */
const DEFAULT_CONTEXT: ProductGallery.Context = {
	root: "product-gallery",
	ratio: "4 / 5",
	background: undefined,
};

/** Prop types for {@link ProductGallery} and its parts. */
export namespace ProductGallery {
	/** Props accepted by {@link ProductGallery}; the host is a `<div>`. */
	export interface Props extends TagProps<"div"> {
		/** Every picture's aspect ratio. @default "4 / 5" */
		ratio?: string;
		/** The colour behind every picture. */
		background?: string;
	}

	/** What the gallery shares with its parts. */
	export interface Context {
		/** The prefix of every slide's id. */
		root: string;
		ratio: string;
		background: string | undefined;
	}

	/** Every native `<ul>` attribute. */
	export interface ListProps extends TagProps<"ul"> {}

	/** Props accepted by {@link ProductGallery.Thumbnail}; name it with `aria-label`. */
	export type ThumbnailProps = TagProps<"a"> & {
		/** The page showing this picture, such as `?image=2`. */
		href: string;
		/** Marks the picture on the stage. */
		current?: boolean;
	};

	/** Every native `<div>` attribute; name the picture with `aria-label`. */
	export interface StageProps extends TagProps<"div"> {}

	/** Props accepted by {@link ProductGallery.Zoom}; name it with `aria-label`, such as "Zoom". */
	export type ZoomProps = Omit<Lightbox.TriggerProps, "children"> & {
		children?: RemixNode;
	};

	/** Props accepted by {@link ProductGallery.Slide}; name it with `aria-label`, such as "Front, image 1 of 3". */
	export interface SlideProps extends Omit<TagProps<"li">, "id"> {
		/** The picture's place in the strip from 0, which ids the slide its `.Dot` scrolls to. */
		index: number;
		/** Starts the strip scrolled to this slide. */
		current?: boolean;
	}

	/** Every native `<div>` attribute. */
	export interface DotsProps extends TagProps<"div"> {}

	/** Props accepted by {@link ProductGallery.Dot}; its `title` names the picture. */
	export type DotProps = Pick<TagProps<"a">, "id" | "mix" | "title"> & {
		/** The place of the slide it scrolls to, from 0. */
		index: number;
		/** Marks the slide shown first. */
		current?: boolean;
	};

	/** Props {@link ProductGalleryZoom} serializes for hydration. */
	export type ZoomLiveProps = {
		/** The id of the stage whose zoom follows the pointer. */
		stage: string;
	};
}

/**
 * Reads the nearest gallery's shared frame, or the defaults when a part renders alone.
 *
 * @param handle Runtime handle of the part performing the lookup.
 */
function readGallery(handle: Handle<unknown, any>): ProductGallery.Context {
	return (
		(handle.context.get(ProductGallery) as ProductGallery.Context | undefined) ?? DEFAULT_CONTEXT
	);
}

/**
 * Moves the zoom's origin to the pointer while a mouse is over the stage, so the part under
 * it is what grows. Touch and pen leave the origin centred.
 *
 * @param stage The element carrying {@link zoomOnHover}'s styles.
 * @param signal Detaches the listeners.
 */
function trackZoom(stage: HTMLElement, signal: AbortSignal): void {
	if (stage.hasAttribute(TRACKED_ATTRIBUTE)) return;
	stage.setAttribute(TRACKED_ATTRIBUTE, "");
	signal.addEventListener("abort", () => stage.removeAttribute(TRACKED_ATTRIBUTE));
	stage.addEventListener(
		"pointermove",
		(event) => {
			if (event.pointerType !== "mouse") return;
			let box = stage.getBoundingClientRect();
			let x = ((event.clientX - box.left) / box.width) * 100;
			let y = ((event.clientY - box.top) / box.height) * 100;
			stage.style.setProperty("--ui-zoom-x", `${Math.min(100, Math.max(0, x))}%`);
			stage.style.setProperty("--ui-zoom-y", `${Math.min(100, Math.max(0, y))}%`);
		},
		{ signal },
	);
	stage.addEventListener(
		"pointerleave",
		() => {
			stage.style.removeProperty("--ui-zoom-x");
			stage.style.removeProperty("--ui-zoom-y");
		},
		{ signal },
	);
}

/**
 * Zooms an element's first child to twice its size while a mouse hovers it, growing from
 * the point under the pointer. It applies only where the device hovers with a fine pointer
 * and the reader allows motion, so touch screens and reduced motion keep the plain picture.
 *
 * @example <div mix={[zoomOnHover()]}><img src="/poster.jpg" alt="" /></div>
 */
export const zoomOnHover: MixinFactory<HTMLElement> = createMixin<HTMLElement>((handle) => {
	handle.addEventListener("insert", (event) => trackZoom(event.node, handle.signal));
	return () => (
		<handle.element
			mix={[
				raw({ overflow: "clip" }),
				media(
					ZOOM_QUERY,
					raw({
						cursor: "zoom-in",
						"& > :first-child": {
							transformOrigin: "var(--ui-zoom-x, 50%) var(--ui-zoom-y, 50%)",
							transition: "transform 200ms ease-out",
						},
						"&:hover > :first-child": { transform: `scale(${ZOOM_SCALE})` },
					}),
				),
			]}
		/>
	);
});

/** The style every picture layer shares: fills its frame at the gallery's ratio. */
function frame(ratio: string, background: string | undefined) {
	return raw({
		position: "relative",
		display: "grid",
		aspectRatio: ratio,
		overflow: "clip",
		borderRadius: "var(--ui-radius-md, 0.5rem)",
		backgroundColor: background ?? "var(--ui-neutral-bg-tint)",
		"& > *": { gridArea: "1 / 1" },
		"& img, & svg": {
			display: "block",
			inlineSize: "100%",
			blockSize: "100%",
			objectFit: "cover",
		},
	});
}

/**
 * Renders the gallery. Wide, the `.Stage` sits beside a rail of `.Thumbnails` with the
 * `.Zoom` button over its corner; on a phone, every picture sits in a scroll-snap `.Strip`
 * over its `.Dots`, and the rail, stage and zoom hide whatever display a caller gives them.
 *
 * @example
 * <ProductGallery>
 * 	<ProductGallery.Thumbnails>{images.map((image) => <ProductGallery.Thumbnail href={image.href} current={image.id === shown.id} aria-label={image.alt}>{image.media}</ProductGallery.Thumbnail>)}</ProductGallery.Thumbnails>
 * 	<ProductGallery.Stage aria-label={shown.alt}>{shown.media}</ProductGallery.Stage>
 * 	<ProductGallery.Zoom lightbox="poster-photos" index={shownIndex} aria-label="Zoom" />
 * 	<ProductGallery.Strip>{images.map((image, index) => <ProductGallery.Slide index={index} aria-label={image.alt}>{image.media}</ProductGallery.Slide>)}</ProductGallery.Strip>
 * 	<ProductGallery.Dots>{images.map((image, index) => <ProductGallery.Dot index={index} title={image.alt} />)}</ProductGallery.Dots>
 * </ProductGallery>
 */
export function ProductGallery(handle: Handle<ProductGallery.Props, ProductGallery.Context>) {
	return () => {
		let { background, id, mix, ratio = "4 / 5", ...rest } = handle.props;
		let root = id ?? `${handle.id}-gallery`;
		handle.context.set({ root, ratio, background });
		return (
			<div
				data-slot="product-gallery"
				{...rest}
				id={id}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplateColumns: "minmax(0, 1fr)",
							alignItems: "start",
							gap: "0.75rem",
							[`&:has(> [${PART}=thumbnails])`]: {
								gridTemplateColumns: "4.5rem minmax(0, 1fr)",
							},
							[`& > [${PART}=thumbnails]`]: { gridColumn: "1", gridRow: "1" },
							[`& > [${PART}=stage], & > [${PART}=zoom]`]: { gridColumn: "-2", gridRow: "1" },
						}),
						media(
							PHONE,
							raw({
								display: "block",
								[`& > [${PART}=thumbnails], & > [${PART}=stage], & > [${PART}=zoom]`]: {
									display: "none !important",
								},
							}),
						),
					],
					mix,
				)}
			/>
		);
	};
}

/** The rail of `.Thumbnail` links beside the stage; the gallery hides it on a phone. */
ProductGallery.Thumbnails = function ProductGalleryThumbnails(
	handle: Handle<ProductGallery.ListProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="product-gallery-thumbnails"
				{...rest}
				data-product-gallery-part="thumbnails"
				mix={mergeMix(
					[raw({ display: "grid", gap: "0.5rem", margin: "0", padding: "0", listStyle: "none" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * One picture in the rail, a link to the page showing it, so it works without script; the
 * `current` one is ringed and marked `aria-current`.
 *
 * @example <ProductGallery.Thumbnail href="?image=back" aria-label="Back">{media}</ProductGallery.Thumbnail>
 */
ProductGallery.Thumbnail = function ProductGalleryThumbnail(
	handle: Handle<ProductGallery.ThumbnailProps>,
) {
	return () => {
		let { current = false, mix, ...rest } = handle.props;
		let gallery = readGallery(handle);
		return (
			<li>
				<a
					data-slot="product-gallery-thumbnail"
					{...rest}
					aria-current={current ? "true" : undefined}
					mix={mergeMix(
						[
							frame(gallery.ratio, gallery.background),
							raw({
								borderRadius: "var(--ui-radius-sm, 0.375rem)",
								opacity: "0.72",
								boxShadow: "inset 0 0 0 1px var(--ui-neutral-border)",
							}),
							when("&:hover", raw({ opacity: "1" })),
							when(
								"&[aria-current='true']",
								raw({
									opacity: "1",
									outline: "2px solid var(--ui-neutral-fg-emphasis)",
									outlineOffset: "2px",
								}),
							),
							when(
								"&:focus-visible",
								raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "2px" }),
							),
						],
						mix,
					)}
				/>
			</li>
		);
	};
};

/**
 * The large picture, named by its `aria-label`, zooming under a mouse; the gallery hides it on a phone.
 * It brings its own island, so the zoom follows the pointer once the page hydrates.
 */
ProductGallery.Stage = function ProductGalleryStage(handle: Handle<ProductGallery.StageProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let gallery = readGallery(handle);
		let stageId = `${gallery.root}-stage`;
		return (
			<>
				<div
					role="img"
					id={stageId}
					data-slot="product-gallery-stage"
					{...rest}
					data-product-gallery-part="stage"
					mix={mergeMix([frame(gallery.ratio, gallery.background), zoomOnHover()], mix)}
				>
					<div mix={[raw({ display: "grid", inlineSize: "100%", blockSize: "100%" })]}>
						{children}
					</div>
				</div>
				<ProductGalleryZoom stage={stageId} />
			</>
		);
	};
};

/**
 * A round button over the stage's bottom-end corner that opens a root Lightbox at the
 * picture on the stage; a magnifier when it has no children. The gallery hides it on a phone.
 *
 * @example <ProductGallery.Zoom lightbox="poster-photos" index={1} aria-label="Zoom" />
 */
ProductGallery.Zoom = function ProductGalleryZoomButton(handle: Handle<ProductGallery.ZoomProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<Lightbox.Trigger
				data-slot="product-gallery-zoom"
				{...rest}
				data-product-gallery-part="zoom"
				mix={mergeMix(
					[
						raw({
							zIndex: "1",
							alignSelf: "end",
							justifySelf: "end",
							margin: "0.75rem",
							display: "inline-grid",
							placeItems: "center",
							inlineSize: "2.75rem",
							blockSize: "2.75rem",
							borderRadius: "999px",
							color: "var(--ui-neutral-fg-emphasis)",
							backgroundColor: "var(--ui-bg-raised, var(--ui-bg, white))",
							boxShadow: "0 0 0 1px var(--ui-neutral-border)",
						}),
					],
					mix,
				)}
			>
				{children ?? <ZoomInIcon size={20} aria-hidden="true" />}
			</Lightbox.Trigger>
		);
	};
};

/** The phone's swipeable strip of `.Slide`s, one picture wide and snapping to each. */
ProductGallery.Strip = function ProductGalleryStrip(handle: Handle<ProductGallery.ListProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="product-gallery-strip"
				{...rest}
				mix={mergeMix(
					[
						raw({ display: "none" }),
						media(
							PHONE,
							raw({
								display: "flex",
								gap: "0.5rem",
								margin: "0",
								padding: "0",
								listStyle: "none",
								overflowX: "auto",
								scrollSnapType: "x mandatory",
								overscrollBehaviorX: "contain",
								scrollbarWidth: "none",
							}),
						),
						when("&::-webkit-scrollbar", raw({ display: "none" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One picture in the strip, named by its `aria-label` and ided by its `index` for its
 * `.Dot`; the strip starts scrolled to the `current` one.
 *
 * @example <ProductGallery.Slide index={0} current aria-label="Front, image 1 of 3">{media}</ProductGallery.Slide>
 */
ProductGallery.Slide = function ProductGallerySlide(handle: Handle<ProductGallery.SlideProps>) {
	return () => {
		let { current = false, index, mix, ...rest } = handle.props;
		let gallery = readGallery(handle);
		return (
			<li
				role="img"
				data-slot="product-gallery-slide"
				{...rest}
				id={`${gallery.root}-slide-${index + 1}`}
				mix={mergeMix(
					[
						frame(gallery.ratio, gallery.background),
						raw({ flex: "0 0 100%", scrollSnapAlign: "center" }),
						current ? raw({ scrollInitialTarget: "nearest" } as never) : undefined,
					],
					mix,
				)}
			/>
		);
	};
};

/** The row of `.Dot`s under the strip, hidden from assistive tech and shown on a phone only. */
ProductGallery.Dots = function ProductGalleryDots(handle: Handle<ProductGallery.DotsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				aria-hidden="true"
				data-slot="product-gallery-dots"
				{...rest}
				mix={mergeMix(
					[
						raw({ display: "none" }),
						media(
							PHONE,
							raw({
								display: "flex",
								justifyContent: "center",
								gap: "0.375rem",
								marginBlockStart: "0.625rem",
							}),
						),
					],
					mix,
				)}
			/>
		);
	};
};

/** One dot, a link scrolling the strip to the slide at `index`, filled for the `current` one. */
ProductGallery.Dot = function ProductGalleryDot(handle: Handle<ProductGallery.DotProps>) {
	return () => {
		let { current = false, index, mix, ...rest } = handle.props;
		let gallery = readGallery(handle);
		return (
			<a
				href={`#${gallery.root}-slide-${index + 1}`}
				tabIndex={-1}
				data-slot="product-gallery-dot"
				{...rest}
				data-current={current ? "" : undefined}
				mix={mergeMix(
					[
						raw({
							inlineSize: "0.375rem",
							blockSize: "0.375rem",
							borderRadius: "999px",
							backgroundColor: "var(--ui-neutral-border-strong)",
						}),
						when("&[data-current]", raw({ backgroundColor: "var(--ui-neutral-fg-emphasis)" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Makes a server-rendered stage's zoom follow the pointer. {@link ProductGallery.Stage} renders it
 * beside itself, and it loads from `@sdxc/ui/commerce/product-gallery`.
 */
export const ProductGalleryZoom: EntryComponent<ProductGallery.ZoomLiveProps> = clientEntry(
	"@sdxc/ui/commerce/product-gallery#ProductGalleryZoom",
	function ProductGalleryZoom(handle: Handle<ProductGallery.ZoomLiveProps>) {
		handle.queueTask(() => {
			let stage = document.getElementById(handle.props.stage);
			if (stage === null || handle.signal.aborted) return;
			trackZoom(stage, handle.signal);
		});
		return () => <span hidden data-slot="product-gallery-zoom-live" />;
	},
);
