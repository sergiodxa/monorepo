/**
 * How grown a note in a digital garden is: a seedling just planted, a budding note tended a
 * few times, or an evergreen one that has settled. A glyph draws each stage, a sprout, a bud
 * or a small tree, so a list of notes shows their maturity before a reader opens one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";

import { innerGap } from "./styles/inner-gap.js";

/** Look {@link GrowthStage} takes when `variant` is omitted. */
const DEFAULT_VARIANT: GrowthStage.Variant = "chip";

/**
 * The glyph's fill per stage where `--ui-growth-stage-accent` is unset. Every stage shares one
 * rule keyed on `data-stage`, so the chip's own size always wins over the inline default.
 */
const ACCENT: Record<GrowthStage.Stage, string> = {
	seedling: "var(--ui-success-border-strong, var(--ui-success-bg-solid))",
	budding: "var(--ui-warning-bg-solid)",
	evergreen: "var(--ui-success-bg-solid)",
};

/**
 * Prop types for {@link GrowthStage}.
 */
export namespace GrowthStage {
	/** A note's maturity, from first planted to settled. */
	export type Stage = "seedling" | "budding" | "evergreen";

	/** `chip` sets the glyph and label in a rounded pill; `plain` sets them inline with the text. */
	export type Variant = "chip" | "plain";

	/**
	 * The custom properties the stage reads, set on it through `mix` or `style`. Each one falls
	 * back to the default look, so a caller sets only what it changes.
	 */
	export interface CustomProperties {
		/** The glyph's fill; a green for seedling and evergreen and an amber for budding. */
		"--ui-growth-stage-accent"?: string;
		/** The glyph's stroke; the text colour by default. */
		"--ui-growth-stage-ink"?: string;
		/** The glyph's size; 1.25em by default. */
		"--ui-growth-stage-glyph-size"?: string;
		/** The label's text colour. */
		"--ui-growth-stage-fg"?: string;
		/** A chip's surface. */
		"--ui-growth-stage-bg"?: string;
		/** A chip's border colour. */
		"--ui-growth-stage-border-color"?: string;
		/** The label's typeface. */
		"--ui-growth-stage-font-family"?: string;
		/** The label's size. */
		"--ui-growth-stage-font-size"?: string;
	}

	/**
	 * Every native `<span>` attribute, plus the stage and its look. Its children are the
	 * stage's name; without them it is the glyph alone, which `aria-label` names.
	 */
	export interface Props extends TagProps<"span"> {
		stage: Stage;
		/** @default "chip" */
		variant?: Variant;
	}
}

/**
 * Renders the stage's glyph followed by its name. With no children the glyph stands alone,
 * an image named by `aria-label`, so a list of notes can lead each title with it.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the stage.
 * @example <GrowthStage stage="budding">Budding</GrowthStage>
 * @example <GrowthStage stage="evergreen" variant="plain">Evergreen</GrowthStage>
 * @example <GrowthStage stage="seedling" aria-label="Seedling" />
 */
export function GrowthStage(handle: Handle<GrowthStage.Props>) {
	return () => {
		let { children, mix, stage, variant, ...rest } = handle.props;
		let resolvedVariant = variant ?? DEFAULT_VARIANT;
		let glyphOnly = children === undefined || children === null || children === "";
		return (
			<span
				role={glyphOnly && rest["aria-label"] ? "img" : undefined}
				data-slot="growth-stage"
				{...rest}
				data-stage={stage}
				data-variant={resolvedVariant}
				data-glyph-only={glyphOnly ? "" : undefined}
				mix={mergeMix(
					[
						innerGap("0.375em"),
						raw({
							display: "inline-flex",
							alignItems: "center",
							verticalAlign: "middle",
							fontFamily: "var(--ui-growth-stage-font-family, inherit)",
							fontSize: "var(--ui-growth-stage-font-size, inherit)",
							lineHeight: "1.2",
							color: "var(--ui-growth-stage-fg, inherit)",
							"&[data-stage='seedling']": { "--ui-growth-stage-default-accent": ACCENT.seedling },
							"&[data-stage='budding']": { "--ui-growth-stage-default-accent": ACCENT.budding },
							"&[data-stage='evergreen']": {
								"--ui-growth-stage-default-accent": ACCENT.evergreen,
							},
							"&[data-variant='chip']": {
								paddingBlock: "0.25em",
								paddingInline: "0.4em 0.75em",
								borderRadius: "999px",
								border: "1px solid var(--ui-growth-stage-border-color, var(--ui-neutral-border))",
								backgroundColor: "var(--ui-growth-stage-bg, var(--ui-neutral-bg-tint))",
								fontSize: "var(--ui-growth-stage-font-size, 0.875rem)",
								fontWeight: "500",
							},
							"&[data-variant='chip'][data-glyph-only]": { paddingInline: "0.3em" },
						}),
					],
					mix,
				)}
			>
				<GrowthStageGlyph stage={stage} />
				{children}
			</span>
		);
	};
}

/** Props {@link GrowthStageGlyph} reads. */
interface GlyphProps {
	stage: GrowthStage.Stage;
}

/**
 * The stage's shape in a 22 by 22 box, decorative because the label or the root's
 * `aria-label` names the stage.
 */
function GrowthStageGlyph(handle: Handle<GlyphProps>) {
	return () => (
		<svg
			viewBox="0 0 22 22"
			aria-hidden="true"
			data-slot="growth-stage-glyph"
			mix={[
				raw({
					flex: "none",
					inlineSize: "var(--ui-growth-stage-glyph-size, 1.25em)",
					blockSize: "var(--ui-growth-stage-glyph-size, 1.25em)",
					stroke: "var(--ui-growth-stage-ink, currentColor)",
					strokeWidth: "2",
					strokeLinecap: "round",
					strokeLinejoin: "round",
					fill: "none",
					"& [data-fill]": {
						fill: "var(--ui-growth-stage-accent, var(--ui-growth-stage-default-accent))",
					},
				}),
			]}
		>
			<GrowthStageShape stage={handle.props.stage} />
		</svg>
	);
}

/** The paths of one stage's glyph: a sprout with two leaves, a closed bud, or a small tree. */
function GrowthStageShape(handle: Handle<GlyphProps>) {
	return () => {
		if (handle.props.stage === "seedling") {
			return (
				<g>
					<path d="M11 20 V11" />
					<path
						data-fill=""
						d="M11 13 C6 13 4 9 5 6 C9 6 11 9 11 13 Z M11 11 C15 11 18 8 17 5 C13 5 11 8 11 11 Z"
					/>
				</g>
			);
		}
		if (handle.props.stage === "budding") {
			return (
				<g>
					<path d="M11 20 V12" />
					<path data-fill="" d="M11 13 C7 12 6 7 11 3 C16 7 15 12 11 13 Z" />
					<path d="M11 17 C8 17 6 15 6 13 M11 16 C14 16 16 14 16 12" />
				</g>
			);
		}
		return (
			<g>
				<path data-fill="" d="M11 2 L18 13 H14 L19 19 H3 L8 13 H4 Z" />
				<path d="M11 19 V21" />
			</g>
		);
	};
}
