/**
 * How much a piece of gear still holds, as a short bar that changes color before the piece breaks. A
 * screen reader gets it in words, and nobody gets a number.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import { INK } from "./panel";
import { px } from "./pixel-icon";

/** The steps of the bar. */
const STEPS = 8;

/** The condition from which a piece is about to break. */
const FAILING = 0.25;

/** The colors of the bar, by the state of the piece. */
const COLORS = {
	whole: "#8fe070",
	worn: "#ffdf6a",
	failing: "#ff7060",
	broken: "#ff7060",
} as const;

/** The state of a piece, from a condition between 0 and 1. */
export function stateOf(condition: number): keyof typeof COLORS {
	if (condition <= 0) return "broken";
	if (condition >= 1) return "whole";
	return condition > FAILING ? "worn" : "failing";
}

/** The steps lit. Any wear shows, and a piece that still holds keeps at least one. */
export function stepsOf(condition: number): number {
	return condition <= 0 ? 0 : Math.max(1, Math.floor(condition * STEPS));
}

namespace Condition {
	export interface Props {
		t: I18n["t"];
		/** From 0, broken, to 1, whole. */
		value: number;
	}
}

/** Shows the bar. */
export function Condition(handle: Handle<Condition.Props>) {
	return () => {
		let { t, value } = handle.props;
		let state = stateOf(value);
		let lit = stepsOf(value);
		return (
			<span
				role="img"
				aria-label={t(`gear.condition.${state}`)}
				mix={css({
					display: "flex",
					flex: "none",
					gap: px(1),
					alignSelf: "center",
					padding: px(1),
					background: INK.seam,
				})}
			>
				{Array.from({ length: STEPS }, (_, step) => (
					<span
						key={step}
						style={{ background: step < lit ? COLORS[state] : INK.well }}
						mix={css({ inlineSize: px(3), blockSize: px(4) })}
					/>
				))}
			</span>
		);
	};
}
