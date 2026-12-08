/**
 * A product in a shop's grid as pieces a caller arranges: its picture at a fixed ratio with
 * badges and a control over the corners, the title, a subtitle, the price and the colours it
 * comes in. The title's link covers the whole card, so the card is one tab stop.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { visuallyHidden } from "@sdxc/u/a11y";
import { mergeMix, raw } from "@sdxc/u/general";
import { motionReduce } from "@sdxc/u/responsive";
import { when } from "@sdxc/u/state";

/** The marker attribute the card's layout selects its parts by. */
const PART = "data-product-card-part";

/** The picture and hover picture fill their layer whatever element the caller passes. */
const MEDIA_FILL = {
	"& > img, & > picture, & > svg": {
		display: "block",
		inlineSize: "100%",
		blockSize: "100%",
		objectFit: "cover",
	},
};

/** What a picture layer reads when no `.Media` surrounds it. */
const DEFAULT_MEDIA: ProductCard.MediaContext = { background: undefined };

/** Prop types for {@link ProductCard} and its parts. */
export namespace ProductCard {
	/** Every native `<article>` attribute. */
	export interface Props extends TagProps<"article"> {}

	/** Every native `<div>` attribute, plus the frame's ratio and colour. */
	export interface MediaProps extends TagProps<"div"> {
		/** The picture's aspect ratio. @default "4 / 5" */
		ratio?: string;
		/** Any CSS colour behind the picture. */
		background?: string;
	}

	/** What `.Media` shares with the picture layers inside it. */
	export interface MediaContext {
		background: string | undefined;
	}

	/** Every native `<div>` attribute. */
	export interface DivProps extends TagProps<"div"> {}

	/** Every native heading attribute, plus its level. */
	export interface TitleProps extends TagProps<"h3"> {
		/** @default 3 */
		level?: 2 | 3 | 4;
	}

	/** Every native `<a>` attribute; `href` is the product's page. */
	export type LinkProps = TagProps<"a"> & {
		href: string;
	};

	/** Every native `<p>` attribute. */
	export interface SubtitleProps extends TagProps<"p"> {}

	/** Every native `<ul>` attribute; name the list with `aria-label`. */
	export interface SwatchesProps extends TagProps<"ul"> {}

	/** Every native `<li>` attribute, plus the colour it shows. */
	export interface SwatchProps extends TagProps<"li"> {
		/** The colour's name; its tooltip and its text for assistive tech. */
		name: string;
		/** Any CSS colour or gradient. */
		color: string;
	}

	/** Every native `<li>` attribute; the children count the colours left out, such as "+3". */
	export interface SwatchMoreProps extends TagProps<"li"> {}
}

/**
 * Renders the card: the `.Media` above the text parts, stacked in the order written. A
 * `.Link` inside `.Title` fills the article through its `::after`, so a click anywhere
 * opens the product, while `.Badges` and `.Action` sit on a layer above it to stay reachable.
 *
 * @example
 * <ProductCard>
 * 	<ProductCard.Media>
 * 		<ProductCard.Image><img src="/dune.jpg" alt="" /></ProductCard.Image>
 * 	</ProductCard.Media>
 * 	<ProductCard.Title><ProductCard.Link href="/posters/dune">Dune at dusk</ProductCard.Link></ProductCard.Title>
 * 	<ProductCard.Price><Price amount={4500} currency="USD" /></ProductCard.Price>
 * </ProductCard>
 */
export function ProductCard(handle: Handle<ProductCard.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<article
				data-slot="product-card"
				{...rest}
				data-product-card=""
				mix={mergeMix(
					[
						raw({
							position: "relative",
							display: "grid",
							alignContent: "start",
							gap: "0.25rem",
							minInlineSize: "0",
							[`& > [${PART}=media]`]: { marginBlockEnd: "0.5rem" },
						}),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * The picture's frame at `ratio` on `background`, holding the `.Image`, an optional
 * `.HoverImage`, and the `.Badges` and `.Action` over its corners.
 *
 * @example <ProductCard.Media ratio="1 / 1" background="#f4f2ee">…</ProductCard.Media>
 */
ProductCard.Media = function ProductCardMedia(
	handle: Handle<ProductCard.MediaProps, ProductCard.MediaContext>,
) {
	return () => {
		let { background, mix, ratio = "4 / 5", ...rest } = handle.props;
		handle.context.set({ background });
		return (
			<div
				data-slot="product-card-media"
				{...rest}
				data-product-card-part="media"
				mix={mergeMix(
					[
						raw({
							position: "relative",
							aspectRatio: ratio,
							overflow: "clip",
							borderRadius: "var(--ui-radius-md, 0.5rem)",
							backgroundColor: background ?? "var(--ui-neutral-bg-tint)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** The product's picture, filling the frame. */
ProductCard.Image = function ProductCardImage(handle: Handle<ProductCard.DivProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="product-card-image"
				{...rest}
				mix={mergeMix(
					[raw({ position: "absolute", inset: "0", display: "grid", ...MEDIA_FILL })],
					mix,
				)}
			/>
		);
	};
};

/**
 * A second picture the card crossfades to on hover and focus, such as the poster framed.
 * It is hidden from assistive tech, since the first picture already stands for the product.
 */
ProductCard.HoverImage = function ProductCardHoverImage(handle: Handle<ProductCard.DivProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let media =
			(handle.context.get(ProductCard.Media) as ProductCard.MediaContext | undefined) ??
			DEFAULT_MEDIA;
		return (
			<div
				aria-hidden="true"
				data-slot="product-card-hover"
				{...rest}
				mix={mergeMix(
					[
						raw({
							position: "absolute",
							inset: "0",
							display: "grid",
							opacity: "0",
							transition: "opacity 240ms ease",
							backgroundColor: media.background ?? "var(--ui-neutral-bg-tint)",
							"[data-product-card]:hover &, [data-product-card]:focus-within &": { opacity: "1" },
							...MEDIA_FILL,
						}),
						motionReduce(raw({ transition: "none" })),
					],
					mix,
				)}
			/>
		);
	};
};

/** Tags over the picture's top-start corner, such as "New" or "Sale". */
ProductCard.Badges = function ProductCardBadges(handle: Handle<ProductCard.DivProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="product-card-badges"
				{...rest}
				mix={mergeMix(
					[
						raw({
							position: "absolute",
							zIndex: "2",
							insetBlockStart: "0.625rem",
							insetInlineStart: "0.625rem",
							display: "flex",
							flexWrap: "wrap",
							gap: "0.375rem",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** A control over the picture's top-end corner, such as a wishlist form; it stays clickable. */
ProductCard.Action = function ProductCardAction(handle: Handle<ProductCard.DivProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="product-card-action"
				{...rest}
				mix={mergeMix(
					[
						raw({
							position: "absolute",
							zIndex: "2",
							insetBlockStart: "0.5rem",
							insetInlineEnd: "0.5rem",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The product's name as a heading at `level`, holding the `.Link` to its page.
 *
 * @example <ProductCard.Title level={2}><ProductCard.Link href="/p/dune">Dune</ProductCard.Link></ProductCard.Title>
 */
ProductCard.Title = function ProductCardTitle(handle: Handle<ProductCard.TitleProps>) {
	return () => {
		let { level = 3, mix, ...rest } = handle.props;
		let Heading = `h${level}` as "h3";
		return (
			<Heading
				data-slot="product-card-title"
				{...rest}
				mix={mergeMix(
					[
						raw({
							margin: "0",
							fontSize: "0.9375rem",
							fontWeight: "600",
							lineHeight: "1.35",
							color: "var(--ui-neutral-fg-emphasis)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The link to the product's page. Its `::after` covers the whole card, so the card opens
 * from anywhere and stays one tab stop, ringed on focus.
 */
ProductCard.Link = function ProductCardLink(handle: Handle<ProductCard.LinkProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<a
				data-slot="product-card-link"
				{...rest}
				mix={mergeMix(
					[
						raw({
							color: "inherit",
							textDecoration: "none",
							"&::after": {
								content: '""',
								position: "absolute",
								inset: "0",
								zIndex: "1",
								borderRadius: "var(--ui-radius-md, 0.5rem)",
							},
						}),
						when("&:hover", raw({ textDecoration: "underline", textUnderlineOffset: "0.2em" })),
						when("&:focus-visible", raw({ outline: "none" })),
						when(
							"&:focus-visible::after",
							raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "4px" }),
						),
					],
					mix,
				)}
			/>
		);
	};
};

/** A line under the title, such as the artist or the material. */
ProductCard.Subtitle = function ProductCardSubtitle(handle: Handle<ProductCard.SubtitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="product-card-subtitle"
				{...rest}
				mix={mergeMix(
					[raw({ margin: "0", fontSize: "0.8125rem", color: "var(--ui-neutral-fg-muted)" })],
					mix,
				)}
			/>
		);
	};
};

/** The price, such as a `Price`. */
ProductCard.Price = function ProductCardPrice(handle: Handle<ProductCard.DivProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="product-card-price"
				{...rest}
				mix={mergeMix([raw({ fontSize: "0.9375rem" })], mix)}
			/>
		);
	};
};

/**
 * The colours the product comes in, as a row of `.Swatch` dots, named by its `aria-label`.
 * Show a few and count the rest with `.SwatchMore`.
 *
 * @example
 * <ProductCard.Swatches aria-label="Colours">
 * 	<ProductCard.Swatch name="Oak" color="#b58a5a" />
 * 	<ProductCard.SwatchMore>+2</ProductCard.SwatchMore>
 * </ProductCard.Swatches>
 */
ProductCard.Swatches = function ProductCardSwatches(handle: Handle<ProductCard.SwatchesProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="product-card-swatches"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							alignItems: "center",
							gap: "0.375rem",
							margin: "0",
							marginBlockStart: "0.25rem",
							padding: "0",
							listStyle: "none",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** One colour as a small dot, its name the tooltip and the text assistive tech reads. */
ProductCard.Swatch = function ProductCardSwatch(handle: Handle<ProductCard.SwatchProps>) {
	return () => {
		let { color, mix, name, ...rest } = handle.props;
		return (
			<li
				title={name}
				data-slot="product-card-swatch"
				{...rest}
				style={{ background: color }}
				mix={mergeMix(
					[
						raw({
							inlineSize: "0.875rem",
							blockSize: "0.875rem",
							borderRadius: "999px",
							boxShadow: "inset 0 0 0 1px rgb(0 0 0 / 0.14)",
						}),
					],
					mix,
				)}
			>
				<span mix={[visuallyHidden()]}>{name}</span>
			</li>
		);
	};
};

/** The count of colours left out of the row, such as "+3", in small tabular figures. */
ProductCard.SwatchMore = function ProductCardSwatchMore(
	handle: Handle<ProductCard.SwatchMoreProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<li
				data-slot="product-card-swatch-more"
				{...rest}
				mix={mergeMix(
					[
						raw({
							fontSize: "0.75rem",
							fontVariantNumeric: "tabular-nums",
							color: "var(--ui-neutral-fg-muted)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};
