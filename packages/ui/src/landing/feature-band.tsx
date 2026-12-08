/**
 * Mid-page feature band, as pieces a caller arranges: a {@link LandingHeader} over a body
 * laid out as a {@link Feature.Grid}, a numbered or timeline {@link StepList} or a vertical
 * {@link TabbedStage}, or a copy column beside media in a {@link Split}.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";

import { HeadingScope } from "../components/heading-scope.js";

import { Feature } from "./feature.js";
import { LandingSection } from "./landing-section.js";
import { Split } from "./split.js";
import { StepList } from "./step-list.js";
import { TabbedStage } from "./tabbed-stage.js";

/** Radio group name a `stage` band uses when it has neither `stageName` nor `id`. */
const DEFAULT_STAGE_NAME = "feature-band-stage";

/** Prop types for {@link FeatureBand} and its parts. */
export namespace FeatureBand {
	/**
	 * How the band lays out its parts: `split` sets a `.Copy` and a `.Media` side by side
	 * in the order written; every other layout stacks the header over a `.Body` drawn as
	 * a feature grid, numbered steps, a vertical stage or a timeline.
	 */
	export type Layout = "split" | "grid" | "steps" | "stage" | "timeline";

	/** Band fill forwarded to {@link LandingSection}. */
	export type Tone = LandingSection.Tone;

	/** What the band resolves once for its body. */
	export interface Context {
		layout: Layout;
		columns?: Feature.Columns;
		gridVariant?: Feature.GridVariant;
		stageName: string;
		stageLabel: string;
	}

	/** Every {@link LandingSection} prop, plus the band's layout and its body's options. */
	export interface Props extends Omit<LandingSection.Props, "children" | "parts" | "tone"> {
		/** @default "split" */
		layout?: Layout;
		/** @default "plain" */
		tone?: Tone;
		/** Which column is wider when `layout="split"`. @default "media" */
		lean?: Split.Lean;
		/** Grid column count when `layout="grid"`. */
		columns?: Feature.Columns;
		/** Grid chrome when `layout="grid"`: `cards`, `mosaic` or an un-carded `list`. */
		gridVariant?: Feature.GridVariant;
		/**
		 * Radio group name for `layout="stage"`. Defaults to `"<id>-stage"` when the band
		 * has an `id`, else {@link DEFAULT_STAGE_NAME}; give every stage band on a page
		 * its own `id` or `stageName` so their selections stay independent.
		 */
		stageName?: string;
		/** Accessible name for the stage when `layout="stage"`, usually the band's title. */
		stageLabel?: string;
		children?: RemixNode;
	}

	/** Every native `<div>` attribute, plus whether its lists read as checked claims. */
	export interface CopyProps extends TagProps<"div"> {
		/** @default true */
		checks?: boolean;
	}

	/** Every native `<div>` attribute. */
	export interface BoxProps extends TagProps<"div"> {}
}

/**
 * Renders the band and lays out its parts. In a `split` the `.Copy` and `.Media` columns
 * share one grid, the first written on the start side; in any other layout the header
 * stacks over the `.Body`, whose cell and step titles sit one heading level under the band title.
 *
 * @param handle Runtime handle carrying the band's props.
 * @returns The render function producing the band.
 * @example
 * <FeatureBand>
 * 	<FeatureBand.Copy>
 * 		<LandingHeader><LandingHeader.Title>{t("f1.title")}</LandingHeader.Title></LandingHeader>
 * 		<ul><li>{t("f1.claim")}</li></ul>
 * 	</FeatureBand.Copy>
 * 	<FeatureBand.Media>{shot}</FeatureBand.Media>
 * </FeatureBand>
 * @example
 * <FeatureBand layout="grid" columns={3}>
 * 	<LandingHeader><LandingHeader.Title>{t("grid.title")}</LandingHeader.Title></LandingHeader>
 * 	<FeatureBand.Body>{cells}</FeatureBand.Body>
 * </FeatureBand>
 */
export function FeatureBand(handle: Handle<FeatureBand.Props, FeatureBand.Context>) {
	return () => {
		let {
			children,
			columns,
			gridVariant,
			id,
			layout = "split",
			lean = "media",
			spacing = "normal",
			stageLabel = "",
			stageName,
			tone = "plain",
			...rest
		} = handle.props;

		handle.context.set({
			layout,
			columns,
			gridVariant,
			stageName: stageName ?? (id ? `${id}-stage` : DEFAULT_STAGE_NAME),
			stageLabel,
		});

		return (
			<LandingSection
				data-slot="feature-band"
				{...rest}
				id={id}
				data-layout={layout}
				tone={tone}
				spacing={spacing}
			>
				{layout === "split" ? (
					<Split lean={lean}>{children}</Split>
				) : (
					<div mix={[vstack({ gap: 0, align: "stretch" })]}>{children}</div>
				)}
			</LandingSection>
		);
	};
}

/**
 * The prose column of a `split` band: its {@link LandingHeader} sits flush on the claims
 * under it, and unordered lists read as claim rows with brand checks unless `checks` is off.
 *
 * @param handle Runtime handle carrying the column's props.
 * @returns The render function producing the column.
 */
FeatureBand.Copy = function FeatureBandCopy(handle: Handle<FeatureBand.CopyProps>) {
	return () => {
		let { checks = true, children, mix, ...rest } = handle.props;
		return (
			<Split.Copy
				{...rest}
				checks={checks}
				data-feature-band-part="copy"
				mix={[raw({ "--ui-landing-header-end": "0" }), mix]}
			>
				{children}
			</Split.Copy>
		);
	};
};

/**
 * The media column of a `split` band, sized to its track; headings inside sit one level
 * under the band title.
 *
 * @param handle Runtime handle carrying the column's props.
 * @returns The render function producing the column.
 */
FeatureBand.Media = function FeatureBandMedia(handle: Handle<FeatureBand.BoxProps>) {
	return () => {
		let { children, ...rest } = handle.props;
		return (
			<Split.Media {...rest} data-feature-band-part="media">
				<HeadingScope>{children}</HeadingScope>
			</Split.Media>
		);
	};
};

/**
 * The band's body under its header, drawn by the band's layout: {@link Feature} cells in a
 * grid, {@link StepList.Item} steps, {@link TabbedStage.Item} panels, or free content.
 *
 * @param handle Runtime handle carrying the body's props.
 * @returns The render function producing the body.
 */
FeatureBand.Body = function FeatureBandBody(handle: Handle<FeatureBand.BoxProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let context = handle.context.get(FeatureBand) as FeatureBand.Context | undefined;
		let layout = context?.layout ?? "split";

		if (layout === "grid") {
			return (
				<Feature.Grid {...rest} columns={context?.columns} variant={context?.gridVariant} mix={mix}>
					{children}
				</Feature.Grid>
			);
		}
		if (layout === "steps" || layout === "timeline") {
			return (
				<StepList
					{...(rest as Omit<StepList.Props, "children">)}
					variant={layout === "timeline" ? "timeline" : undefined}
					mix={mix as StepList.Props["mix"]}
				>
					{children}
				</StepList>
			);
		}
		if (layout === "stage") {
			return (
				<HeadingScope>
					<TabbedStage
						aria-label={context?.stageLabel ?? ""}
						{...rest}
						name={context?.stageName ?? DEFAULT_STAGE_NAME}
						orientation="vertical"
						mix={mix}
					>
						{children}
					</TabbedStage>
				</HeadingScope>
			);
		}
		return (
			<HeadingScope>
				<div
					data-slot="feature-band-body"
					{...rest}
					mix={[vstack({ gap: 4, align: "stretch" }), mix]}
				>
					{children}
				</div>
			</HeadingScope>
		);
	};
};
