/**
 * Pricing band: a band of plan cards a caller assembles from parts, usually a
 * {@link LandingHeader} over {@link PricingBand.Plans}. A featured plan inverts its card
 * and moves first on a phone, so the recommended plan is the first read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";
import type { UtilityMixin } from "@sdxc/u";

import { fg } from "@sdxc/u/color";
import { combine, raw, mergeMix } from "@sdxc/u/general";
import { container, flexWrap, gap, grid, hstack, items, vstack } from "@sdxc/u/layout";
import { at, dark } from "@sdxc/u/responsive";
import { when } from "@sdxc/u/state";
import { balance, leading, tabularNums, text, weight } from "@sdxc/u/typography";

import { HeadingScope, resolveHeadingLevel, TAG_BY_LEVEL } from "../components/heading-scope.js";
import {
	landingBandTone,
	landingCtaChrome,
	landingEmphasis,
	landingSurface,
} from "../styles/landing.js";

import { LandingSection } from "./landing-section.js";
import { balancedGrid } from "./styles/card-grid.js";

/** How many plans share one row from the `lg` container when `columns` is omitted. */
const DEFAULT_COLUMNS: PricingBand.Columns = 3;

/** Band fill {@link PricingBand} applies when `tone` is omitted. */
const DEFAULT_TONE: PricingBand.Tone = "plain";

/** Container the plan grid and every plan card query. */
const CONTAINER_NAME = "ui-landing-pricing";

/** The marker attribute a plan's layout selects its parts by. */
const PART = "data-pricing-band-part";

/**
 * Custom property a plan sets on a price or pitch that follows another head part, pulling
 * it up to the head's tighter rhythm; the part reads it as its block-start margin.
 */
const HEAD_PULL = "--ui-pricing-plan-head-pull";

/**
 * Corner radius of a plan card, a step rounder than a staged surface by default; a page
 * sets `--ui-landing-plan-radius` to square or soften every plan at once.
 */
const PLAN_RADIUS = "var(--ui-landing-plan-radius, 1.5rem)";

/**
 * The lift a featured plan floats on in light mode. A page sets `--ui-landing-plan-lift`
 * to a shadow of its own, or to `0 0 #0000` for a plan that sits flat on the band.
 */
const FEATURED_LIFT =
	"var(--ui-landing-plan-lift, 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1))";

/**
 * The featured plan's edge on a dark page, where the inverse tone renders as a raised
 * surface: a strong brand ring over a deeper lift keeps it distinct from its neighbours.
 * The ring stays when a page flattens the lift through `--ui-landing-plan-lift`.
 */
const FEATURED_DARK_EDGE =
	"inset 0 0 0 1px var(--ui-brand-border-strong), var(--ui-landing-plan-lift, 0 20px 25px -5px rgb(0 0 0 / 0.5))";

/**
 * Prop types for {@link PricingBand} and its parts.
 */
export namespace PricingBand {
	/**
	 * How many plans share one row from the `lg` container; a phone stacks them and the
	 * `md` container pairs an even count.
	 */
	export type Columns = 2 | 3;

	/**
	 * Band fill forwarded to {@link LandingSection}.
	 */
	export type Tone = LandingSection.Tone;

	/** Value {@link PricingBand} provides to its parts. */
	export interface Context {
		/** Plans per row from the `lg` container. */
		columns: Columns;
	}

	/**
	 * Props accepted by {@link PricingBand}.
	 */
	export interface Props extends Omit<LandingSection.Props, "tone"> {
		/** Plans per row from the `lg` container. Defaults to {@link DEFAULT_COLUMNS}. */
		columns?: Columns;
		/** Band fill. Defaults to {@link DEFAULT_TONE}. */
		tone?: Tone;
	}

	/** Every native `<div>` attribute of the plan grid. */
	export interface PlansProps extends TagProps<"div"> {}

	/** Every native `<div>` attribute of a plan card, plus its look. */
	export interface PlanProps extends TagProps<"div"> {
		/** Inverts the card, lifts it, and moves it first while plans stack. */
		featured?: boolean;
	}

	/** Every native `<div>` attribute of the row holding the name and a badge. */
	export interface PlanHeaderProps extends TagProps<"div"> {}

	/** Every native heading attribute of the plan's name. */
	export interface NameProps extends TagProps<"h3"> {}

	/** Every native `<p>` attribute of the price line. */
	export interface PriceProps extends TagProps<"p"> {}

	/** Every native `<span>` attribute of the billing period. */
	export interface PeriodProps extends TagProps<"span"> {}

	/** Every native `<p>` attribute of the plan's pitch. */
	export interface DescriptionProps extends TagProps<"p"> {}

	/** Every native `<div>` attribute of the action's cell. */
	export interface ActionProps extends TagProps<"div"> {}
}

/**
 * Renders a pricing band that stacks the parts it holds in the order written: a header,
 * then {@link PricingBand.Plans}. `columns` reaches the plan grid through context.
 *
 * @param handle Runtime handle carrying the band's props.
 * @returns The render function producing the band's markup.
 * @example
 * <PricingBand>
 * 	<LandingHeader><LandingHeader.Title>{t("pricing.title")}</LandingHeader.Title></LandingHeader>
 * 	<PricingBand.Plans>{plans}</PricingBand.Plans>
 * </PricingBand>
 */
export function PricingBand(handle: Handle<PricingBand.Props, PricingBand.Context>) {
	return () => {
		let { children, columns, mix, spacing, tone, ...rest } = handle.props;
		handle.context.set({ columns: columns ?? DEFAULT_COLUMNS });

		return (
			<LandingSection
				data-slot="pricing-band"
				{...rest}
				tone={tone ?? DEFAULT_TONE}
				spacing={spacing ?? "normal"}
				mix={mix}
			>
				<div mix={[vstack({ gap: 0, align: "stretch" })]}>{children}</div>
			</LandingSection>
		);
	};
}

/**
 * The plan grid: one column on a phone, an even count paired from the `md` container, and
 * the band's `columns` from `lg`, evened per plan count with a short last row centred. Plan
 * names render one heading level under the band's title.
 *
 * @param handle Runtime handle carrying the grid's props.
 * @returns The render function producing the grid.
 */
PricingBand.Plans = function PricingBandPlans(handle: Handle<PricingBand.PlansProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let context = handle.context.get(PricingBand) as PricingBand.Context | undefined;
		let columns = context?.columns ?? DEFAULT_COLUMNS;

		return (
			<div data-columns={String(columns)} mix={[container(CONTAINER_NAME)]}>
				<HeadingScope>
					<div
						data-slot="pricing-plans"
						{...rest}
						mix={mergeMix(
							[
								grid(),
								gap(8),
								balancedGrid(CONTAINER_NAME, [
									{ query: "(width < 36rem)", columns: 1 },
									{ query: "(36rem <= width < 48rem)", columns: 2, columnsFor: pairedColumns },
									{ query: "(width >= 48rem)", columns },
								]),
							],
							mix,
						)}
					>
						{children}
					</div>
				</HeadingScope>
			</div>
		);
	};
};

/**
 * Plans per row where the grid pairs them: an even run pairs up, and an odd run stays
 * one plan a row until the full row step, so no plan ever stands alone under a pair.
 */
function pairedColumns(count: number): number {
	return count % 2 === 0 ? 2 : 1;
}

/**
 * Card fill and edge for a plan. A plain plan is a raised surface whose radius comes
 * through the surface radius token; a featured one takes the inverse band tone, sits first
 * while the grid is one column, and draws its lift on an overlay so the tone's own edge stays.
 */
function planSurface(featured: boolean) {
	let shape = combine([
		raw({ "--ui-landing-radius-surface": PLAN_RADIUS, padding: "1.5rem" }),
		at("md", CONTAINER_NAME, raw({ padding: "2rem" })),
	]);
	if (!featured) return [landingSurface(), shape];

	return [
		landingBandTone("inverse"),
		shape,
		combine([
			raw({ position: "relative", borderRadius: PLAN_RADIUS, order: "-1" }),
			at("md", CONTAINER_NAME, raw({ order: "0" })),
			when(
				"&::after",
				raw({
					content: '""',
					position: "absolute",
					inset: "0",
					borderRadius: "inherit",
					pointerEvents: "none",
					boxShadow: FEATURED_LIFT,
				}),
			),
			dark(when("&::after", raw({ boxShadow: FEATURED_DARK_EDGE }))),
		]),
	];
}

/**
 * The plan card's rhythm: 1.5rem between its blocks, tightened to 1rem between the name
 * row, the price and the pitch, so those three read as the card's head over its features.
 */
function planRhythm() {
	let head = `:is([${PART}=header], [${PART}=price], [${PART}=description])`;
	return when(
		`& > ${head} + :is([${PART}=price], [${PART}=description])`,
		raw({ [HEAD_PULL]: "-0.5rem" }),
	);
}

/**
 * The landing CTA chrome for the control in a plan's action, wrapped or not, so it
 * shares the hero CTA's radius, weight and tactile edge. `landingCtaChrome()` builds
 * a `@sdxc/u` utility, which nests under the slot's descendant selector.
 */
function actionChrome(): UtilityMixin {
	return landingCtaChrome() as unknown as UtilityMixin;
}

/**
 * One plan card, stacking its parts in the order written; an {@link PricingBand.Action}
 * is pushed to the foot, so actions in one row line up.
 *
 * @param handle Runtime handle carrying the card's props.
 * @returns The render function producing the card's markup.
 * @example
 * <PricingBand.Plan featured>
 * 	<PricingBand.PlanHeader>
 * 		<PricingBand.Name>Team</PricingBand.Name>
 * 		<Badge color="brand">Most popular</Badge>
 * 	</PricingBand.PlanHeader>
 * 	<PricingBand.Price>$29<PricingBand.Period>/month</PricingBand.Period></PricingBand.Price>
 * 	<CheckList><CheckRow>50 monitors</CheckRow></CheckList>
 * 	<PricingBand.Action><LinkButton href="/signup" color="brand">Start trial</LinkButton></PricingBand.Action>
 * </PricingBand.Plan>
 */
PricingBand.Plan = function PricingBandPlan(handle: Handle<PricingBand.PlanProps>) {
	return () => {
		let { featured, mix, ...rest } = handle.props;
		let isFeatured = featured === true;

		return (
			<div
				data-slot="pricing-plan"
				{...rest}
				data-featured={isFeatured ? "true" : undefined}
				mix={mergeMix(
					[vstack({ gap: 6, align: "stretch" }), planSurface(isFeatured), planRhythm()],
					mix,
				)}
			/>
		);
	};
};

/**
 * The row at the top of a plan: the {@link PricingBand.Name} and anything beside it, such
 * as a "Most popular" badge, spread to the row's ends and wrapping when they run out of room.
 *
 * @param handle Runtime handle carrying the row's props.
 * @returns The render function producing the row.
 */
PricingBand.PlanHeader = function PricingBandPlanHeader(
	handle: Handle<PricingBand.PlanHeaderProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="pricing-plan-header"
				{...rest}
				data-pricing-band-part="header"
				mix={mergeMix([hstack({ gap: 3, justify: "between" }), items("center"), flexWrap()], mix)}
			/>
		);
	};
};

/**
 * The plan's name as a heading one level under the band's title.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the heading.
 */
PricingBand.Name = function PricingBandName(handle: Handle<PricingBand.NameProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let Tag = TAG_BY_LEVEL[resolveHeadingLevel(handle)];
		return (
			<Tag
				data-slot="pricing-plan-name"
				{...rest}
				mix={mergeMix(
					[text("lg"), leading("snug"), balance(), weight("semibold"), fg("neutral.emphasis")],
					mix,
				)}
			/>
		);
	};
};

/**
 * The amount, drawn large in tabular figures (`$29`, `Free`), with an optional
 * {@link PricingBand.Period} after it on the same baseline.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the price line.
 */
PricingBand.Price = function PricingBandPrice(handle: Handle<PricingBand.PriceProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="pricing-plan-price"
				{...rest}
				data-pricing-band-part="price"
				mix={mergeMix(
					[
						hstack({ gap: 1 }),
						items("baseline"),
						tabularNums(),
						weight("semibold"),
						fg("neutral.emphasis"),
						raw({
							marginInline: "0",
							marginBlock: `var(${HEAD_PULL}, 0) 0`,
							fontSize: "2.5rem",
							lineHeight: "1",
							letterSpacing: "-0.025em",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The billing period beside the amount, drawn muted at body size (`/month`).
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the period.
 */
PricingBand.Period = function PricingBandPeriod(handle: Handle<PricingBand.PeriodProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="pricing-plan-period"
				{...rest}
				mix={mergeMix(
					[
						fg("neutral.muted"),
						raw({
							fontSize: "1rem",
							lineHeight: "1.5rem",
							fontWeight: "400",
							letterSpacing: "normal",
							fontVariantNumeric: "normal",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One line on who the plan is for; `<strong>` fragments draw in the heading ink.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the pitch.
 */
PricingBand.Description = function PricingBandDescription(
	handle: Handle<PricingBand.DescriptionProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="pricing-plan-description"
				{...rest}
				data-pricing-band-part="description"
				mix={mergeMix(
					[
						fg("neutral"),
						text("sm"),
						raw({
							marginInline: "0",
							marginBlock: `var(${HEAD_PULL}, 0) 0`,
							lineHeight: "1.5rem",
						}),
						landingEmphasis(),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The plan's call to action, stretched across the card's foot. Its button or link takes the
 * landing CTA radius, weight and edge; leave the control's `size` at the 40px default.
 *
 * @param handle Runtime handle carrying the cell's props.
 * @returns The render function producing the action cell.
 */
PricingBand.Action = function PricingBandAction(handle: Handle<PricingBand.ActionProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="pricing-plan-action"
				{...rest}
				mix={mergeMix(
					[grid(), raw({ marginBlockStart: "auto" }), when("& :is(button, a)", actionChrome())],
					mix,
				)}
			/>
		);
	};
};
