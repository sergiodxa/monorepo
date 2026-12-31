/**
 * One landing claim cell — icon, media, title, description, an optional link
 * pinned to its foot — and an optional {@link Feature.Grid} that lays cells as separate
 * cards or a hairline mosaic via container queries. Also ships the card-grid,
 * card-media and icon-tile style factories the bento pattern shares.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { ArrowRightIcon } from "@sdxc/icons";
import { bg, border, fg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw, mergeMix } from "@sdxc/u/general";
import { container, gap, hstack, inlineFlex, items, vstack } from "@sdxc/u/layout";
import { motionSafe } from "@sdxc/u/responsive";
import { m, pbs } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { balance, leading, pretty, text, textDecoration, weight } from "@sdxc/u/typography";

import { HeadingScope, resolveHeadingLevel, TAG_BY_LEVEL } from "../components/heading-scope.js";
import { interactiveTransition } from "../styles/interactive-transition.js";
import { landingEmphasis } from "../styles/landing.js";
import { mirrorInRtl } from "../styles/mirror-in-rtl.js";

import { cardGrid, cardMedia, cardPadding, ICON_TILE_SIDE, iconTile } from "./styles/card-grid.js";

/** Cell chrome {@link Feature} applies when `variant` is omitted. */
const DEFAULT_VARIANT: Feature.Variant = "plain";

/** How many cells a wide {@link Feature.Grid} puts on one row. */
const DEFAULT_COLUMNS: Feature.Columns = 2;

/** Grid chrome {@link Feature.Grid} applies when `variant` is omitted. */
const DEFAULT_GRID_VARIANT: Feature.GridVariant = "cards";

/** Glyph tile {@link Feature.Icon} draws when `tone` is omitted. */
const DEFAULT_ICON_TONE: Feature.IconTone = "quiet";

/**
 * Prop types for {@link Feature} and its compound parts.
 */
export namespace Feature {
	/**
	 * Cell chrome: a light claim with no fill, or a panel when the cell itself
	 * is the interaction surface. A panel belongs outside a {@link Feature.Grid},
	 * which draws its own cell chrome.
	 */
	export type Variant = "plain" | "panel";

	/**
	 * How many cells a wide {@link Feature.Grid} puts on one row.
	 */
	export type Columns = 2 | 3;

	/**
	 * Grid chrome: separate raised `cards` with larger outer corners, one `mosaic` box
	 * whose 1px gaps draw hairlines between flush cells, or an un-carded `list` whose
	 * cells set the icon beside the title and copy.
	 */
	export type GridVariant = "cards" | "mosaic" | "list";

	/** What a {@link Feature.Grid} tells the cells inside it. */
	export interface GridContext {
		/** The grid's chrome, which decides the cell's padding and layout. */
		variant: GridVariant;
	}

	/**
	 * Glyph tile: a `quiet` hairline ring in the heading ink, or a `brand`
	 * tinted and bordered badge.
	 */
	export type IconTone = "quiet" | "brand";

	/**
	 * Props accepted by {@link Feature}.
	 */
	export interface Props extends TagProps<"div"> {
		/**
		 * Tracks the cell spans from the grid's widest step, for a grid of mixed spans; it
		 * spans the whole row where the grid has fewer tracks. Name the grid's outer
		 * corners with `data-corner` on the cells that hold them.
		 */
		span?: 2 | 3;
		/** Cell chrome. Defaults to {@link DEFAULT_VARIANT}. */
		variant?: Variant;
		/**
		 * Destination for the claim, exposed as `data-href`; the navigation itself is a
		 * {@link Feature.Link} inside {@link Feature.Action}, which makes the cell its hit target.
		 */
		href?: string;
		/**
		 * Compound parts: {@link Feature.Media}, {@link Feature.Icon},
		 * {@link Feature.Title}, {@link Feature.Description},
		 * {@link Feature.Action}, or other content.
		 */
		children: RemixNode;
	}

	/**
	 * Props accepted by {@link Feature.Icon}.
	 */
	export interface IconProps extends TagProps<"span"> {
		/** Tile chrome. Defaults to {@link DEFAULT_ICON_TONE}. */
		tone?: IconTone;
		/** Glyph rendered inside the tile. */
		children: RemixNode;
	}

	/**
	 * Props accepted by {@link Feature.Media}.
	 */
	export interface MediaProps extends TagProps<"div"> {
		/** Illustration or screenshot drawn edge to edge at the top of the cell. */
		children: RemixNode;
	}

	/**
	 * Props accepted by {@link Feature.Title}. The rendered tag follows the
	 * nearest ambient heading level.
	 */
	export interface TitleProps extends TagProps<"h1"> {
		/** Title copy for the claim. */
		children: RemixNode;
	}

	/**
	 * Props accepted by {@link Feature.Description}.
	 */
	export interface DescriptionProps extends TagProps<"div"> {
		/** Supporting copy for the claim; `<strong>` fragments render in the heading ink. */
		children: RemixNode;
	}

	/**
	 * Props accepted by {@link Feature.Action}.
	 */
	export interface ActionProps extends TagProps<"div"> {
		/** Trailing link or button chrome for the claim. */
		children: RemixNode;
	}

	/**
	 * Props accepted by {@link Feature.Link}. A type alias, since the native anchor props
	 * resolve through a conditional type an interface cannot extend.
	 */
	export type LinkProps = TagProps<"a"> & {
		/** Where the claim is argued in full; the whole cell navigates there. */
		href: string;
		/** The link label, followed by a trailing arrow. */
		children: RemixNode;
	};

	/**
	 * Props accepted by {@link Feature.Grid}.
	 */
	export interface GridProps extends TagProps<"div"> {
		/** Columns at the `lg` container. Defaults to {@link DEFAULT_COLUMNS}. */
		columns?: Columns;
		/** Grid chrome. Defaults to {@link DEFAULT_GRID_VARIANT}. */
		variant?: GridVariant;
		/** {@link Feature} cells to lay out. */
		children: RemixNode;
	}
}

/**
 * Renders one claim cell. Compose {@link Feature.Media}, {@link Feature.Icon},
 * {@link Feature.Title}, {@link Feature.Description}, and
 * {@link Feature.Action} inside it.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the cell's markup.
 * @example
 * <Feature>
 * 	<Feature.Icon><ZapIcon size={18} aria-hidden="true" /></Feature.Icon>
 * 	<Feature.Title>{t("feature.title")}</Feature.Title>
 * 	<Feature.Description>{t("feature.body")}</Feature.Description>
 * </Feature>
 */
export function Feature(handle: Handle<Feature.Props>) {
	return () => {
		let { href, mix, span, variant, ...rest } = handle.props;
		let resolvedVariant = variant ?? DEFAULT_VARIANT;
		let grid = handle.context.get(Feature.Grid) as Feature.GridContext | undefined;
		let isListed = grid?.variant === "list";

		return (
			<div
				{...rest}
				data-variant={resolvedVariant}
				data-href={href || undefined}
				data-span={span ? String(span) : undefined}
				data-slot="feature"
				mix={mergeMix(
					[
						isListed
							? listCell()
							: [vstack({ gap: 4, align: "stretch" }), cardPadding("2rem", "1.5rem", "2.5rem")],
						raw({ position: "relative" }),
						when('&:hover [data-slot="feature-link"]', textDecoration("underline")),
						when(
							'&:hover [data-slot="feature-link-arrow"]',
							motionSafe(raw({ translate: "2px 0" })),
						),
						when(
							'&:hover:dir(rtl) [data-slot="feature-link-arrow"]',
							motionSafe(raw({ translate: "-2px 0" })),
						),
						when('&[data-variant="panel"]', [
							bg("neutral.tint"),
							border({ color: "neutral", width: 1, style: "solid" }),
							rounded("xl"),
						]),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * Glyph tile that leads the claim, quiet by default.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the icon tile.
 */
Feature.Icon = function FeatureIcon(handle: Handle<Feature.IconProps>) {
	return () => {
		let { mix, tone, ...rest } = handle.props;
		let resolvedTone = tone ?? DEFAULT_ICON_TONE;

		return (
			<span
				{...rest}
				data-slot="feature-icon"
				data-tone={resolvedTone}
				mix={mergeMix(iconTile(resolvedTone, ICON_TILE_SIDE), mix)}
			/>
		);
	};
};

/**
 * Illustration at the top of the cell, bleeding past the cell padding and
 * fading into the fill; hidden below the `md` container. Place it first.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the media area.
 */
Feature.Media = function FeatureMedia(handle: Handle<Feature.MediaProps>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return <div {...rest} data-slot="feature-media" mix={mergeMix(cardMedia(), mix)} />;
	};
};

/**
 * Claim title at the ambient heading depth, sized for a feature cell.
 *
 * @param handle Runtime handle carrying the host heading's props.
 * @returns The render function producing the title.
 */
Feature.Title = function FeatureTitle(handle: Handle<Feature.TitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let resolved = resolveHeadingLevel(handle);
		let Tag = TAG_BY_LEVEL[resolved];

		return (
			<Tag
				{...rest}
				data-slot="feature-title"
				data-heading-level={resolved}
				mix={mergeMix(
					[m(0), text("base"), balance(), weight("semibold"), fg("neutral.emphasis")],
					mix,
				)}
			/>
		);
	};
};

/**
 * Supporting copy under the claim title, with emphasis fragments in the heading ink.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the description.
 */
Feature.Description = function FeatureDescription(handle: Handle<Feature.DescriptionProps>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return (
			<div
				{...rest}
				data-slot="feature-description"
				mix={mergeMix(
					[
						/**
						 * Block flow, so an inline `<strong>` stays inside its sentence; paragraphs a
						 * page passes are spaced by their own margin.
						 */
						when("& > * + *", raw({ marginBlockStart: "0.5rem" })),
						/** Lifts inline links above a {@link Feature.Link} stretched over the cell. */
						when("& a", raw({ position: "relative", zIndex: "1" })),
						text("base"),
						leading("relaxed"),
						pretty(),
						fg("neutral"),
						landingEmphasis(),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Trailing action slot for a link or button under the claim body, pinned to the foot of
 * the cell so the actions of cells sharing a grid row line up however long each claim's
 * copy runs.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the action slot.
 */
Feature.Action = function FeatureAction(handle: Handle<Feature.ActionProps>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return (
			<div
				{...rest}
				data-slot="feature-action"
				mix={mergeMix([raw({ marginBlockStart: "auto" }), pbs(2), hstack({ gap: 2 })], mix)}
			/>
		);
	};
};

/**
 * Quiet brand-coloured link with a trailing arrow, for a {@link Feature.Action}. The whole
 * cell is its hit target, and links inside the description stay clickable above it; the
 * arrow nudges forward on hover unless the visitor asks for reduced motion.
 *
 * @param handle Runtime handle carrying the host `<a>`'s props.
 * @returns The render function producing the link.
 * @example
 * <Feature.Action><Feature.Link href="/docs/versioning">{t("versioning.link")}</Feature.Link></Feature.Action>
 */
Feature.Link = function FeatureLink(handle: Handle<Feature.LinkProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;

		return (
			<a
				{...rest}
				data-slot="feature-link"
				mix={mergeMix(
					[
						inlineFlex(),
						items("center"),
						gap(1),
						text("sm"),
						weight("medium"),
						fg("brand"),
						textDecoration("none"),
						rounded("sm"),
						interactiveTransition(),
						raw({ textUnderlineOffset: "0.2em" }),
						when("&:focus-visible", outline({ color: "brand.ring", offset: 2 })),
						when("&::after", raw({ content: '""', position: "absolute", inset: "0" })),
					],
					mix,
				)}
			>
				{children}
				<ArrowRightIcon
					size={14}
					aria-hidden="true"
					data-slot="feature-link-arrow"
					mix={[mirrorInRtl(), motionSafe(raw({ transition: "translate 150ms" }))]}
				/>
			</a>
		);
	};
};

/**
 * Grid of {@link Feature} cells, as separate cards by default. The host is the
 * named sizing container; an inner wrapper holds the tracks so the query can
 * restyle a descendant: one column on a phone, two from the `md` container
 * (36rem), `columns` from `lg` (48rem). Cell titles render one heading level
 * below the grid's surroundings.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the grid.
 * @example
 * <Feature.Grid columns={3}>
 * 	<Feature>...</Feature>
 * 	<Feature>...</Feature>
 * 	<Feature>...</Feature>
 * </Feature.Grid>
 */
Feature.Grid = function FeatureGrid(handle: Handle<Feature.GridProps, Feature.GridContext>) {
	return () => {
		let { children, columns, mix, variant, ...rest } = handle.props;
		let resolvedColumns = columns ?? DEFAULT_COLUMNS;
		let resolvedVariant = variant ?? DEFAULT_GRID_VARIANT;

		handle.context.set({ variant: resolvedVariant });

		return (
			<div
				{...rest}
				data-columns={String(resolvedColumns)}
				data-variant={resolvedVariant}
				data-slot="feature-grid"
				mix={mergeMix(container("ui-landing-feature-grid"), mix)}
			>
				<HeadingScope>
					<div
						mix={[
							cardGrid({
								columns: resolvedColumns,
								variant: resolvedVariant,
								containerName: "ui-landing-feature-grid",
							}),
						]}
					>
						{children}
					</div>
				</HeadingScope>
			</div>
		);
	};
};

/**
 * A cell in a `list` grid: no padding or fill, the icon in its own column beside the
 * title, copy and action, so a row of claims reads as a list of short paragraphs.
 */
function listCell() {
	return [
		raw({
			display: "grid",
			gridTemplateColumns: "auto minmax(0, 1fr)",
			columnGap: "1rem",
			rowGap: "0.5rem",
			alignContent: "start",
		}),
		when('& > :not([data-slot="feature-icon"])', raw({ gridColumn: "2" })),
		when('& > [data-slot="feature-icon"]', raw({ gridColumn: "1", gridRow: "1 / span 3" })),
		when('& > [data-slot="feature-media"]', raw({ display: "none" })),
		when('&:not(:has(> [data-slot="feature-icon"]))', [
			raw({ gridTemplateColumns: "minmax(0, 1fr)" }),
			when("& > *", raw({ gridColumn: "1" })),
		]),
		when(
			'& > [data-slot="feature-title"]',
			raw({ alignSelf: "center", minBlockSize: "2.5rem", display: "flex", alignItems: "center" }),
		),
	];
}
