/**
 * Window or device chrome around a product screenshot or staged UI, optionally set on a
 * tinted stage, built from parts: a chrome bar with lights, title and URL, the framed body,
 * a footer strip and a stage backdrop. The page supplies every string and the framed UI.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { bg, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw, mergeMix } from "@sdxc/u/general";
import { container, gap, hstack, inlineFlex, items, vstack } from "@sdxc/u/layout";
import { overflow } from "@sdxc/u/overflow";
import { atMax } from "@sdxc/u/responsive";
import { bs, is, m, p, pi } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { font, text, truncate, weight } from "@sdxc/u/typography";

/** Corner radius of a framed window or panel; a page sets `--ui-landing-radius-frame` once. */
const FRAME_RADIUS = "var(--ui-landing-radius-frame, 0.75rem)";

/** Chrome density {@link ProductFrame} applies when `variant` is omitted. */
const DEFAULT_VARIANT: ProductFrame.Variant = "window";

/** Stage {@link ProductFrame} applies when `stage` is omitted. */
const DEFAULT_STAGE: ProductFrame.Stage = "none";

/** Translucent line the frame's ring, chrome edge and footer edge draw with. */
const HAIRLINE = "var(--ui-landing-hairline, color-mix(in oklch, CanvasText 8%, transparent))";

/** Fill of the frame and its body, one step above the band behind it. */
const SURFACE = "var(--ui-surface-raised, Canvas)";

/** Chrome bar and footer fill: a hair darker than the body in both schemes. */
const CHROME_FILL = `color-mix(in oklch, ${SURFACE} 96%, black)`;

/** Brand 20% the tinted lift casts. */
const TINT = "color-mix(in oklch, var(--ui-brand-bg-solid) 20%, transparent)";

/** Edge each shadow treatment draws; every one carries a ring so the frame reads on any band. */
const SHADOWS: Record<ProductFrame.Shadow | "device", string> = {
	stage: "var(--ui-shadow-stage)",
	tinted: `0 0 0 1px ${HAIRLINE}, 0 20px 25px -5px ${TINT}, 0 8px 10px -6px ${TINT}`,
	device: `0 0 0 1px ${HAIRLINE}, 0 25px 50px -12px rgb(0 0 0 / 0.25)`,
};

/** Fill of a neutral traffic-light dot: ink at 15%, quiet enough to leave the shot the focus. */
const NEUTRAL_LIGHT = "color-mix(in oklch, var(--ui-neutral-fg-emphasis) 15%, transparent)";

/** Container the framed body declares so a design-width canvas can measure its crop. */
const BODY_CONTAINER = "ui-product-frame-body";

/** Width of the fade a cropped canvas draws at its clipped edge. */
const CROP_FADE = "2rem";

/**
 * Container width under which a stage drops to a thin pad and lets the frame take its full
 * width, so a phone spends its few pixels on the product rather than on the panel.
 */
const STAGE_COMPACT_BELOW = "md";

/** Glow a `backdrop` stage paints when the page passes no backdrop of its own. */
const BACKDROP_GLOW =
	"radial-gradient(ellipse 80% 70% at 50% 0%, color-mix(in oklch, var(--ui-brand-bg-solid) 12%, transparent), transparent 70%)";

/**
 * Prop types for {@link ProductFrame} and its compound parts.
 */
export namespace ProductFrame {
	/**
	 * Outer chrome: a desktop window with a title bar, or a phone-proportioned
	 * device rim.
	 */
	export type Variant = "window" | "device";

	/**
	 * What the frame sits on: the band itself, a tinted panel, or a panel with a
	 * backdrop image or brand glow behind the frame.
	 */
	export type Stage = "none" | "panel" | "backdrop";

	/**
	 * Lift under the frame: the neutral stage shadow, or a brand-tinted two-layer
	 * lift that suits brand and inverse bands.
	 */
	export type Shadow = "stage" | "tinted";

	/**
	 * How a body narrower than `designWidth` shows its content: cropped at the end edge
	 * under a fade, or scaled down whole.
	 */
	export type Fit = "crop" | "scale";

	/**
	 * Props accepted by {@link ProductFrame}.
	 */
	export interface Props extends TagProps<"div"> {
		/** Outer chrome. Defaults to {@link DEFAULT_VARIANT}. */
		variant?: Variant;
		/**
		 * Panel the frame is staged on, centred at 86% of its width, and at full width
		 * under a thin pad below the `md` container. Host props and `mix` land on the stage.
		 * Defaults to {@link DEFAULT_STAGE}.
		 */
		stage?: Stage;
		/**
		 * Lift under the frame. Defaults to `"stage"`, and to a deep drop shadow
		 * on the device variant.
		 */
		shadow?: Shadow;
		/**
		 * The frame's {@link ProductFrame.Chrome}, {@link ProductFrame.Body} and
		 * {@link ProductFrame.Footer}, plus a {@link ProductFrame.Backdrop} on a backdrop stage.
		 */
		children: RemixNode;
	}

	/** What {@link ProductFrame} resolves for its parts. */
	export interface Context {
		stage: Stage;
	}

	/** Every native `<span>` attribute, plus which dots the lights draw. */
	export interface LightsProps extends TagProps<"span"> {
		/** Paints the red/amber/green set instead of neutral ink dots. */
		color?: boolean;
	}

	/** Every native `<div>` attribute, plus the width the framed UI lays out at. */
	export interface BodyProps extends TagProps<"div"> {
		/**
		 * Narrowest width the framed UI lays out at, such as `"56rem"`. A narrower body keeps
		 * the desktop composition and shows it through `fit`, so nothing inside reflows or
		 * truncates on a phone.
		 */
		designWidth?: string;
		/** How a body narrower than `designWidth` shows it. Defaults to `"crop"`. */
		fit?: Fit;
	}
}

/** Selects a stage's backdrop inside the frame. */
const BACKDROP = "[data-product-frame-part='backdrop']";

/**
 * Wraps its parts in soft window or device chrome so a landing media slot reads as a product
 * surface rather than a bare image; `stage` sets it on a tinted panel with room around it.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the frame's markup.
 * @example
 * <ProductFrame>
 * 	<ProductFrame.Chrome>
 * 		<ProductFrame.Lights />
 * 		<ProductFrame.Title>{t("frame.app")}</ProductFrame.Title>
 * 		<ProductFrame.Url>app.example.com</ProductFrame.Url>
 * 	</ProductFrame.Chrome>
 * 	<ProductFrame.Body>
 * 		<img src={shot} alt={t("frame.alt")} />
 * 	</ProductFrame.Body>
 * </ProductFrame>
 * @example
 * <ProductFrame stage="panel" shadow="tinted">
 * 	<ProductFrame.Body>{ui}</ProductFrame.Body>
 * 	<ProductFrame.Footer>{t("frame.caption")}</ProductFrame.Footer>
 * </ProductFrame>
 */
export function ProductFrame(handle: Handle<ProductFrame.Props, ProductFrame.Context>) {
	return () => {
		let { children, mix, shadow, stage, variant, ...rest } = handle.props;
		let resolvedVariant = variant ?? DEFAULT_VARIANT;
		let resolvedStage = stage ?? DEFAULT_STAGE;
		let isStaged = resolvedStage !== "none";
		let isDevice = resolvedVariant === "device";
		let edge = SHADOWS[shadow ?? (isDevice ? "device" : "stage")];
		handle.context.set({ stage: resolvedStage });

		let frame = (
			<div
				{...(isStaged ? {} : rest)}
				data-slot="product-frame"
				data-variant={resolvedVariant}
				data-shadow={shadow}
				mix={mergeMix(
					[
						vstack({ gap: 0, align: "stretch" }),
						overflow("hidden"),
						raw({
							backgroundColor: SURFACE,
							borderRadius: isDevice ? "16% / 8%" : FRAME_RADIUS,
							boxShadow: edge,
						}),
					],
					isStaged
						? [
								/**
								 * The frame stays unpositioned on a stage, so a backdrop written inside it is
								 * placed against the stage and escapes the frame's clip.
								 */
								raw({ marginInline: "auto", maxInlineSize: "86%" }),
								atMax(STAGE_COMPACT_BELOW, raw({ maxInlineSize: "100%" })),
							]
						: mix,
				)}
			>
				{children}
			</div>
		);

		if (!isStaged) return frame;

		return (
			<div
				{...rest}
				data-slot="product-frame-stage"
				data-stage={resolvedStage}
				mix={mergeMix(
					[
						raw({
							/**
							 * Ink at 4% sits one step off whatever band holds the stage, light or dark,
							 * where the tint token matches a light page exactly.
							 */
							backgroundColor: "color-mix(in oklch, var(--ui-neutral-fg-emphasis) 4%, transparent)",
							boxShadow: "inset 0 0 0 1px var(--ui-landing-hairline)",
							position: "relative",
							isolation: "isolate",
							overflow: "hidden",
							borderRadius: "var(--ui-landing-radius-surface, 1rem)",
							paddingInline: "clamp(1rem, 4cqi, 4rem)",
							paddingBlock: "clamp(1rem, 3cqi, 3rem)",
							backgroundImage: resolvedStage === "backdrop" ? BACKDROP_GLOW : "none",
						}),
						when(`&:has(${BACKDROP})`, raw({ backgroundImage: "none" })),
						atMax(STAGE_COMPACT_BELOW, raw({ padding: "0.75rem" })),
					],
					mix,
				)}
			>
				{frame}
			</div>
		);
	};
}

/**
 * The title bar across the frame's top, a hair darker than the body: lights and title at
 * the start, the URL at the end.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the bar.
 * @example
 * <ProductFrame.Chrome>
 * 	<ProductFrame.Lights />
 * 	<ProductFrame.Title>Monitors</ProductFrame.Title>
 * </ProductFrame.Chrome>
 */
ProductFrame.Chrome = function ProductFrameChrome(handle: Handle<TagProps<"div">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				{...rest}
				data-slot="product-frame-chrome"
				mix={mergeMix(
					[
						hstack({ gap: 3, align: "center" }),
						p(2, 3),
						overflow("hidden"),
						raw({ backgroundColor: CHROME_FILL, borderBlockEnd: `1px solid ${HAIRLINE}` }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Three decorative `aria-hidden` title-bar dots, neutral by default so the chrome never pulls
 * the eye ahead of the product inside the frame.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props and the dots' colour.
 * @returns The render function producing the dots.
 * @example <ProductFrame.Lights color />
 */
ProductFrame.Lights = function ProductFrameLights(handle: Handle<ProductFrame.LightsProps>) {
	return () => {
		let { color, mix, ...rest } = handle.props;
		let neutral = raw({ backgroundColor: NEUTRAL_LIGHT });
		let fills = color
			? [bg("danger.solid"), bg("warning.solid"), bg("success.solid")]
			: [neutral, neutral, neutral];

		return (
			<span
				aria-hidden="true"
				{...rest}
				data-slot="product-frame-lights"
				data-color={color ? "true" : undefined}
				mix={mergeMix([inlineFlex(), items("center"), gap(1.5), raw({ flexShrink: "0" })], mix)}
			>
				{fills.map((fill) => (
					<span mix={[is(2.5), bs(2.5), rounded("full"), fill]} />
				))}
			</span>
		);
	};
};

/**
 * The window's title, small and truncated, taking the room between the lights and the URL.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the title.
 * @example <ProductFrame.Title>Monitors</ProductFrame.Title>
 */
ProductFrame.Title = function ProductFrameTitle(handle: Handle<TagProps<"span">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				{...rest}
				data-slot="product-frame-title"
				mix={mergeMix(
					[
						text("xs"),
						weight("medium"),
						fg("neutral"),
						truncate(),
						m(0),
						raw({ flex: "1 1 0", minInlineSize: "0" }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A URL or path as a quiet mono field at the bar's end, never wider than half the bar.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the field.
 * @example <ProductFrame.Url>app.example.com</ProductFrame.Url>
 */
ProductFrame.Url = function ProductFrameUrl(handle: Handle<TagProps<"span">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				{...rest}
				data-slot="product-frame-url"
				mix={mergeMix(
					[
						font("mono"),
						text("xs"),
						fg("neutral.muted"),
						truncate(),
						pi(2),
						raw({ flexShrink: "0", maxInlineSize: "50%", marginInlineStart: "auto" }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The framed product UI, screenshot or staged sample. An image or video child fills its
 * width; with `designWidth` the UI keeps its desktop composition in a narrower body.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the body.
 * @example
 * <ProductFrame.Body designWidth="56rem" fit="scale">
 * 	{dashboard}
 * </ProductFrame.Body>
 */
ProductFrame.Body = function ProductFrameBody(handle: Handle<ProductFrame.BodyProps>) {
	return () => {
		let { children, designWidth, fit, mix, ...rest } = handle.props;
		return (
			<div
				{...rest}
				data-slot="product-frame-body"
				mix={mergeMix(
					[
						overflow("hidden"),
						raw({ backgroundColor: SURFACE }),
						when("& > img, & > video", [
							is("100%"),
							bs("auto"),
							raw({ display: "block", verticalAlign: "middle" }),
						]),
						designWidth ? container(BODY_CONTAINER) : [],
					],
					mix,
				)}
			>
				{designWidth ? (
					<DesignCanvas width={designWidth} fit={fit ?? "crop"}>
						{children}
					</DesignCanvas>
				) : (
					children
				)}
			</div>
		);
	};
};

/**
 * A caption strip under the body, set as 12px muted text on the chrome fill.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the strip.
 * @example <ProductFrame.Footer>Checked from 12 regions</ProductFrame.Footer>
 */
ProductFrame.Footer = function ProductFrameFooter(handle: Handle<TagProps<"div">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				{...rest}
				data-slot="product-frame-footer"
				mix={mergeMix(
					[
						p(2, 3),
						text("xs"),
						fg("neutral.muted"),
						raw({ backgroundColor: CHROME_FILL, borderBlockStart: `1px solid ${HAIRLINE}` }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * An image, video or gradient painted behind the frame across a `stage="backdrop"` panel, in
 * place of the default brand glow; an image fills it cropped. Always `aria-hidden`, and drawn
 * only on a backdrop stage.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the backdrop, or nothing off a backdrop stage.
 * @example
 * <ProductFrame.Backdrop>
 * 	<img src={texture} alt="" />
 * </ProductFrame.Backdrop>
 */
ProductFrame.Backdrop = function ProductFrameBackdrop(handle: Handle<TagProps<"div">>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let context = handle.context.get(ProductFrame) as ProductFrame.Context | undefined;
		if (context?.stage !== "backdrop") return null;
		return (
			<div
				{...rest}
				aria-hidden="true"
				data-slot="product-frame-backdrop"
				data-product-frame-part="backdrop"
				mix={mergeMix(
					[
						raw({ position: "absolute", inset: "0", zIndex: "-1" }),
						when("& > img, & > video, & > svg", [
							raw({ display: "block", inlineSize: "100%", blockSize: "100%", objectFit: "cover" }),
						]),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Props accepted by {@link DesignCanvas}.
 */
interface DesignCanvasProps {
	/** Narrowest width the children lay out at. */
	width: string;
	/** Crop or scale once the body is narrower than `width`. */
	fit: ProductFrame.Fit;
	/** The framed UI. */
	children: RemixNode;
}

/**
 * Lays the framed UI out at least `width` wide inside the body. A body that narrow or wider
 * shows it at full size; a narrower one crops its end edge under a fade, or with `scale`
 * zooms the whole composition down to the body's width.
 *
 * @param handle Runtime handle carrying the design width and fit.
 * @returns The render function producing the canvas.
 */
function DesignCanvas(handle: Handle<DesignCanvasProps>) {
	return () => {
		let { children, fit, width } = handle.props;
		let narrow =
			fit === "scale"
				? raw({
						inlineSize: width,
						zoom: `tan(atan2(100cqi, ${width}))`,
					})
				: [
						raw({
							maskImage: `linear-gradient(to right, #000 calc(100cqi - ${CROP_FADE}), transparent 100cqi)`,
						}),
						when(
							"&:dir(rtl)",
							raw({
								maskImage: `linear-gradient(to left, #000 calc(100cqi - ${CROP_FADE}), transparent 100cqi)`,
							}),
						),
					];

		return (
			<div
				data-slot="product-frame-canvas"
				data-fit={fit}
				mix={[
					raw({ inlineSize: "100%", minInlineSize: fit === "scale" ? "0" : width }),
					atMax(width, BODY_CONTAINER, narrow),
				]}
			>
				{children}
			</div>
		);
	};
}
