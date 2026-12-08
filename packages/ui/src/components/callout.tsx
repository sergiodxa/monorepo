/**
 * A docs aside for the one thing a reader must not miss: a note, a tip, a warning or a
 * danger, tinted lightly in its kind's colour and opened by a title led by the kind's icon.
 * It is static content present at load, so it is a named `<aside>` and never a live region.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { InfoIcon, LightbulbIcon, OctagonAlertIcon, TriangleAlertIcon } from "@sdxc/icons";
import { bg, border, colorMix, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { mergeMix } from "@sdxc/u/general";
import { hstack, inlineFlex, vstack } from "@sdxc/u/layout";
import { m, minIs, p } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { leading, overflowWrap, text, weight } from "@sdxc/u/typography";

import type { SemanticColor } from "../utils/semantic-color.js";

/**
 * Prop types for {@link Callout} and its parts.
 */
export namespace Callout {
	/**
	 * How serious the aside is, from adding context to warning of loss. Each kind draws
	 * its own icon as well as its own colour, so kinds read apart without colour.
	 */
	export type Kind = "note" | "tip" | "warning" | "danger";

	/** What the aside shares with its title. */
	export interface Context {
		kind: Kind;
		/** The id {@link Callout.Title} takes, which names the aside. */
		titleId: string;
	}

	/**
	 * Native `<aside>` attributes plus the kind. The aside is named by its
	 * {@link Callout.Title}, or by `aria-label` when it has none.
	 */
	export interface Props extends TagProps<"aside"> {
		kind: Kind;
	}

	/** Every native `<p>` attribute. */
	export interface TitleProps extends TagProps<"p"> {}
}

/** The marker attribute the aside's layout selects its title by. */
const PART = "data-callout-part";

/** The semantic tone and glyph each kind draws with. */
const CALLOUT_KINDS: Record<Callout.Kind, { tone: SemanticColor; Glyph: typeof InfoIcon }> = {
	note: { tone: "brand", Glyph: InfoIcon },
	tip: { tone: "success", Glyph: LightbulbIcon },
	warning: { tone: "warning", Glyph: TriangleAlertIcon },
	danger: { tone: "danger", Glyph: OctagonAlertIcon },
};

/**
 * Mixes a share of a tone's text colour into transparency, so the tint and the border
 * follow the theme's light and dark values of that tone.
 *
 * @param tone Semantic tone to mix from.
 * @param weight Percentage of the tone in the mix.
 */
function toneMix(tone: SemanticColor, weight: number) {
	return colorMix("oklab", { color: `var(--ui-${tone}-fg)`, weight }, "transparent");
}

/**
 * Renders the aside: a 6% tint with a 30% border of the kind's colour and a small radius,
 * named by its {@link Callout.Title}. Text keeps the page's ink in both themes, so a long
 * callout reads like the prose around it.
 *
 * @param handle Runtime handle carrying the host `<aside>`'s props.
 * @returns The render function producing the callout's markup.
 * @example
 * <Callout kind="warning">
 * 	<Callout.Title>{t("callout.warning")}</Callout.Title>
 * 	<p>Rotate the key before you deploy.</p>
 * </Callout>
 */
export function Callout(handle: Handle<Callout.Props, Callout.Context>) {
	return () => {
		let { kind, mix, ...rest } = handle.props;
		let { tone } = CALLOUT_KINDS[kind] ?? CALLOUT_KINDS.note;
		let titleId = `${handle.id}-title`;
		handle.context.set({ kind, titleId });

		return (
			<aside
				aria-labelledby={rest["aria-label"] === undefined ? titleId : undefined}
				{...rest}
				data-slot="callout"
				data-kind={kind}
				mix={mergeMix(
					[
						vstack({ gap: 2, align: "stretch" }),
						minIs(0),
						p(3, 4),
						rounded("md"),
						border({ color: toneMix(tone, 30), width: 1, style: "solid" }),
						bg(toneMix(tone, 6)),
						text("sm"),
						leading("relaxed"),
						overflowWrap("anywhere"),
						when(`& > :where(:not([${PART}=title]))`, m(0)),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * The heading line that opens the aside, led by the kind's glyph in the kind's colour: the
 * kind's name in the reader's language ("Note", "Warning") or a specific heading.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the heading line.
 * @example <Callout.Title>Faster local runs</Callout.Title>
 */
Callout.Title = function CalloutTitle(handle: Handle<Callout.TitleProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let context = handle.context.get(Callout) as Callout.Context | undefined;
		let { tone, Glyph } = CALLOUT_KINDS[context?.kind ?? "note"] ?? CALLOUT_KINDS.note;
		return (
			<p
				id={context?.titleId}
				data-slot="callout-title"
				{...rest}
				data-callout-part="title"
				mix={mergeMix(
					[m(0), hstack({ gap: 2, align: "center" }), weight("semibold"), fg("neutral.emphasis")],
					mix,
				)}
			>
				<span data-slot="callout-icon" mix={[inlineFlex(), fg(tone)]}>
					<Glyph size={16} aria-hidden="true" />
				</span>
				{children}
			</p>
		);
	};
};
