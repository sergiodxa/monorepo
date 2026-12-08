/**
 * A case study as one full-bleed scene, assembled from parts: a running head, a plate across
 * the whole band, and under it the title with facts such as the problem, what was built and
 * the measured result on a twelve-column grid, the way a printed portfolio lays out a spread.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { combine, mergeMix, raw } from "@sdxc/u/general";
import { at } from "@sdxc/u/responsive";
import { when } from "@sdxc/u/state";
import { font } from "@sdxc/u/typography";

import { Heading } from "../components/heading.js";
import { landingEmphasis } from "../styles/landing.js";

import { LandingSection } from "./landing-section.js";

/** The container every case study's grid queries, published by its {@link LandingSection}. */
const CONTAINER = "ui-landing-section";

/** The rule between the parts of a spread, in the band's hairline. */
const RULE = "1px solid var(--ui-landing-hairline, var(--ui-neutral-border))";

/** The small label face shared by the running head and the column labels. */
const LABEL_FONT = "var(--ui-landing-eyebrow-font, var(--ui-font-mono))";

/** The marker attribute the spread's layout selects its parts by. */
const PART = "data-case-study-part";

/**
 * Prop types for {@link CaseStudy} and its parts.
 */
export namespace CaseStudy {
	/** Props accepted by {@link CaseStudy}. */
	export interface Props extends Omit<LandingSection.Props, "align"> {}

	/** Every native `<p>` attribute of the running head. */
	export interface HeadProps extends TagProps<"p"> {}

	/** Every native `<span>` attribute of a running-head item. */
	export interface HeadItemProps extends TagProps<"span"> {}

	/** Every native `<figure>` attribute of the plate; `aria-label` says what the scene shows. */
	export interface PlateProps extends TagProps<"figure"> {
		/** The plate's fill behind the scene. Defaults to the tinted neutral. */
		fill?: string;
	}

	/** Every native heading attribute of the spread's headline. */
	export interface TitleProps extends TagProps<"h2"> {}

	/** Every native `<dl>` attribute of the facts list. */
	export interface FactsProps extends TagProps<"dl"> {}

	/** Every native `<div>` attribute of one fact. */
	export interface FactProps extends TagProps<"div"> {}

	/** Every native `<dt>` attribute of a fact's label. */
	export interface FactLabelProps extends TagProps<"dt"> {}

	/** Every native `<dd>` attribute of a fact's copy. */
	export interface FactBodyProps extends TagProps<"dd"> {}

	/** Every native `<span>` attribute of the result's figure. */
	export interface FigureProps extends TagProps<"span"> {}
}

/**
 * Renders the spread: one column on a phone, then from the `lg` container twelve, with a
 * {@link CaseStudy.Head} and {@link CaseStudy.Plate} across all of them and the
 * {@link CaseStudy.Title} and {@link CaseStudy.Facts} beside a three-column margin. Server
 * markup and CSS alone; `--ui-landing-case-figure-size` resizes the result's figure.
 *
 * @param handle Runtime handle carrying the spread's props.
 * @returns The render function producing the band.
 * @example
 * <CaseStudy>
 * 	<CaseStudy.Head><CaseStudy.Index>01</CaseStudy.Index><CaseStudy.Client>Harbour Line</CaseStudy.Client></CaseStudy.Head>
 * 	<CaseStudy.Plate aria-label="The departures board on pier 3"><DeparturesBoard /></CaseStudy.Plate>
 * 	<CaseStudy.Title>A ferry timetable you read from the pier</CaseStudy.Title>
 * 	<CaseStudy.Facts>
 * 		<CaseStudy.Fact><CaseStudy.FactLabel>Problem</CaseStudy.FactLabel><CaseStudy.FactBody>Riders missed connections.</CaseStudy.FactBody></CaseStudy.Fact>
 * 	</CaseStudy.Facts>
 * </CaseStudy>
 */
export function CaseStudy(handle: Handle<CaseStudy.Props>) {
	return () => {
		let { children, ...rest } = handle.props;

		return (
			<LandingSection {...rest}>
				<article data-slot="case-study" mix={[spread()]}>
					{children}
				</article>
			</LandingSection>
		);
	};
}

/**
 * The running head: index, client and meta on one ruled line in the small label face,
 * across every column.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the running head.
 */
CaseStudy.Head = function CaseStudyHead(handle: Handle<CaseStudy.HeadProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <p data-slot="case-study-head" {...rest} mix={mergeMix([runningHead()], mix)} />;
	};
};

/**
 * The project's place in the sequence, such as "01", in the running head's muted ink.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the index.
 */
CaseStudy.Index = function CaseStudyIndex(handle: Handle<CaseStudy.HeadItemProps>) {
	return () => <span data-slot="case-study-index" {...handle.props} />;
};

/**
 * Who the work was for, in the heading ink so it leads the running head.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the client.
 */
CaseStudy.Client = function CaseStudyClient(handle: Handle<CaseStudy.HeadItemProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="case-study-client"
				{...rest}
				mix={mergeMix([raw({ color: "var(--ui-neutral-fg-emphasis)" })], mix)}
			/>
		);
	};
};

/**
 * Sector, year or discipline, after the client in the running head's muted ink.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the meta item.
 */
CaseStudy.Meta = function CaseStudyMeta(handle: Handle<CaseStudy.HeadItemProps>) {
	return () => <span data-slot="case-study-meta" {...handle.props} />;
};

/**
 * The plate: the whole band's width, edge to edge past the measured column, holding the scene
 * (inline SVG or drawn UI) stretched to fill it. It is an image named by its `aria-label`.
 *
 * @param handle Runtime handle carrying the figure's props.
 * @returns The render function producing the plate.
 */
CaseStudy.Plate = function CaseStudyPlate(handle: Handle<CaseStudy.PlateProps>) {
	return () => {
		let { fill, mix, ...rest } = handle.props;
		return (
			<figure
				data-slot="case-study-plate"
				role="img"
				{...rest}
				mix={mergeMix([plateFrame(fill)], mix)}
			/>
		);
	};
};

/**
 * The spread's headline at chapter display size through the ambient heading depth, beside
 * the margin from `lg`.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the headline.
 */
CaseStudy.Title = function CaseStudyTitle(handle: Handle<CaseStudy.TitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<Heading
				data-slot="case-study-title"
				{...rest}
				size="chapter"
				mix={mergeMix([titleCell()], mix)}
			/>
		);
	};
};

/**
 * The facts list: stacked on a phone, and from `lg` a subgrid under the headline where each
 * {@link CaseStudy.Fact} takes three columns.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list.
 */
CaseStudy.Facts = function CaseStudyFacts(handle: Handle<CaseStudy.FactsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <dl data-slot="case-study-facts" {...rest} mix={mergeMix([facts()], mix)} />;
	};
};

/**
 * One fact under a rule: a {@link CaseStudy.FactLabel} over a {@link CaseStudy.FactBody}.
 *
 * @param handle Runtime handle carrying the group's props.
 * @returns The render function producing the fact.
 */
CaseStudy.Fact = function CaseStudyFact(handle: Handle<CaseStudy.FactProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <div data-slot="case-study-fact" {...rest} mix={mergeMix([fact()], mix)} />;
	};
};

/**
 * A fact's label, such as "Problem", in the running head's face.
 *
 * @param handle Runtime handle carrying the term's props.
 * @returns The render function producing the label.
 */
CaseStudy.FactLabel = function CaseStudyFactLabel(handle: Handle<CaseStudy.FactLabelProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <dt data-slot="case-study-fact-label" {...rest} mix={mergeMix([factLabel()], mix)} />;
	};
};

/**
 * A fact's copy in the body ink with emphasis in the heading ink. Holding a
 * {@link CaseStudy.Figure}, it sets the figure over the line that follows it.
 *
 * @param handle Runtime handle carrying the description's props.
 * @returns The render function producing the copy.
 */
CaseStudy.FactBody = function CaseStudyFactBody(handle: Handle<CaseStudy.FactBodyProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<dd
				data-slot="case-study-fact-body"
				{...rest}
				mix={mergeMix(
					[factBody(), when(`&:has(> [${PART}=figure])`, raw({ display: "grid", gap: "0.5rem" }))],
					mix,
				)}
			/>
		);
	};
};

/**
 * The measured outcome, such as "−31%" or "48 s → 19 s", set as the spread's largest figure.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the figure.
 */
CaseStudy.Figure = function CaseStudyFigure(handle: Handle<CaseStudy.FigureProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="case-study-figure"
				{...rest}
				data-case-study-part="figure"
				mix={mergeMix([figure()], mix)}
			/>
		);
	};
};

/**
 * The spread's grid: one column on a phone, twelve from the `lg` container, so every part
 * of every case study on a page lands on the same columns.
 */
function spread() {
	return combine([
		raw({
			display: "grid",
			gridTemplateColumns: "minmax(0, 1fr)",
			rowGap: "2rem",
			inlineSize: "100%",
		}),
		at(
			"lg",
			CONTAINER,
			raw({ gridTemplateColumns: "repeat(12, minmax(0, 1fr))", columnGap: "2rem", rowGap: "3rem" }),
		),
	]);
}

/** The running head: index, client and meta on one ruled line in the small label face. */
function runningHead() {
	return combine([
		raw({
			gridColumn: "1 / -1",
			margin: "0",
			display: "flex",
			flexWrap: "wrap",
			columnGap: "1.5rem",
			rowGap: "0.25rem",
			paddingBlockEnd: "0.75rem",
			borderBlockEnd: RULE,
			fontFamily: LABEL_FONT,
			fontSize: "0.75rem",
			letterSpacing: "0.12em",
			textTransform: "uppercase",
			color: "var(--ui-neutral-fg-muted)",
			fontVariantNumeric: "tabular-nums",
		}),
	]);
}

/**
 * The plate: the whole band's width, edge to edge past the measured column, at a
 * landscape height that grows with the viewport. The scene inside fills it.
 *
 * @param fill The plate colour, or the tinted neutral.
 */
function plateFrame(fill: string | undefined) {
	return combine([
		raw({
			gridColumn: "1 / -1",
			margin: "0",
			marginInline: "calc(50% - 50cqi)",
			inlineSize: "100cqi",
			blockSize: "clamp(20rem, 52cqi, 40rem)",
			display: "grid",
			overflow: "hidden",
			backgroundColor: fill ?? "var(--ui-neutral-bg-tint)",
		}),
		when("& > *", raw({ inlineSize: "100%", blockSize: "100%", minInlineSize: "0" })),
	]);
}

/** The headline cell: full width on a phone, columns 4 to 12 beside an empty margin from `lg`. */
function titleCell() {
	return combine([
		raw({ margin: "0", maxInlineSize: "22ch" }),
		at("lg", CONTAINER, raw({ gridColumn: "4 / -1" })),
	]);
}

/** The facts list: stacked on a phone, three columns of three from `lg` under the headline, on the page grid. */
function facts() {
	return combine([
		raw({ margin: "0", display: "grid", gridTemplateColumns: "minmax(0, 1fr)", rowGap: "1.5rem" }),
		at(
			"lg",
			CONTAINER,
			raw({
				gridColumn: "4 / -1",
				gridTemplateColumns: "subgrid",
			}),
		),
	]);
}

/** One fact: its label over its body, under a rule; three columns each from `lg`. */
function fact() {
	return combine([
		raw({
			display: "grid",
			alignContent: "start",
			gap: "0.75rem",
			paddingBlockStart: "1rem",
			borderBlockStart: RULE,
		}),
		at("lg", CONTAINER, raw({ gridColumn: "span 3" })),
	]);
}

/** A fact's label, in the running head's face. */
function factLabel() {
	return raw({
		fontFamily: LABEL_FONT,
		fontSize: "0.75rem",
		letterSpacing: "0.12em",
		textTransform: "uppercase",
		color: "var(--ui-neutral-fg-muted)",
	});
}

/** A fact's copy, in the body ink with emphasis in the heading ink. */
function factBody() {
	return combine([
		raw({ margin: "0", color: "var(--ui-neutral-fg)", lineHeight: "1.6", textWrap: "pretty" }),
		landingEmphasis(),
	]);
}

/**
 * The result's figure in the display face, sized for a column a quarter of the page wide
 * so a before-and-after pair fits on one line at 1440; `--ui-landing-case-figure-size` resizes it.
 */
function figure() {
	return combine([
		font("display"),
		raw({
			fontSize: "var(--ui-landing-case-figure-size, clamp(2rem, 1rem + 2cqi, 3rem))",
			fontWeight: "var(--ui-landing-display-weight, 500)",
			letterSpacing: "var(--ui-landing-display-tracking, -0.035em)",
			lineHeight: "1.05",
			color: "var(--ui-neutral-fg-emphasis)",
			fontVariantNumeric: "lining-nums tabular-nums",
			textWrap: "balance",
		}),
	]);
}
