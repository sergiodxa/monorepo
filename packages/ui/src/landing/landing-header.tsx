/**
 * The opening of a landing band or hero, as pieces a caller arranges: an eyebrow, a title
 * with an optional second line, a lead, actions, a note, a release pin, proof and an
 * inline-end action. The header lays out whichever pieces it holds, at chapter or display size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { fg } from "@sdxc/u/color";
import { raw, mergeMix } from "@sdxc/u/general";
import { container, justify, self, vstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { is, m, mi } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { pretty, text, textAlign } from "@sdxc/u/typography";

import type { LandingEyebrowVariant } from "../styles/landing.js";

import { CtaGroup } from "../components/cta-group.js";
import { Heading } from "../components/heading.js";
import { landingLead } from "../styles/landing.js";
import { Eyebrow } from "../utils/eyebrow.js";

import { entrance } from "./animations/entrance.js";

/** The marker attribute the header's layout selects its parts by. */
const PART = "data-landing-header-part";

/**
 * Space below the header, before the band's body: 2.5rem on a phone, 4rem wide. A host
 * that lays out its own gap sets `--ui-landing-header-end` on the header instead.
 */
const HEADER_SPACE =
	"var(--ui-landing-header-end, var(--ui-landing-header-space, clamp(2.5rem, 1.82rem + 2.91cqi, 4rem)))";

/** Container a split header's columns and an action row read; the header spans its band. */
const CONTAINER = "ui-landing-header";

/**
 * Components that lay themselves out from their own width, so a centered proof holding one
 * spans the header's measure; any other proof is as wide as its content.
 */
const MEASURED =
	'[data-slot="logo-cloud"], [data-slot="stat-strip"], [data-slot="contributor-wall"]';

/** The muted title ink: the heading ink at 62%, which keeps 4.5:1 at display size. */
const MUTED_TITLE = "color-mix(in oklch, var(--ui-neutral-fg-emphasis) 62%, transparent)";

/**
 * Header width from which an `.Action` sits beside the copy instead of under it: the
 * copy's 20rem minimum, the 2rem gap and room for a short link.
 */
const ACTION_ROW_WIDTH = "30rem";

/** Prop types for {@link LandingHeader} and its parts. */
export namespace LandingHeader {
	/**
	 * `stack` sets every part in one start-aligned column, `center` centers that column as
	 * one statement, and `split` puts the lead beside the title from the band's `lg` width,
	 * aligned to the title's last line.
	 */
	export type Layout = "stack" | "center" | "split";

	/**
	 * `chapter` opens a band: chapter title, landing lead and a quiet mono eyebrow. `display`
	 * opens a hero: display title, the larger hero lead and a hairline `quiet` eyebrow pill.
	 */
	export type Size = "chapter" | "display";

	/**
	 * `default` sets the whole title in the heading ink. `statement` sets it in the muted
	 * ink with its `<strong>` phrase in the heading ink, so it reads as a claim and support.
	 */
	export type Tone = "default" | "statement";

	/**
	 * How the eyebrow reads: a quiet mono label, a hairline `quiet` pill, a filled `soft`
	 * pill, the brand `pill`, or a brand-ringed `numbered` pill led by its `index`.
	 */
	export type EyebrowVariant = LandingEyebrowVariant;

	/** What the header resolves once for every part. */
	export interface Context {
		layout: Layout;
		size: Size;
		/** Whether each part plays the load entrance in turn. */
		entrance: boolean;
	}

	/** Every native `<header>` attribute, plus the header's visual choices. */
	export interface Props extends TagProps<"header"> {
		/** @default "stack" */
		layout?: Layout;
		/** @default "chapter" */
		size?: Size;
		/**
		 * Plays the load entrance: eyebrow, title, lead, actions and the rest rise in turn.
		 * Visitors who ask for reduced motion see the header at rest.
		 */
		entrance?: boolean;
	}

	/** Every native `<span>` attribute, plus the eyebrow's look. */
	export interface EyebrowProps extends Omit<TagProps<"span">, "children"> {
		/** @default "mono" in a `chapter` header, "quiet" in a `display` one */
		variant?: EyebrowVariant;
		/** Turns the eyebrow into a link with a trailing arrow that nudges on hover. */
		href?: string;
		/** Index a `numbered` eyebrow leads with, such as `"01"`. */
		index?: RemixNode;
		children: RemixNode;
	}

	/** Every native heading attribute, plus the title's ink. */
	export interface TitleProps extends TagProps<"h1"> {
		/** @default "default" */
		tone?: Tone;
	}

	/** Every native `<span>` attribute. */
	export interface SubtitleProps extends TagProps<"span"> {}

	/** Every native `<p>` attribute. */
	export interface TextProps extends TagProps<"p"> {}

	/** Every {@link CtaGroup} prop. */
	export interface ActionsProps extends CtaGroup.Props {}

	/** Every native `<div>` attribute. */
	export interface BoxProps extends TagProps<"div"> {}
}

/**
 * Renders a `<header>` that stacks its parts in the order written, then leaves
 * `--ui-landing-header-end` before the band's body. The title renders at the enclosing
 * band's heading level: `<h2>` in a band on a bare page, `<h1>` in a hero.
 *
 * @param handle Runtime handle carrying the host `<header>`'s props.
 * @returns The render function producing the header.
 * @example
 * <LandingHeader layout="center">
 * 	<LandingHeader.Eyebrow>{t("badge")}</LandingHeader.Eyebrow>
 * 	<LandingHeader.Title>{t("title")}</LandingHeader.Title>
 * 	<LandingHeader.Description>{t("lead")}</LandingHeader.Description>
 * </LandingHeader>
 * @example
 * <LandingHeader size="display">
 * 	<LandingHeader.Title>{t("hero.title")}</LandingHeader.Title>
 * 	<LandingHeader.Actions><LinkButton href="/start">{t("hero.cta")}</LinkButton></LandingHeader.Actions>
 * </LandingHeader>
 */
export function LandingHeader(handle: Handle<LandingHeader.Props, LandingHeader.Context>) {
	return () => {
		let {
			children,
			entrance: hasEntrance = false,
			layout = "stack",
			mix,
			size = "chapter",
			...rest
		} = handle.props;
		let isSplit = layout === "split";
		let isCenter = layout === "center";

		handle.context.set({ layout, size, entrance: hasEntrance });

		return (
			<header
				data-slot="landing-header"
				{...rest}
				data-landing-header=""
				data-layout={layout}
				data-size={size}
				mix={mergeMix(
					[
						vstack({ align: isCenter ? "center" : "stretch", gap: 0 }),
						isSplit ? [container(CONTAINER), raw({ inlineSize: "100%" })] : [],
						when(`&:has(> * > [${PART}=action])`, [
							container(CONTAINER),
							raw({ inlineSize: "100%" }),
						]),
						isCenter
							? [
									textAlign("center"),
									mi("auto"),
									when(
										`&:has(> * > [${PART}=proof] :is(${MEASURED}))`,
										raw({ inlineSize: "100%", "& > *": { inlineSize: "100%" } }),
									),
								]
							: [],
						raw({ marginBlockEnd: HEADER_SPACE }),
					],
					mix,
				)}
			>
				<div
					data-slot="landing-header-content"
					mix={[
						vstack({ align: isCenter ? "center" : "stretch", gap: 0 }),
						isSplit ? splitGrid() : actionRow(),
					]}
				>
					{children}
				</div>
			</header>
		);
	};
}

/**
 * The short label above the title. A mono eyebrow sits 0.5rem above a chapter title and a
 * pill 1.5rem; in a `display` header every eyebrow sits 1.5rem above.
 *
 * @param handle Runtime handle carrying the eyebrow's props.
 * @returns The render function producing the eyebrow.
 * @example <LandingHeader.Eyebrow variant="numbered" index="02">{t("chapter")}</LandingHeader.Eyebrow>
 */
LandingHeader.Eyebrow = function LandingHeaderEyebrow(handle: Handle<LandingHeader.EyebrowProps>) {
	return () => {
		let { children, href, index, mix, variant, ...rest } = handle.props;
		let context = readContext(handle);
		let isDisplay = context.size === "display";
		let resolvedVariant = variant ?? (isDisplay ? "quiet" : "mono");
		let isSplit = context.layout === "split";

		return (
			<Eyebrow
				{...rest}
				slot="landing-header-eyebrow"
				href={href}
				variant={resolvedVariant}
				index={resolvedVariant === "numbered" ? index : undefined}
				data-landing-header-part="eyebrow"
				mix={[
					isSplit ? splitEyebrow() : self(context.layout === "center" ? "center" : "start"),
					raw({
						marginBlockEnd: !isDisplay && resolvedVariant === "mono" ? "0.5rem" : "1.5rem",
					}),
					enter(context, 0),
					mix,
				]}
			>
				{children}
			</Eyebrow>
		);
	};
};

/**
 * The band's title at chapter size, or the hero's at display size. Write a
 * `.Subtitle` inside it for a second, muted line of the same heading.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the title.
 * @example <LandingHeader.Title tone="statement">Ship <strong>today</strong>.</LandingHeader.Title>
 */
LandingHeader.Title = function LandingHeaderTitle(handle: Handle<LandingHeader.TitleProps>) {
	return () => {
		let { children, mix, tone, ...rest } = handle.props;
		let context = readContext(handle);

		return (
			<Heading
				data-slot="landing-header-title"
				{...rest}
				data-landing-header-part="title"
				size={context.size === "display" ? "display" : "chapter"}
				mix={mergeMix(
					[
						context.size === "display" ? [] : m(0),
						context.layout === "split" ? raw({ gridArea: "title" }) : [],
						enter(context, 1),
					],
					mix,
				)}
			>
				{tone === "statement" ? (
					<span data-slot="landing-header-statement" mix={[statement()]}>
						{children}
					</span>
				) : (
					children
				)}
			</Heading>
		);
	};
};

/**
 * A second line at the title's size in the muted ink, written inside `.Title` so the two
 * lines read as one two-tone heading.
 *
 * @param handle Runtime handle carrying the line's props.
 * @returns The render function producing the line.
 */
LandingHeader.Subtitle = function LandingHeaderSubtitle(
	handle: Handle<LandingHeader.SubtitleProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="landing-header-subtitle"
				{...rest}
				mix={mergeMix([raw({ display: "block", color: MUTED_TITLE })], mix)}
			/>
		);
	};
};

/**
 * The lead under the title, on the landing lead measure; `<strong>` fragments draw in the
 * heading ink. A `display` header sets it at the hero lead size.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the lead.
 */
LandingHeader.Description = function LandingHeaderDescription(
	handle: Handle<LandingHeader.TextProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		let context = readContext(handle);
		let isCenter = context.layout === "center";
		let isDisplay = context.size === "display";

		return (
			<p
				data-slot="landing-header-description"
				{...rest}
				data-landing-header-part="description"
				mix={mergeMix(
					[
						isDisplay ? landingLead("hero") : landingLead(),
						raw({ marginBlockStart: isDisplay ? "1.25rem" : "1rem" }),
						isCenter ? mi("auto") : [],
						!isCenter && isDisplay ? mi(0) : [],
						context.layout === "split" ? splitLead() : [],
						enter(context, 2),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The call-to-action cluster 2rem under the copy, a {@link CtaGroup}. In a `display`
 * header the actions stack full width on a phone unless `stack` says otherwise.
 *
 * @param handle Runtime handle carrying the group's props.
 * @returns The render function producing the actions.
 * @example
 * <LandingHeader.Actions>
 * 	<LinkButton href="/start">{t("cta")}</LinkButton>
 * </LandingHeader.Actions>
 */
LandingHeader.Actions = function LandingHeaderActions(handle: Handle<LandingHeader.ActionsProps>) {
	return () => {
		let { mix, stack, ...rest } = handle.props;
		let context = readContext(handle);

		return (
			<CtaGroup
				{...rest}
				data-landing-header-part="actions"
				stack={stack ?? (context.size === "display" ? "phone" : undefined)}
				mix={mergeMix(
					[
						raw({ marginBlockStart: "2rem" }),
						context.layout === "center" ? [self("center"), justify("center")] : [],
						enter(context, 3),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A release pin under the actions, such as "v8.1 — released Oct 28", set as mono text on
 * a brand-tinted chip so a dated version reads as news; write a link inside to make it clickable.
 *
 * @param handle Runtime handle carrying the pin's props.
 * @returns The render function producing the pin.
 */
LandingHeader.Release = function LandingHeaderRelease(handle: Handle<LandingHeader.TextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let context = readContext(handle);

		return (
			<p
				data-slot="landing-hero-release"
				{...rest}
				data-landing-header-part="release"
				mix={mergeMix(
					[releasePin(), self(context.layout === "center" ? "center" : "start"), enter(context, 4)],
					mix,
				)}
			/>
		);
	};
};

/**
 * One line of microcopy 12px under the actions, such as "No card required".
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the note.
 */
LandingHeader.Note = function LandingHeaderNote(handle: Handle<LandingHeader.TextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let context = readContext(handle);

		return (
			<p
				data-slot="landing-hero-note"
				{...rest}
				data-landing-header-part="note"
				mix={mergeMix(
					[
						raw({ marginBlockStart: "0.75rem" }),
						text("xs"),
						fg("neutral.muted"),
						pretty(),
						enter(context, 4),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Social proof 2rem under the actions and note, such as a row of customer marks. A
 * `LogoCloud` in it lines its marks up with the copy: centered in a `center` header, at
 * the start in every other.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the proof row.
 */
LandingHeader.Proof = function LandingHeaderProof(handle: Handle<LandingHeader.BoxProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let context = readContext(handle);

		return (
			<div
				data-slot="landing-hero-proof"
				{...rest}
				data-landing-header-part="proof"
				mix={mergeMix(
					[
						raw({ marginBlockStart: "2rem" }),
						context.layout === "center"
							? [self("center"), when(`&:has(${MEASURED})`, is("100%"))]
							: raw({ "--ui-landing-logo-align": "start" }),
						enter(context, 5),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A control at the header's inline end, such as a "See all" link, aligned to the copy's
 * last line; under the copy, 1.5rem down, while the header is narrower than 30rem.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the action.
 * @example <LandingHeader.Action><Link href="/blog">{t("all")}</Link></LandingHeader.Action>
 */
LandingHeader.Action = function LandingHeaderAction(handle: Handle<LandingHeader.BoxProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let isSplit = readContext(handle).layout === "split";
		return (
			<div
				data-slot="landing-header-action"
				{...rest}
				data-landing-header-part="action"
				mix={mergeMix(
					[
						raw({ marginBlockStart: "1.5rem", justifySelf: "start", textAlign: "start" }),
						isSplit
							? at(
									"lg",
									CONTAINER,
									raw({ gridArea: "action", alignSelf: "end", marginBlockStart: "0" }),
								)
							: at(ACTION_ROW_WIDTH, CONTAINER, raw({ marginBlockStart: "0" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The header's resolved context, or the defaults a part rendered outside a header uses.
 *
 * @param handle Any part's runtime handle.
 * @returns The layout, size and entrance the part draws with.
 */
function readContext(handle: Handle<object>): LandingHeader.Context {
	let context = handle.context.get(LandingHeader) as LandingHeader.Context | undefined;
	return context ?? { layout: "stack", size: "chapter", entrance: false };
}

/**
 * The entrance step for a part at `order`, or nothing when the header plays none.
 *
 * @param context The header's resolved context.
 * @param order The part's place in the sequence.
 * @returns The part's entrance mixin.
 */
function enter(context: LandingHeader.Context, order: number) {
	return context.entrance ? entrance({ order }) : [];
}

/**
 * The action row: the copy in a wide first column and the action in a second sized to
 * it, spanning every row and resting on the last, from {@link ACTION_ROW_WIDTH}.
 */
function actionRow() {
	let hasAction = `&:has(> [${PART}=action])`;
	return [
		when(
			hasAction,
			raw({ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", justifyItems: "start" }),
		),
		at(
			ACTION_ROW_WIDTH,
			CONTAINER,
			when(hasAction, [
				raw({ gridTemplateColumns: "minmax(0, 1fr) auto", columnGap: "2rem" }),
				when(`& > :not([${PART}=action])`, raw({ gridColumn: "1" })),
				when(
					`& > [${PART}=action]`,
					raw({ gridColumn: "2", gridRow: "1 / span 12", alignSelf: "end" }),
				),
			]),
		),
	];
}

/**
 * The split grid: eyebrow over title in the wider first column and the lead in the second,
 * from the header's `lg` width, and an `.Action` in a third column sized to it. The lead spans
 * both rows and the first row takes any height it adds, so the eyebrow stays on the title.
 */
function splitGrid() {
	return at("lg", CONTAINER, [
		raw({
			display: "grid",
			gridTemplateColumns: "minmax(0, 1.1fr) minmax(0, 1fr)",
			gridTemplateRows: "1fr auto",
			gridTemplateAreas: '"eyebrow lead" "title lead"',
			columnGap: "4rem",
			alignItems: "end",
		}),
		when(
			`&:has(> [${PART}=action])`,
			raw({
				gridTemplateColumns: "minmax(0, 1.1fr) minmax(0, 1fr) auto",
				gridTemplateAreas: '"eyebrow lead action" "title lead action"',
			}),
		),
	]);
}

/**
 * The split eyebrow: at the start of the stack on narrow headers, and from `lg` at the foot
 * of the first grid row, so it rests on the title however tall the lead beside them runs.
 */
function splitEyebrow() {
	return [
		raw({ alignSelf: "var(--ui-landing-split-eyebrow-align, start)", justifySelf: "start" }),
		at("lg", CONTAINER, raw({ gridArea: "eyebrow", "--ui-landing-split-eyebrow-align": "end" })),
	];
}

/** The split lead: in the second column, on the title's last line, at most 28rem wide. */
function splitLead() {
	return at(
		"lg",
		CONTAINER,
		raw({
			gridArea: "lead",
			marginBlockStart: "0",
			marginBlockEnd: "0.35em",
			maxInlineSize: "28rem",
		}),
	);
}

/** A statement title: muted ink, with its `<strong>` phrase back in the heading ink. */
function statement() {
	return [
		raw({ color: MUTED_TITLE }),
		when(
			"& :is(strong, b, [data-emphasis])",
			raw({ color: "var(--ui-neutral-fg-emphasis)", fontWeight: "inherit" }),
		),
	];
}

/**
 * The release pin: mono text on a brand-tinted chip, set apart from the actions above it
 * so a dated version reads as news rather than a third button.
 */
function releasePin() {
	return [
		raw({
			display: "inline-flex",
			alignItems: "center",
			gap: "0.5rem",
			marginBlockStart: "1.25rem",
			paddingBlock: "0.3125rem",
			paddingInline: "0.75rem",
			borderRadius: "9999px",
			fontFamily: "var(--ui-font-mono, ui-monospace, monospace)",
			fontSize: "0.75rem",
			lineHeight: "1rem",
			color: "var(--ui-brand-fg)",
			backgroundColor: "var(--ui-brand-bg-tint)",
			boxShadow: "inset 0 0 0 1px var(--ui-brand-border)",
		}),
		when("& a", raw({ color: "inherit", textDecoration: "none" })),
		when("& a:hover", raw({ textDecoration: "underline", textUnderlineOffset: "3px" })),
	];
}
