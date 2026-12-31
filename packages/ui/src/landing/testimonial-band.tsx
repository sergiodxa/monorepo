/**
 * Testimonial band: a band a caller assembles from parts, usually a {@link LandingHeader}
 * over an optional featured quote and a grid or snapping carousel of quote cards whose rows
 * share one height. Each card is a `<figure>` pairing the quote with who said it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { fg } from "@sdxc/u/color";
import { raw, mergeMix } from "@sdxc/u/general";
import { container, grid, vstack } from "@sdxc/u/layout";
import { when } from "@sdxc/u/state";
import { text, weight } from "@sdxc/u/typography";

import { landingBandTone, landingEmphasis, landingSurface } from "../styles/landing.js";
import { mirrorInRtl } from "../styles/mirror-in-rtl.js";

import { LandingSection } from "./landing-section.js";
import { balancedGrid } from "./styles/card-grid.js";

/** How many quotes share a row from the `lg` container when `columns` is omitted. */
const DEFAULT_COLUMNS: TestimonialBand.Columns = 3;

/** Arrangement {@link TestimonialBand.Quotes} applies when `layout` is omitted. */
const DEFAULT_LAYOUT: TestimonialBand.Layout = "grid";

/** Band fill {@link TestimonialBand} applies when `tone` is omitted. */
const DEFAULT_TONE: TestimonialBand.Tone = "plain";

/** Container the quote grid queries. */
const CONTAINER_NAME = "ui-landing-testimonials";

/** Space between quote cards, across a row and between rows. */
const CARD_GAP = "1.5rem";

/** The marker attribute the band and its cards select their parts by. */
const PART = "data-testimonial-band-part";

/**
 * Custom property the band sets on a quote placed directly in it, such as a featured one,
 * to space it from the list below; the quote reads it as its block-end margin.
 */
const QUOTE_END = "--ui-testimonial-quote-end";

/**
 * Prop types for {@link TestimonialBand} and its parts.
 */
export namespace TestimonialBand {
	/**
	 * How many quotes share a row from the `lg` container; a phone reads one
	 * column and the `md` container two.
	 */
	export type Columns = 2 | 3;

	/**
	 * Band fill forwarded to {@link LandingSection}.
	 */
	export type Tone = LandingSection.Tone;

	/**
	 * `grid` sets every quote in even rows; `carousel` sets them in one row that scrolls
	 * and snaps sideways, showing the next card's edge.
	 */
	export type Layout = "grid" | "carousel";

	/**
	 * `card` is the regular quote; `featured` inverts the card and sets the quote large,
	 * for one quote with a hard number in it, set full width above the rest.
	 */
	export type QuoteVariant = "card" | "featured";

	/** Value {@link TestimonialBand} provides to its parts. */
	export interface Context {
		/** Quotes per row from the `lg` container. */
		columns: Columns;
		/** Arrangement of the quote list. */
		layout: Layout;
	}

	/** Value {@link TestimonialBand.Quote} provides to its parts. */
	export interface QuoteContext {
		/** The card's look. */
		variant: QuoteVariant;
	}

	/**
	 * Props accepted by {@link TestimonialBand}.
	 */
	export interface Props extends Omit<LandingSection.Props, "tone"> {
		/** Columns from the `lg` container. Defaults to {@link DEFAULT_COLUMNS}. */
		columns?: Columns;
		/** Band fill. Defaults to {@link DEFAULT_TONE}. */
		tone?: Tone;
		/** Arrangement of {@link TestimonialBand.Quotes}. Defaults to {@link DEFAULT_LAYOUT}. */
		layout?: Layout;
	}

	/** Every native `<div>` attribute of the quote list; a carousel is named "Testimonials" by default. */
	export interface QuotesProps extends TagProps<"div"> {}

	/** Every native `<figure>` attribute of a quote card, plus its look. */
	export interface QuoteProps extends TagProps<"figure"> {
		/** Card look. Defaults to `"card"`. */
		variant?: QuoteVariant;
	}

	/** Every native `<div>` attribute of the customer's mark. */
	export interface LogoProps extends TagProps<"div"> {}

	/** Every native `<blockquote>` attribute of the quote itself. */
	export interface TextProps extends TagProps<"blockquote"> {}

	/** Every native `<figcaption>` attribute of who said it. */
	export interface CaptionProps extends TagProps<"figcaption"> {}

	/** Every native `<span>` attribute of the round avatar. */
	export interface AvatarProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute of a caption line. */
	export interface LineProps extends TagProps<"span"> {}

	/** Every native `<a>` attribute of the story link. */
	export type LinkProps = TagProps<"a">;
}

/**
 * Renders a testimonial band that stacks the parts it holds in the order written: a header,
 * an optional featured {@link TestimonialBand.Quote} set full width, then
 * {@link TestimonialBand.Quotes}. `columns` and `layout` reach the quote list through context.
 *
 * @param handle Runtime handle carrying the band's props.
 * @returns The render function producing the band's markup.
 * @example
 * <TestimonialBand>
 * 	<LandingHeader><LandingHeader.Title>{t("quotes.title")}</LandingHeader.Title></LandingHeader>
 * 	<TestimonialBand.Quotes>{quotes}</TestimonialBand.Quotes>
 * </TestimonialBand>
 */
export function TestimonialBand(handle: Handle<TestimonialBand.Props, TestimonialBand.Context>) {
	return () => {
		let { children, columns, layout, mix, spacing, tone, ...rest } = handle.props;
		handle.context.set({
			columns: columns ?? DEFAULT_COLUMNS,
			layout: layout ?? DEFAULT_LAYOUT,
		});

		return (
			<LandingSection
				data-slot="testimonial-band"
				{...rest}
				tone={tone ?? DEFAULT_TONE}
				spacing={spacing ?? "normal"}
				mix={mix}
			>
				<div
					mix={[
						vstack({ gap: 0, align: "stretch" }),
						when(`& > [${PART}=quote]:not(:last-child)`, raw({ [QUOTE_END]: CARD_GAP })),
					]}
				>
					{children}
				</div>
			</LandingSection>
		);
	};
}

/**
 * The quote list: a grid of one column on a phone, two from the `md` container and the
 * band's `columns` from `lg`, evened per quote count with a short last row centred, cards in
 * a row stretched to one height. As a `carousel` it is a named, focusable scroll region.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list.
 */
TestimonialBand.Quotes = function TestimonialBandQuotes(
	handle: Handle<TestimonialBand.QuotesProps>,
) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let context = handle.context.get(TestimonialBand) as TestimonialBand.Context | undefined;
		let columns = context?.columns ?? DEFAULT_COLUMNS;
		let isCarousel = (context?.layout ?? DEFAULT_LAYOUT) === "carousel";

		return (
			<div data-columns={String(columns)} mix={[container(CONTAINER_NAME)]}>
				<div
					data-slot="testimonial-quotes"
					role={isCarousel ? "region" : undefined}
					aria-label={isCarousel ? "Testimonials" : undefined}
					tabIndex={isCarousel ? 0 : undefined}
					{...rest}
					data-layout={isCarousel ? "carousel" : "grid"}
					mix={mergeMix(
						[
							isCarousel
								? carouselTrack()
								: [
										grid(),
										raw({ gap: CARD_GAP }),
										balancedGrid(CONTAINER_NAME, [
											{ query: "(width < 36rem)", columns: 1 },
											{ query: "(36rem <= width < 48rem)", columns: 2 },
											{ query: "(width >= 48rem)", columns },
										]),
									],
						],
						mix,
					)}
				>
					{children}
				</div>
			</div>
		);
	};
};

/**
 * One testimonial card stacking its parts in the order written: the
 * {@link TestimonialBand.Text} grows to the row's height, so captions in a row line up.
 *
 * @param handle Runtime handle carrying the card's props.
 * @returns The render function producing the card's markup.
 * @example
 * <TestimonialBand.Quote>
 * 	<TestimonialBand.Text>We caught the outage <strong>before our customers did</strong>.</TestimonialBand.Text>
 * 	<TestimonialBand.Caption>
 * 		<TestimonialBand.Avatar>AR</TestimonialBand.Avatar>
 * 		<TestimonialBand.Name>Ana Ruiz</TestimonialBand.Name>
 * 		<TestimonialBand.JobTitle>SRE, Lumen</TestimonialBand.JobTitle>
 * 	</TestimonialBand.Caption>
 * </TestimonialBand.Quote>
 */
TestimonialBand.Quote = function TestimonialBandQuote(
	handle: Handle<TestimonialBand.QuoteProps, TestimonialBand.QuoteContext>,
) {
	return () => {
		let { mix, variant, ...rest } = handle.props;
		let resolvedVariant = variant ?? "card";
		let isFeatured = resolvedVariant === "featured";
		handle.context.set({ variant: resolvedVariant });

		return (
			<figure
				data-slot="testimonial-quote"
				{...rest}
				data-testimonial-band-part="quote"
				data-variant={resolvedVariant}
				mix={mergeMix(
					[
						vstack({ gap: 6, align: "stretch" }),
						isFeatured
							? [
									landingBandTone("inverse"),
									raw({
										margin: `0 0 var(${QUOTE_END}, 0)`,
										padding: "clamp(1.5rem, 1rem + 2cqi, 3rem)",
										borderRadius: "var(--ui-landing-radius-surface, 1rem)",
									}),
								]
							: [landingSurface(), raw({ margin: `0 0 var(${QUOTE_END}, 0)`, padding: "1.5rem" })],
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The customer's mark above the quote, an `<img>` or `<svg>` set 1.75rem tall in the
 * heading ink, so a featured card draws it in its own ink.
 *
 * @param handle Runtime handle carrying the frame's props.
 * @returns The render function producing the logo frame.
 */
TestimonialBand.Logo = function TestimonialBandLogo(handle: Handle<TestimonialBand.LogoProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="testimonial-logo"
				{...rest}
				mix={mergeMix(
					[
						fg("neutral.emphasis"),
						when("& > :is(img, svg)", raw({ blockSize: "1.75rem", inlineSize: "auto" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The quote, growing to fill the card; `<strong>` fragments render in the emphasis ink at
 * the copy's weight, and a featured card sets it at display size.
 *
 * @param handle Runtime handle carrying the blockquote's props.
 * @returns The render function producing the quote.
 */
TestimonialBand.Text = function TestimonialBandText(handle: Handle<TestimonialBand.TextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let context = handle.context.get(TestimonialBand.Quote) as
			| TestimonialBand.QuoteContext
			| undefined;
		let isFeatured = context?.variant === "featured";

		return (
			<blockquote
				data-slot="testimonial-text"
				{...rest}
				mix={mergeMix(
					[
						fg("neutral.emphasis"),
						raw(
							isFeatured
								? {
										margin: "0",
										flexGrow: "1",
										fontSize: "clamp(1.375rem, 1rem + 1.4cqi, 2rem)",
										lineHeight: "1.3",
										fontWeight: "500",
										letterSpacing: "-0.015em",
										textWrap: "pretty",
									}
								: { margin: "0", flexGrow: "1", fontSize: "1rem", lineHeight: "1.75rem" },
						),
						landingEmphasis(),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Who said it: an optional {@link TestimonialBand.Avatar} centred beside the
 * {@link TestimonialBand.Name} with the {@link TestimonialBand.JobTitle} under it.
 *
 * @param handle Runtime handle carrying the caption's props.
 * @returns The render function producing the caption.
 */
TestimonialBand.Caption = function TestimonialBandCaption(
	handle: Handle<TestimonialBand.CaptionProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<figcaption
				data-slot="testimonial-caption"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplateColumns: "minmax(0, 1fr)",
							alignContent: "center",
							alignItems: "center",
							columnGap: "0.75rem",
						}),
						when(`&:has(> [${PART}=avatar])`, raw({ gridTemplateColumns: "auto minmax(0, 1fr)" })),
						when(`& > [${PART}=avatar]`, raw({ gridColumn: "1" })),
						when(`&:has(> [${PART}=job-title]) > [${PART}=avatar]`, raw({ gridRow: "span 2" })),
						when(`& > :not([${PART}=avatar])`, raw({ gridColumn: "-2" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The speaker's picture: an `<img>` or initials, cropped to a round 2.5rem frame and hidden
 * from assistive technology, since the name beside it says who it is.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the avatar.
 */
TestimonialBand.Avatar = function TestimonialBandAvatar(
	handle: Handle<TestimonialBand.AvatarProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="testimonial-avatar"
				aria-hidden="true"
				{...rest}
				data-testimonial-band-part="avatar"
				mix={mergeMix(
					[
						fg("neutral"),
						text("sm"),
						weight("medium"),
						raw({
							display: "inline-grid",
							placeItems: "center",
							flexShrink: "0",
							inlineSize: "2.5rem",
							blockSize: "2.5rem",
							borderRadius: "9999px",
							overflow: "hidden",
							backgroundColor: "var(--ui-neutral-bg-tint)",
							outline: "1px solid var(--ui-image-outline, rgb(0 0 0 / 0.1))",
							outlineOffset: "-1px",
							textTransform: "uppercase",
						}),
						when("& > img", raw({ inlineSize: "100%", blockSize: "100%", objectFit: "cover" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The speaker's name, in the heading ink.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the name line.
 */
TestimonialBand.Name = function TestimonialBandName(handle: Handle<TestimonialBand.LineProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="testimonial-name"
				{...rest}
				mix={mergeMix(
					[text("sm"), weight("semibold"), fg("neutral.emphasis"), raw({ display: "block" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * The speaker's job title and company, drawn muted under the name.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the job-title line.
 */
TestimonialBand.JobTitle = function TestimonialBandJobTitle(
	handle: Handle<TestimonialBand.LineProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="testimonial-job-title"
				{...rest}
				data-testimonial-band-part="job-title"
				mix={mergeMix([text("sm"), fg("neutral.muted"), raw({ display: "block" })], mix)}
			/>
		);
	};
};

/**
 * A link to the customer story under the caption, eyebrow-sized in the brand ink with a
 * trailing arrow; on a featured card it takes the card's heading ink.
 *
 * @param handle Runtime handle carrying the anchor's props.
 * @returns The render function producing the link.
 */
TestimonialBand.Link = function TestimonialBandLink(handle: Handle<TestimonialBand.LinkProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<a data-slot="testimonial-link" {...rest} mix={mergeMix([storyLink()], mix)}>
				{children}
				<span aria-hidden="true" mix={[mirrorInRtl()]}>
					→
				</span>
			</a>
		);
	};
};

/**
 * The carousel track: one row of cards at `min(22rem, 85%)`, so a phone shows the next
 * card's edge, scrolling and snapping sideways inside the band with the inline end faded.
 */
function carouselTrack() {
	let mask = (side: "right" | "left") =>
		`linear-gradient(to ${side}, #000 calc(100% - 3rem), transparent)`;

	return [
		raw({
			display: "grid",
			gridAutoFlow: "column",
			gridAutoColumns: "min(22rem, 85%)",
			gap: CARD_GAP,
			overflowX: "auto",
			overscrollBehaviorX: "contain",
			scrollSnapType: "x mandatory",
			scrollbarWidth: "none",
			paddingBlock: "2px",
			paddingInlineEnd: "3rem",
			maskImage: mask("right"),
			WebkitMaskImage: mask("right"),
		}),
		when("&:dir(rtl)", raw({ maskImage: mask("left"), WebkitMaskImage: mask("left") })),
		when("& > *", raw({ scrollSnapAlign: "start" })),
		when("&::-webkit-scrollbar", raw({ display: "none" })),
		when(
			"&:focus-visible",
			raw({
				outline: "2px solid var(--ui-focus-ring, var(--ui-brand-border-strong))",
				outlineOffset: "4px",
			}),
		),
	];
}

/** The story link: eyebrow-sized, in the brand ink, its arrow nudging on hover. */
function storyLink() {
	return [
		raw({
			display: "inline-flex",
			alignItems: "center",
			gap: "0.375rem",
			alignSelf: "start",
			fontSize: "0.875rem",
			fontWeight: "500",
			color: "var(--ui-brand-fg)",
			textDecoration: "none",
		}),
		when("&:hover", raw({ textDecoration: "underline", textUnderlineOffset: "4px" })),
		when('[data-variant="featured"] > &', raw({ color: "var(--ui-neutral-fg-emphasis)" })),
	];
}
