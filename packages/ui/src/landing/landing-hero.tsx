/**
 * Above-the-fold landing band, as pieces a caller arranges: a display-size header, the
 * product media under, beside or behind it, and a below-fold hook. Encodes the hero rhythm
 * so pages supply copy and media without re-deriving spacing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { fg } from "@sdxc/u/color";
import { opacity } from "@sdxc/u/effects";
import { raw, mergeMix } from "@sdxc/u/general";
import { absolute, container, inset, relative, vstack } from "@sdxc/u/layout";
import { overflow } from "@sdxc/u/overflow";
import { at } from "@sdxc/u/responsive";
import { minIs } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { leading, text, textAlign } from "@sdxc/u/typography";

import type { HeadingLevel } from "../components/heading-scope.js";

import { HeadingScope, readAmbientLevel } from "../components/heading-scope.js";

import { entrance } from "./animations/entrance.js";
import { LandingHeader } from "./landing-header.js";
import { LandingSection } from "./landing-section.js";

/** The marker attribute the hero's layout selects its parts by. */
const PART = "data-landing-hero-part";

/** Selects a media laid behind the header. */
const BACKGROUND = `[${PART}=media][data-variant=background]`;

/** Container the split columns read; the hero body spans its band's measure. */
const CONTAINER = "ui-landing-hero";

/**
 * Headline size beside media: one step below the full display, since the copy shares
 * the row, from 36px on a phone to 60px wide.
 */
const SPLIT_DISPLAY_SIZE = "clamp(2.25rem, 1.5rem + 3cqi, 3.75rem)";

/** Space between the copy and media placed below it: 3rem on a phone, 4rem wide. */
const MEDIA_GAP = "clamp(3rem, 2.55rem + 1.94cqi, 4rem)";

/** Prop types for {@link LandingHero} and its parts. */
export namespace LandingHero {
	/**
	 * `stack` sets the media under the header at the full measure (text-led); `split` sets
	 * the header and the media side by side (product-led, where the media is taller than
	 * the copy), in the order written.
	 */
	export type Layout = "stack" | "split";

	/** Band fill behind the hero. */
	export type Tone = LandingSection.Tone;

	/** What the hero resolves once for every part. */
	export interface Context {
		layout: Layout;
		/** Whether the header and media play the load entrance. */
		entrance: boolean;
	}

	/** Every {@link LandingSection} prop besides its alignment, plus the hero's choices. */
	export interface Props extends Omit<
		LandingSection.Props,
		"align" | "children" | "level" | "parts" | "tone"
	> {
		/** @default "stack" */
		layout?: Layout;
		/** @default "grid" */
		tone?: Tone;
		/**
		 * Heading level of the display title. Defaults to the ambient `HeadingScope`'s
		 * level, or `1` on a bare page, so the hero owns the page's only `<h1>`.
		 */
		level?: HeadingLevel;
		/**
		 * Plays the load entrance: the header's parts rise in turn and the media settles
		 * last. Visitors who ask for reduced motion see the hero at rest.
		 */
		entrance?: boolean;
		children?: RemixNode;
	}

	/** Every {@link LandingHeader} prop; the hero sets its size to `display`. */
	export interface HeaderProps extends Omit<LandingHeader.Props, "size"> {}

	/** Every native `<div>` attribute, plus the media's look. */
	export interface MediaProps extends TagProps<"div"> {
		/**
		 * `framed` draws the media in the flow; `background` lays it faded behind the
		 * header, cropped to cover the hero's whole band, or its rails in a `frame` one.
		 * @default "framed"
		 */
		variant?: "framed" | "background";
	}

	/** Every native `<div>` attribute. */
	export interface BoxProps extends TagProps<"div"> {}
}

/**
 * Renders the hero band and lays out its parts: a `.Header`, a `.Media` under it in a
 * `stack` or beside it in a `split`, and a `.Below` across the measure. A header with
 * `layout="center"` centers the whole hero; headings in `.Below` sit one level under the title.
 *
 * @param handle Runtime handle carrying the hero band's props.
 * @returns The render function producing the hero.
 * @example
 * <LandingHero>
 * 	<LandingHero.Header layout="center">
 * 		<LandingHeader.Eyebrow>{t("hero.news")}</LandingHeader.Eyebrow>
 * 		<LandingHeader.Title>{t("hero.title")}</LandingHeader.Title>
 * 		<LandingHeader.Actions><LinkButton href="/start">{t("hero.cta")}</LinkButton></LandingHeader.Actions>
 * 	</LandingHero.Header>
 * 	<LandingHero.Media><ProductFrame stage="panel"><ProductFrame.Body>{shot}</ProductFrame.Body></ProductFrame></LandingHero.Media>
 * </LandingHero>
 * @example
 * <LandingHero layout="split">
 * 	<LandingHero.Header><LandingHeader.Title>{t("hero.title")}</LandingHeader.Title></LandingHero.Header>
 * 	<LandingHero.Media><Device /></LandingHero.Media>
 * </LandingHero>
 */
export function LandingHero(handle: Handle<LandingHero.Props, LandingHero.Context>) {
	return () => {
		let {
			children,
			entrance: hasEntrance = false,
			layout = "stack",
			level,
			mix,
			spacing = "hero",
			tone = "grid",
			...rest
		} = handle.props;
		let isSplit = layout === "split";

		handle.context.set({ layout, entrance: hasEntrance });

		return (
			<LandingSection
				data-slot="landing-hero"
				{...rest}
				data-layout={layout}
				tone={tone}
				spacing={spacing}
				level={level ?? readAmbientLevel(handle) ?? 1}
				mix={mergeMix([backgroundBand()], mix)}
			>
				<div
					data-slot="landing-hero-body"
					mix={[container(CONTAINER), raw({ inlineSize: "100%", minInlineSize: "0" })]}
				>
					<div
						data-slot="landing-hero-layout"
						mix={[
							isSplit ? splitGrid() : vstack({ align: "stretch", gap: 0 }),
							when(
								`&:has(> [${PART}=header][data-layout=center])`,
								raw({ alignItems: "center", textAlign: "center" }),
							),
						]}
					>
						{children}
					</div>
				</div>
			</LandingSection>
		);
	};
}

/**
 * The hero's copy: a {@link LandingHeader} at display size, whose `.Eyebrow`, `.Title`,
 * `.Description`, `.Actions`, `.Release`, `.Note` and `.Proof` keep the hero rhythm —
 * 24px, 20px, 32px and 12px between them. Beside media the title steps down one size.
 *
 * @param handle Runtime handle carrying the header's props.
 * @returns The render function producing the header.
 */
LandingHero.Header = function LandingHeroHeader(handle: Handle<LandingHero.HeaderProps>) {
	return () => {
		let { entrance: ownEntrance, mix, ...rest } = handle.props;
		let context = readContext(handle);
		let isSplit = context.layout === "split";

		return (
			<LandingHeader
				{...rest}
				data-landing-hero-part="header"
				size="display"
				entrance={ownEntrance ?? context.entrance}
				mix={mergeMix(
					[
						raw({ "--ui-landing-header-end": "0", minInlineSize: "0" }),
						isSplit
							? [
									raw({ "--ui-landing-display-size": SPLIT_DISPLAY_SIZE }),
									text("lg"),
									leading("relaxed"),
									fg("neutral"),
								]
							: raw({ inlineSize: "100%" }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The product media: a framed screenshot, a rendered component, a device. Under the
 * header in a `stack` it spans the measure 3–4rem down; in a `split` it fills its column,
 * centred on the header; as a `background` it covers the band at 30%, behind every part.
 * Its text starts at the inline start under a centered header too.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the media.
 * @example <LandingHero.Media><ProductFrame stage="panel"><ProductFrame.Body>{shot}</ProductFrame.Body></ProductFrame></LandingHero.Media>
 */
LandingHero.Media = function LandingHeroMedia(handle: Handle<LandingHero.MediaProps>) {
	return () => {
		let { mix, variant = "framed", ...rest } = handle.props;
		let context = readContext(handle);
		let isBackground = variant === "background";
		let isSplit = context.layout === "split";

		return (
			<div
				data-slot="landing-hero-media"
				{...rest}
				data-landing-hero-part="media"
				data-variant={variant}
				mix={mergeMix(
					[
						isBackground
							? [
									absolute(),
									inset(0),
									overflow("hidden"),
									opacity(30),
									raw({ pointerEvents: "none", zIndex: "-1" }),
									when("& img, & video", [
										raw({ inlineSize: "100%", blockSize: "100%", objectFit: "cover" }),
									]),
									when(`& > [${PART}=backdrop]`, raw({ display: "none" })),
								]
							: [relative(), textAlign("start"), raw({ isolation: "isolate" })],
						isBackground || !isSplit
							? []
							: [
									minIs(0),
									text("base"),
									when("& pre", raw({ maxBlockSize: "22rem", overflowY: "auto" })),
								],
						isBackground || isSplit
							? []
							: raw({
									alignSelf: "stretch",
									inlineSize: "100%",
									minInlineSize: "0",
									marginBlockStart: MEDIA_GAP,
								}),
						!isBackground && context.entrance ? entrance({ order: 4, kind: "media" }) : [],
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Decoration behind the media — rings or a glow — written inside `.Media`, laid under it
 * and hidden from assistive technology; pair it with `landingSlowSpin()` for motion that
 * stops under reduced motion. A `background` media leaves it out.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the backdrop.
 */
LandingHero.Backdrop = function LandingHeroBackdrop(handle: Handle<LandingHero.BoxProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				aria-hidden="true"
				data-slot="landing-hero-backdrop"
				{...rest}
				data-landing-hero-part="backdrop"
				mix={mergeMix(
					[
						absolute(),
						raw({
							inset: "-25%",
							zIndex: "-1",
							pointerEvents: "none",
							display: "grid",
							placeItems: "center",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A below-fold hook under the header and media, such as a press marquee, across the whole
 * measure; its headings sit one level under the hero title.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the hook.
 */
LandingHero.Below = function LandingHeroBelow(handle: Handle<LandingHero.BoxProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<div
				data-slot="landing-hero-below"
				{...rest}
				data-landing-hero-part="below"
				mix={mergeMix([minIs(0)], mix)}
			>
				<HeadingScope>{children}</HeadingScope>
			</div>
		);
	};
};

/**
 * The hero's resolved context, or the defaults a part rendered outside a hero uses.
 *
 * @param handle Any part's runtime handle.
 * @returns The layout and entrance the part draws with.
 */
function readContext(handle: Handle<object>): LandingHero.Context {
	let context = handle.context.get(LandingHero) as LandingHero.Context | undefined;
	return context ?? { layout: "stack", entrance: false };
}

/**
 * Lets a `background` media fill the band: the band becomes the box it is placed against and
 * the container the split columns read, and an inset band clips it to its corners. A framed
 * band keeps it inside its rails.
 */
function backgroundBand() {
	return [
		when(
			`&:has(${BACKGROUND})`,
			raw({
				containerName: `ui-landing-section ${CONTAINER}`,
				"& [data-slot=landing-hero-body]": { containerType: "normal", containerName: "none" },
			}),
		),
		when(
			`&:not([data-variant=frame]):has(${BACKGROUND}) :has(> [data-slot=landing-hero-body])`,
			raw({ position: "static" }),
		),
		when(`&[data-inset]:has(${BACKGROUND})`, raw({ overflow: "clip" })),
	];
}

/**
 * The split grid: one column, then from the body's `lg` width the header on the wider
 * track and the media beside it, centred on each other, in the order written. Every other
 * part spans both columns underneath; the column gap opens to 3rem at `xl`.
 */
function splitGrid() {
	return [
		raw({
			display: "grid",
			alignItems: "start",
			gap: "2rem",
			gridTemplateColumns: "minmax(0, 1fr)",
		}),
		when(`& > :not([${PART}=header], [${PART}=media])`, raw({ gridColumn: "1 / -1" })),
		at("lg", CONTAINER, [
			raw({ gridTemplateColumns: "minmax(0, 1.15fr) minmax(0, 0.85fr)", alignItems: "center" }),
			when(
				`&:has(> [${PART}=media]:first-child)`,
				raw({ gridTemplateColumns: "minmax(0, 0.85fr) minmax(0, 1.15fr)" }),
			),
		]),
		at("xl", CONTAINER, raw({ columnGap: "3rem" })),
	];
}
