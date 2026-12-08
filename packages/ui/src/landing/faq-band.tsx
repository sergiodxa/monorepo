/**
 * FAQ band, as pieces a caller arranges: a {@link LandingHeader} over one or two
 * {@link Accordion} columns. The page supplies every question and answer as accordion children.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { mergeMix } from "@sdxc/u/general";
import { container, gap, grid, gridTemplate, vstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";

import { LandingSection } from "./landing-section.js";

/** Prop types for {@link FaqBand} and its parts. */
export namespace FaqBand {
	/** How many accordion columns to lay out above the stack breakpoint. */
	export type Columns = 1 | 2;

	/** Band fill forwarded to {@link LandingSection}. */
	export type Tone = LandingSection.Tone;

	/** What the band resolves once for its questions. */
	export interface Context {
		columns: Columns;
	}

	/** Every {@link LandingSection} prop, plus the band's column count. */
	export interface Props extends Omit<LandingSection.Props, "children" | "parts" | "tone"> {
		/** @default 1 */
		columns?: Columns;
		/** @default "plain" */
		tone?: Tone;
		/** A {@link LandingHeader} and the band's `.Questions`. */
		children: RemixNode;
	}

	/** Every native `<div>` attribute. */
	export interface QuestionsProps extends TagProps<"div"> {
		/** One {@link Accordion} per column. */
		children: RemixNode;
	}
}

/**
 * Renders a FAQ band that stacks its {@link LandingHeader} over its `.Questions`.
 *
 * @param handle Runtime handle carrying the band's props.
 * @returns The render function producing the band.
 * @example
 * <FaqBand columns={2}>
 * 	<LandingHeader><LandingHeader.Title>{t("faq.title")}</LandingHeader.Title></LandingHeader>
 * 	<FaqBand.Questions>
 * 		<Accordion>{leftItems}</Accordion>
 * 		<Accordion>{rightItems}</Accordion>
 * 	</FaqBand.Questions>
 * </FaqBand>
 */
export function FaqBand(handle: Handle<FaqBand.Props, FaqBand.Context>) {
	return () => {
		let { children, columns = 1, spacing = "normal", tone = "plain", ...rest } = handle.props;

		handle.context.set({ columns });

		return (
			<LandingSection data-slot="faq-band" {...rest} tone={tone} spacing={spacing}>
				<div mix={[vstack({ gap: 0, align: "stretch" })]}>{children}</div>
			</LandingSection>
		);
	};
}

/**
 * The questions: one or two accordion columns in a responsive grid, two side by side from
 * the band's `xl` width when the band has `columns={2}`. Stacked columns sit
 * `--ui-landing-faq-gap` apart (0 by default, so hairline rows read as one list); a page
 * whose questions are cards sets it to the gap between its cards.
 *
 * @param handle Runtime handle carrying the grid's props.
 * @returns The render function producing the questions.
 */
FaqBand.Questions = function FaqBandQuestions(handle: Handle<FaqBand.QuestionsProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let context = handle.context.get(FaqBand) as FaqBand.Context | undefined;
		let columns = context?.columns ?? 1;

		return (
			<div
				data-slot="faq-band-questions"
				{...rest}
				data-columns={String(columns)}
				mix={mergeMix([container("ui-landing-faq")], mix)}
			>
				<div
					mix={[
						grid(),
						gap("var(--ui-landing-faq-gap, 0px)", 8),
						gridTemplate({ columns: "minmax(0, 1fr)" }),
						columns === 2
							? at(
									"xl",
									"ui-landing-faq",
									gridTemplate({ columns: "minmax(0, 1fr) minmax(0, 1fr)" }),
								)
							: [],
					]}
				>
					{children}
				</div>
			</div>
		);
	};
};
